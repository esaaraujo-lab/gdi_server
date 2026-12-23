#!/usr/bin/env python3
"""Valida interligação do índice master da Meggy.

Uso: python3 tools/validar-master.py [--json]
Verifica: órfãos, caminhos/hash do master, índice por pasta,
links MD internos quebrados (justificados em staging/LINKS-PENDENTES.json),
volta ao master/memória nos índices de ramo, interconexões de
disciplinas, entradas para IAs e arquivos gigantes (>1,5 MB, aviso).
Sai 1 se houver erro; avisos não falham.
"""
import hashlib, json, os, re, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STAGING = os.path.join(ROOT, "staging")
INDEX_NAMES = ("INDICE", "VIGENCIA", "REGISTO", "CATALOGO", "COBERTURA",
               "MAPA", "README", "LEIA-ME", "INTERCONEXOES", "MEMORIA")
LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
erros, avisos = [], []


def arquivos_e_pastas():
    arquivos, pastas = [], []
    for dp, dn, fn in os.walk(STAGING):
        dn[:] = sorted(d for d in dn if not d.startswith("."))
        pastas.append(os.path.relpath(dp, ROOT))
        for f in sorted(fn):
            if not f.startswith(".") or f == ".gitkeep":
                arquivos.append(os.path.relpath(os.path.join(dp, f), ROOT))
    return arquivos, pastas


def coletar(no, prefixo, acc):
    """v3: segue ponteiros sub_master conferindo hash e teto de tamanho."""
    for nome, h in no.get("arquivos", []):
        acc[f"{prefixo}/{nome}"] = h
    filhos = no.get("ramificacoes") or {}
    if prefixo == "staging" and no.get("versao") == 3:
        filhos = no.get("ramos") or {}
    for nome, filho in filhos.items():
        if isinstance(filho, dict) and filho.get("sub_master"):
            caminho = filho["sub_master"]
            p = os.path.join(ROOT, caminho)
            if not os.path.isfile(p):
                erros.append(f"sub-master inexistente: {caminho}")
                continue
            bruto = open(p, "rb").read()
            if len(bruto) > 500_000:
                erros.append(f"sub-master acima de 500 KB: {caminho} ({len(bruto)})")
            if hashlib.sha256(bruto).hexdigest()[:12] != filho.get("hash"):
                erros.append(f"hash de sub-master divergente: {caminho}")
            sub = json.loads(bruto.decode("utf-8"))
            antes = len(acc)
            coletar(sub, f"{prefixo}/{nome}", acc)
            if len(acc) - antes != filho.get("total_arquivos"):
                erros.append(f"ramo {prefixo}/{nome}: total do ponteiro "
                             f"{filho.get('total_arquivos')} != coletados "
                             f"{len(acc) - antes}")
        elif isinstance(filho, dict):
            coletar(filho, f"{prefixo}/{nome}", acc)
    return acc


