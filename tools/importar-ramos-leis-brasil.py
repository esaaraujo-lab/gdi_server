#!/usr/bin/env python3
"""Importa texto estadual/reguladores/tribunais do upstream pinado.

Blocos relevantes a concurso (não o genérico estadual/municipal,
que fica ponteiro): constituições estaduais + Lei Orgânica do DF,
instruções normativas TCU/CGU/RFB/BCB, resoluções TCU/CNMP e do
Poder Judiciário. Lista via API de árvores do GitHub no commit
pinado, baixa raw, verifica git-blob sha1, grava em
staging/leis-brasil/<ramo>/..., gera índice de artigos agregado e
índice filtrável JSONL em indice/. Retomável: arquivo já presente
com hash certo não rebaixa nem duplica artigo.

Uso: python3 tools/importar-ramos-leis-brasil.py
Depois: gerar-indice-master.py + validar-master.py + commit/push.
"""
import concurrent.futures, hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIN = "5a28c48be2635e6fc648ca78167646194c825d22"
RAW = f"https://raw.githubusercontent.com/viniciusdsandrade/leis/{PIN}"
API = "https://api.github.com/repos/viniciusdsandrade/leis"

# (origem upstream, destino staging/leis-brasil/..., índice, esfera, tipo)
BLOCOS = [
    ("reguladores/tcu/instrucoes-normativas", "reguladores/tcu/instrucoes-normativas", "reguladores-tcu-instrucoes-normativas", "reguladores", "tcu-instrucoes-normativas"),
    ("reguladores/tcu/resolucoes", "reguladores/tcu/resolucoes", "reguladores-tcu-resolucoes", "reguladores", "tcu-resolucoes"),
    ("reguladores/cgu/instrucoes-normativas", "reguladores/cgu/instrucoes-normativas", "reguladores-cgu-instrucoes-normativas", "reguladores", "cgu-instrucoes-normativas"),
    ("reguladores/rfb/instrucoes-normativas", "reguladores/rfb/instrucoes-normativas", "reguladores-rfb-instrucoes-normativas", "reguladores", "rfb-instrucoes-normativas"),
    ("reguladores/bcb/instrucoes-normativas", "reguladores/bcb/instrucoes-normativas", "reguladores-bcb-instrucoes-normativas", "reguladores", "bcb-instrucoes-normativas"),
    ("reguladores/cnmp/resolucoes", "tribunais/cnmp/resolucoes", "tribunais-cnmp-resolucoes", "tribunais", "cnmp-resolucoes"),
    ("reguladores/poder-judiciario/resolucoes", "tribunais/poder-judiciario/resolucoes", "tribunais-poder-judiciario-resolucoes", "tribunais", "poder-judiciario-resolucoes"),
    ("reguladores/poder-judiciario/sumulas", "tribunais/poder-judiciario/sumulas", "tribunais-poder-judiciario-sumulas", "tribunais", "poder-judiciario-sumulas"),
]
UFS = "AC AL AM AP BA CE ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()


def sha(b):
    return hashlib.sha1(b"blob " + str(len(b)).encode() + b"\x00" + b).hexdigest()


def get_json(url):
    # gh autenticado: API anônima estoura rate limit na listagem.
    caminho = url.replace("https://api.github.com/", "")
    r = subprocess.run(["gh", "api", caminho],
                       capture_output=True, text=True, timeout=60)
    return json.loads(r.stdout)


def baixar(url):
    for _ in range(3):
        try:
            r = subprocess.run(["curl", "-sL", "--max-time", "25", url],
                               capture_output=True, timeout=40)
            if r.returncode == 0 and r.stdout:
                return r.stdout
        except Exception:
            pass
    return None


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
    p = os.path.join(ROOT, rel_dir, "INDICE.md")
    if os.path.isfile(p):
        return
    volta = "../" * rel_dir.count("/")
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(f"# {titulo}\n\nVoltar: [master]({volta}INDICE-MASTER.md) · "
                f"[memória]({volta}memoria/MEMORIA-MEGGY.md) · "
                f"[leis-brasil]({volta}leis-brasil/INDICE.md)\n\n"
                "Texto importado do upstream pinado (ver "
                "`staging/leis-brasil/FONTE-E-LICENCA.md`); índice "
                "filtrável em `staging/leis-brasil/indice/`. "
                "Vigência: confira a fonte oficial no YAML; OCR "
                "declarado no upstream quando a fonte é escaneada.\n")


