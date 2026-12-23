#!/usr/bin/env python3
"""Importa texto federal em lotes curtos a partir do índice já publicado.

Lê staging/leis-brasil/indice/federal-<tipo>-*.jsonl, baixa pelo
ponteiro raw pinado (curl, timeout curto, concorrência baixa),
verifica bytes + git-blob sha1[:12] contra o índice, grava em
staging/leis-brasil/federal/<tipo>/<ano>/, gera índice de
artigos/capítulos agregado por tipo/ano em federal/artigos/ e
atualiza caminho_local no índice. Lote pequeno e commitável:
se a sessão cair, o já commitado fica; reexecutar retoma do
primeiro caminho_local nulo.

Uso: python3 tools/importar-texto-leis-brasil.py --tipo emendas-constitucionais --limite 100
     [--ano-min 2016] [--ano-max 2026] [--ordem desc|asc]
Depois: gerar-indice-master.py + validar-master.py + commit/push.
"""
import argparse, concurrent.futures, hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAMO = os.path.join(ROOT, "staging/leis-brasil")


def sha(b):
    # Hash do índice publicado = git blob sha1[:12] (tree API do GitHub).
    return hashlib.sha1(b"blob " + str(len(b)).encode() + b"\x00" + b).hexdigest()[:12]


def artigos(txt):
    out, ctx = [], {}
    for i, linha in enumerate(txt.splitlines(), 1):
        h = re.match(r"^(#{2,5})\s+(.*)", linha)
        if h:
            nivel, titulo = len(h.group(1)), h.group(2).strip()
            chave = {2: "parte_livro", 3: "titulo", 4: "capitulo", 5: "secao"}.get(nivel)
            if chave:
                ctx[chave] = titulo
            m = re.search(r"Art\.?\s*(\d+[ºo°]?(?:-[A-Z])?)", titulo)
            if m:
                out.append({**ctx, "artigo": m.group(1), "linha": i})
            continue
        m = re.match(r"^\*\*Art\.?\s*(\d+[ºo°]?(?:-[A-Z])?)\*\*", linha)
        if m:
            out.append({**ctx, "artigo": m.group(1), "linha": i})
    return out


def indice_pasta(rel_dir, titulo):
    """Cria INDICE.md com volta ao master/memória se ainda não existir."""
    p = os.path.join(ROOT, rel_dir, "INDICE.md")
    if os.path.isfile(p):
        return
    profundidade = rel_dir.count("/")  # staging/leis-brasil/federal -> ../../
    volta = "../" * profundidade
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(f"# {titulo}\n\nVoltar: [master]({volta}INDICE-MASTER.md) · "
                f"[memória]({volta}memoria/MEMORIA-MEGGY.md) · "
                f"[leis-brasil]({volta}leis-brasil/INDICE.md)\n\n"
                "Texto importado do upstream pinado (ver "
                "`staging/leis-brasil/FONTE-E-LICENCA.md`); índice "
                "filtrável em `staging/leis-brasil/indice/`, artigos/"
                "capítulos em `staging/leis-brasil/federal/artigos/`. "
                "Vigência verificada em `staging/leis/VIGENCIA.md`; "
                "sem registo lá, confira a fonte oficial no YAML.\n")