def main():
    arquivos, pastas = arquivos_e_pastas()
    master = json.load(open(os.path.join(STAGING, "INDICE-MASTER.json"),
                            encoding="utf-8"))
    if master.get("versao") == 3:
        raiz_bytes = os.path.getsize(os.path.join(STAGING, "INDICE-MASTER.json"))
        if raiz_bytes > 50_000:
            erros.append(f"raiz do master acima de 50 KB: {raiz_bytes}")
        no_master = coletar(master, "staging", {})
    else:
        no_master = coletar(master["arvore"], "staging", {})
    self_files = {a for a in arquivos
                  if os.path.basename(a) in ("INDICE-MASTER.json",
                                              "INDICE-MASTER.md")}
    orfaos = sorted(set(arquivos) - set(no_master) - self_files)
    if orfaos:
        erros.append(f"órfãos fora do master ({len(orfaos)}): {orfaos[:10]}")
    for caminho, h in no_master.items():
        p = os.path.join(ROOT, caminho)
        if not os.path.isfile(p):
            erros.append(f"master aponta para inexistente: {caminho}")
        elif hashlib.sha256(open(p, "rb").read()).hexdigest()[:12] != h:
            erros.append(f"hash divergente (master velho): {caminho}")
    if master["total_arquivos"] != len(no_master):
        erros.append("total_arquivos do master não bate com a árvore")

    sem_indice = []
    for pasta in pastas:
        nomes = os.listdir(os.path.join(ROOT, pasta))
        if not any(os.path.splitext(n)[0].upper().startswith(INDEX_NAMES)
                   for n in nomes
                   if os.path.isfile(os.path.join(ROOT, pasta, n))):
            sem_indice.append(pasta)
    if sem_indice:
        erros.append(f"pastas sem índice ({len(sem_indice)}): {sem_indice[:10]}")

    pendentes = []
    pend_path = os.path.join(STAGING, "LINKS-PENDENTES.json")
    if os.path.isfile(pend_path):
        pendentes = json.load(open(pend_path, encoding="utf-8")).get("justificados", [])
    justificados = {(j["arquivo"], j["link"]) for j in pendentes}
    quebrados, just, total_links = [], 0, 0
    for caminho in arquivos:
        if not caminho.lower().endswith(".md"):
            continue
        texto = open(os.path.join(ROOT, caminho), encoding="utf-8",
                     errors="ignore").read()
        for m in LINK.finditer(texto):
            url = m.group(1).strip("<>")
            if re.match(r"^(https?:|mailto:|#|data:)", url):
                continue
            total_links += 1
            alvo = urllib.parse.unquote(url.split("#")[0].split("?")[0])
            if not alvo:
                continue
            destino = (alvo.lstrip("/") if alvo.startswith("/")
                       else os.path.normpath(os.path.join(
                           os.path.dirname(caminho), alvo)))
            if not os.path.exists(os.path.join(ROOT, destino)):
                if (caminho, url) in justificados:
                    just += 1
                else:
                    quebrados.append((caminho, url))
    if quebrados:
        erros.append(f"links MD quebrados ({len(quebrados)}): {quebrados[:10]}")

    for ramo in sorted(master["ramos"]):
        pasta = os.path.join(STAGING, ramo)
        indices = [n for n in os.listdir(pasta)
                   if os.path.isfile(os.path.join(pasta, n))
                   and os.path.splitext(n)[0].upper().startswith(INDEX_NAMES)]
        ligados = [n for n in indices
                   if "INDICE-MASTER" in open(os.path.join(pasta, n),
                                              encoding="utf-8",
                                              errors="ignore").read()
                   and "MEMORIA-MEGGY" in open(os.path.join(pasta, n),
                                               encoding="utf-8",
                                               errors="ignore").read()]
        if indices and not ligados:
            erros.append(f"ramo {ramo}: nenhum índice volta ao master/memória")

    inter = json.load(open(os.path.join(
        STAGING, "questoes/INTERCONEXOES.json"), encoding="utf-8"))
    for slug, d in inter["disciplinas"].items():
        for chave, valor in d.items():
            if isinstance(valor, str) and valor.startswith("staging/") \
                    and not os.path.exists(os.path.join(ROOT, valor)):
                erros.append(f"interconexão {slug}.{chave} inexistente: {valor}")

    for entrada in ("staging/LEIA-ME-IA.md", "staging/llms.txt",
                    "llms.txt", "AGENTS.md",
                    "staging/memoria/MEMORIA-MEGGY.md"):
        if not os.path.isfile(os.path.join(ROOT, entrada)):
            erros.append(f"entrada para IAs ausente: {entrada}")

    gigantes = [(os.path.getsize(os.path.join(ROOT, a)), a) for a in arquivos
                if os.path.getsize(os.path.join(ROOT, a)) > 1_500_000]
    if gigantes:
        avisos.append(f"arquivos >1,5 MB ({len(gigantes)}): " + ", ".join(
            f"{a} ({s/1048576:.1f} MiB)" for s, a in sorted(gigantes, reverse=True)))

    rel = {"arquivos": len(arquivos), "pastas": len(pastas),
           "no_master": len(no_master), "orfaos": len(orfaos),
           "pastas_sem_indice": len(sem_indice),
           "links_internos": total_links, "links_quebrados": len(quebrados),
           "links_justificados": just,
           "disciplinas_interconectadas": len(inter["disciplinas"]),
           "gigantes_1_5mb": len(gigantes),
           "erros": erros, "avisos": avisos}
    if "--json" in sys.argv:
        print(json.dumps(rel, ensure_ascii=False, indent=1))
    else:
        print(f"arquivos={rel['arquivos']} pastas={rel['pastas']} "
              f"master={rel['no_master']} órfãos={rel['orfaos']} "
              f"sem_índice={rel['pastas_sem_indice']} "
              f"links={total_links} quebrados={len(quebrados)} "
              f"justificados={just} disciplinas={len(inter['disciplinas'])}")
        for a in avisos:
            print("AVISO:", a)
        for e in erros:
            print("ERRO:", e)
        print("VALIDADOR:", "VERDE" if not erros else "VERMELHO")
    return 1 if erros else 0


if __name__ == "__main__":
    sys.exit(main())