def listar(origem):
    """[(caminho_upstream, size, sha)] de .md sob origem (ano/arquivo)."""
    d = get_json(f"{API}/contents/{origem}?ref={PIN}")
    out = []
    if not isinstance(d, list):
        print(f"AVISO listar {origem}: {str(d)[:120]}")
        return out
    for item in d:
        if item["type"] == "file" and item["name"].endswith(".md"):
            out.append((f"{origem}/{item['name']}", item["size"], item["sha"]))
        elif item["type"] == "dir" and not item["name"].startswith(("_", ".")):
            t = get_json(item["git_url"] + "?recursive=1")
            for x in t.get("tree", []):
                if x["type"] == "blob" and x["path"].endswith(".md"):
                    out.append((f"{origem}/{item['name']}/{x['path']}",
                                x.get("size"), x["sha"]))
    return out


def importar(itens, destino_base, indice_nome, esfera, tipo):
    """itens: [(upstream, size, sha)]; grava sob destino_base mantendo
    o sufixo após o prefixo comum tratado pelo chamador via rel."""
    registros, ok, falhas, bytes_total, artigos_total = [], 0, 0, 0, 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        futuros = {}
        for upstream, size, gitsha in itens:
            rel_sufixo = upstream.split("/", 2)[-1] if esfera == "estadual" else None
            futuros[ex.submit(baixar, f"{RAW}/{upstream}")] = (upstream, size, gitsha)
        for f in concurrent.futures.as_completed(futuros):
            upstream, size, gitsha = futuros[f]
            conteudo = f.result()
            nome = upstream.rsplit("/", 1)[-1]
            ano = upstream.rsplit("/", 2)[-2]
            rel = f"staging/leis-brasil/{destino_base}/{ano}/{nome}"
            destino = os.path.join(ROOT, rel)
            ja = os.path.isfile(destino)
            if conteudo is None or sha(conteudo) != gitsha:
                print(f"FALHA {upstream}"); falhas += 1; continue
            os.makedirs(os.path.dirname(destino), exist_ok=True)
            with open(destino, "wb") as fh:
                fh.write(conteudo)
            txt = conteudo.decode("utf-8", "ignore")
            arts = artigos(txt)
            if not ja and arts:
                rel_art = f"staging/leis-brasil/{destino_base}/artigos/{ano}.jsonl"
                p_art = os.path.join(ROOT, rel_art)
                os.makedirs(os.path.dirname(p_art), exist_ok=True)
                with open(p_art, "a", encoding="utf-8") as fh:
                    for art in arts:
                        fh.write(json.dumps({"urn": f"vinicius:{upstream}",
                                             "caminho": rel, **art},
                                            ensure_ascii=False) + "\n")
            registros.append({
                "urn": f"vinicius:{upstream}", "esfera": esfera, "tipo": tipo,
                "numero": nome[:-3], "data": ano, "ementa": None,
                "situacao": "nao-informada",
                "vigencia": "nao-certificada-upstream; confira fonte oficial no YAML",
                "disciplinas": [], "caminho_local": rel,
                "ponteiro_upstream": f"{RAW}/{upstream}",
                "fonte_oficial": "YAML no arquivo (fonte)",
                "hash": gitsha[:12], "bytes": len(conteudo),
                "artigos_indexados": len(arts)})
            ok += 1; bytes_total += len(conteudo); artigos_total += len(arts)
    registros.sort(key=lambda r: r["urn"])
    indice_dir = os.path.join(ROOT, "staging/leis-brasil/indice")
    parte, buf = 0, []
    for r in registros:
        linha = json.dumps(r, ensure_ascii=False) + "\n"
        if sum(len(x.encode()) for x in buf) + len(linha.encode()) > 1_400_000:
            with open(os.path.join(indice_dir, f"{indice_nome}-{parte:02d}.jsonl"),
                      "w", encoding="utf-8") as fh:
                fh.writelines(buf)
            buf, parte = [], parte + 1
        buf.append(linha)
    if buf:
        with open(os.path.join(indice_dir, f"{indice_nome}-{parte:02d}.jsonl"),
                  "w", encoding="utf-8") as fh:
            fh.writelines(buf)
    # INDICE.md em todas as pastas do destino
    base = os.path.join(ROOT, "staging/leis-brasil", destino_base)
    for dp, dn, fn in os.walk(base):
        indice_pasta(os.path.relpath(dp, ROOT), f"{tipo} — {os.path.basename(dp)}")
    # pastas-mãe
    partes = destino_base.split("/")
    for i in range(1, len(partes)):
        indice_pasta("staging/leis-brasil/" + "/".join(partes[:i]),
                     "Leis do Brasil — " + partes[i - 1])
    print(json.dumps({"bloco": indice_nome, "importados": ok, "falhas": falhas,
                      "bytes": bytes_total, "artigos": artigos_total},
                     ensure_ascii=False))
    return falhas