def baixar(rec):
    url = rec["ponteiro_upstream"]
    for _ in range(3):
        try:
            r = subprocess.run(["curl", "-sL", "--max-time", "25", url],
                               capture_output=True, timeout=40)
            if r.returncode == 0 and r.stdout:
                return r.stdout
        except Exception:
            pass
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tipo", required=True)
    ap.add_argument("--limite", type=int, default=100)
    ap.add_argument("--ano-min", type=int, default=0)
    ap.add_argument("--ano-max", type=int, default=9999)
    ap.add_argument("--ordem", choices=["desc", "asc"], default="desc")
    ap.add_argument("--concorrencia", type=int, default=1)
    a = ap.parse_args()

    indice_dir = os.path.join(RAMO, "indice")
    arquivos = sorted(f for f in os.listdir(indice_dir)
                      if f.startswith(f"federal-{a.tipo}-") and f.endswith(".jsonl"))
    if not arquivos:
        print(f"sem índice para tipo {a.tipo}"); return 1
    dados = {}  # arquivo -> [registros]
    pendentes = []
    for nome in arquivos:
        regs = [json.loads(l) for l in open(os.path.join(indice_dir, nome), encoding="utf-8")]
        dados[nome] = regs
        for r in regs:
            if r.get("caminho_local"):
                continue
            ano = int(str(r.get("data") or "0")[:4] or 0)
            if a.ano_min <= ano <= a.ano_max:
                pendentes.append((ano, nome, r))
    pendentes.sort(key=lambda x: x[0], reverse=(a.ordem == "desc"))
    lote = pendentes[:a.limite]
    print(f"tipo={a.tipo} pendentes_filtro={len(pendentes)} lote={len(lote)}")
    if not lote:
        return 0

    # Incremental: cada arquivo grava assim que baixa e verifica.
    # Concorrência alta derrubou sessões; padrão sequencial.
    ok = falhas = artigos_total = bytes_total = 0
    alterados = set()
    if a.concorrencia > 1:
        ex = concurrent.futures.ThreadPoolExecutor(max_workers=a.concorrencia)
        futuros = {ex.submit(baixar, rec): (ano, nome_indice, rec)
                   for (ano, nome_indice, rec) in lote}
        itens = ((futuros[f], f.result())
                 for f in concurrent.futures.as_completed(futuros))
    else:
        itens = (((ano, nome_indice, rec), baixar(rec))
                 for (ano, nome_indice, rec) in lote)
    for (ano, nome_indice, rec), conteudo in itens:
        nome_arq = rec["ponteiro_upstream"].rsplit("/", 1)[-1]
        rel = f"staging/leis-brasil/federal/{a.tipo}/{ano}/{nome_arq}"
        destino = os.path.join(ROOT, rel)
        ja_existia = os.path.isfile(destino)
        if conteudo is None:
            print(f"FALHA download {nome_arq}"); falhas += 1; continue
        if rec.get("bytes") and len(conteudo) != rec["bytes"]:
            print(f"FALHA bytes {nome_arq}: {len(conteudo)} != {rec['bytes']}"); falhas += 1; continue
        if rec.get("hash") and sha(conteudo) != rec["hash"]:
            print(f"FALHA hash {nome_arq}"); falhas += 1; continue
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        with open(destino, "wb") as f:
            f.write(conteudo)
        txt = conteudo.decode("utf-8", "ignore")
        # Anexos relativos (imagens/PDF) vêm junto para o link resolver.
        for link in sorted(set(re.findall(r"\]\(([^)]+)\)", txt))):
            link = link.strip("<>").split("#")[0]
            if re.match(r"^(https?:|mailto:|data:)", link) or not link:
                continue
            if not re.search(r"\.(png|jpe?g|gif|pdf|svg)$", link, re.I):
                continue
            dst_anexo = os.path.normpath(os.path.join(os.path.dirname(destino), link))
            if os.path.isfile(dst_anexo):
                continue
            url_anexo = rec["ponteiro_upstream"].rsplit("/", 1)[0] + "/" + link
            anexo = baixar({"ponteiro_upstream": url_anexo})
            if anexo:
                os.makedirs(os.path.dirname(dst_anexo), exist_ok=True)
                with open(dst_anexo, "wb") as f:
                    f.write(anexo)
                indice_pasta(os.path.relpath(os.path.dirname(dst_anexo), ROOT),
                             f"Anexos — {a.tipo}")
        arts = artigos(txt)
        if not ja_existia and arts:
            rel_art = f"staging/leis-brasil/federal/artigos/{a.tipo}/{ano}.jsonl"
            p_art = os.path.join(ROOT, rel_art)
            os.makedirs(os.path.dirname(p_art), exist_ok=True)
            with open(p_art, "a", encoding="utf-8") as f:
                for art in arts:
                    f.write(json.dumps({"urn": rec["urn"], "caminho": rel, **art},
                                       ensure_ascii=False) + "\n")
        rec["caminho_local"] = rel
        rec["artigos_indexados"] = len(arts)
        alterados.add(nome_indice)
        ok += 1; artigos_total += len(arts); bytes_total += len(conteudo)

    for nome in alterados:
        with open(os.path.join(indice_dir, nome), "w", encoding="utf-8") as f:
            for r in dados[nome]:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")

    indice_pasta("staging/leis-brasil/federal", "Federal — texto importado")
    indice_pasta(f"staging/leis-brasil/federal/{a.tipo}", f"Federal — {a.tipo}")
    indice_pasta("staging/leis-brasil/federal/artigos", "Artigos/capítulos por norma federal")
    indice_pasta(f"staging/leis-brasil/federal/artigos/{a.tipo}", f"Artigos — {a.tipo}")
    for ano in sorted({x[0] for x in lote}):
        if os.path.isdir(os.path.join(ROOT, f"staging/leis-brasil/federal/{a.tipo}/{ano}")):
            indice_pasta(f"staging/leis-brasil/federal/{a.tipo}/{ano}", f"{a.tipo} — {ano}")

    print(json.dumps({"tipo": a.tipo, "importados": ok, "falhas": falhas,
                      "bytes": bytes_total, "artigos": artigos_total,
                      "restam_filtro": len(pendentes) - ok}, ensure_ascii=False))
    return 0 if falhas == 0 else 2


if __name__ == "__main__":
    sys.exit(main())