def main():
    falhas = 0
    # Constituições estaduais + Lei Orgânica do DF
    itens = []
    for uf in UFS:
        itens += listar(f"estaduais/{uf}/constituicao")
    itens += listar("estaduais/DF/lei-organica")
    # destino por UF: reusa importar com destino estadual/constituicoes
    # mantendo UF no nome para não colidir anos iguais
    falhas += importar_constituicoes(itens)
    for origem, destino, indice, esfera, tipo in BLOCOS:
        falhas += importar(listar(origem), destino, indice, esfera, tipo)
    return 0 if falhas == 0 else 2


def importar_constituicoes(itens):
    registros, ok, falhas, bytes_total, artigos_total = [], 0, 0, 0, 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        futuros = {ex.submit(baixar, f"{RAW}/{u}"): (u, s, g) for u, s, g in itens}
        for f in concurrent.futures.as_completed(futuros):
            upstream, size, gitsha = futuros[f]
            conteudo = f.result()
            uf = upstream.split("/")[1]
            nome = upstream.rsplit("/", 1)[-1]
            rel = f"staging/leis-brasil/estadual/constituicoes/{uf}/{nome}"
            destino = os.path.join(ROOT, rel)
            ja = os.path.isfile(destino)
            if conteudo is None or sha(conteudo) != gitsha:
                print(f"FALHA {upstream}"); falhas += 1; continue
            os.makedirs(os.path.dirname(destino), exist_ok=True)
            with open(destino, "wb") as fh:
                fh.write(conteudo)
            arts = artigos(conteudo.decode("utf-8", "ignore"))
            if not ja and arts:
                p_art = os.path.join(
                    ROOT, f"staging/leis-brasil/estadual/constituicoes/artigos/{uf}.jsonl")
                os.makedirs(os.path.dirname(p_art), exist_ok=True)
                with open(p_art, "a", encoding="utf-8") as fh:
                    for art in arts:
                        fh.write(json.dumps({"urn": f"vinicius:{upstream}",
                                             "caminho": rel, **art},
                                            ensure_ascii=False) + "\n")
            registros.append({
                "urn": f"vinicius:{upstream}", "esfera": "estadual",
                "tipo": "constituicao-estadual" if uf != "DF" else "lei-organica-df",
                "numero": uf, "data": upstream.rsplit("/", 2)[-2],
                "ementa": f"Constituição do Estado ({uf})" if uf != "DF"
                          else "Lei Orgânica do Distrito Federal",
                "situacao": "nao-informada",
                "vigencia": "nao-certificada-upstream; confira fonte oficial no YAML",
                "disciplinas": ["direito-constitucional"], "caminho_local": rel,
                "ponteiro_upstream": f"{RAW}/{upstream}",
                "fonte_oficial": "YAML no arquivo (fonte)",
                "hash": gitsha[:12], "bytes": len(conteudo),
                "artigos_indexados": len(arts)})
            ok += 1; bytes_total += len(conteudo); artigos_total += len(arts)
    registros.sort(key=lambda r: r["numero"])
    with open(os.path.join(ROOT, "staging/leis-brasil/indice/estadual-constituicoes-00.jsonl"),
              "w", encoding="utf-8") as fh:
        for r in registros:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    base = os.path.join(ROOT, "staging/leis-brasil/estadual")
    for dp, dn, fn in os.walk(base):
        indice_pasta(os.path.relpath(dp, ROOT),
                     "Estadual — " + os.path.basename(dp))
    print(json.dumps({"bloco": "estadual-constituicoes", "importados": ok,
                      "falhas": falhas, "bytes": bytes_total,
                      "artigos": artigos_total}, ensure_ascii=False))
    return falhas


if __name__ == "__main__":
    sys.exit(main())
