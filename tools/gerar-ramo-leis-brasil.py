#!/usr/bin/env python3
"""Gera staging/leis-brasil/ — depósito de leis do Brasil da Meggy.

Fontes (texto oficial livre, Lei 9.610/1998 art. 8º IV):
- viniciusdsandrade/leis (MIT) — espelho fatiado federal/estadual/reguladores
- oliveiracarlosadv/Lex-Vade-Mecum (CC-BY-4.0, atribuição) — camada curada

Uso: python3 tools/gerar-ramo-leis-brasil.py [--upstream /tmp/leis-up]
Espera sparse-checkout do upstream em --upstream (padrão /tmp/leis-up) com
as pastas já baixadas; copia texto MD, gera índice filtrável JSONL
(≤1,5 MB/fatia), índice de artigos/capítulos por norma curada e
interconexões. Depois rode gerar-indice-master.py e validar-master.py.
Vigência NÃO é afirmada pelo upstream: situacao vem do YAML quando
existe; o registo verificado vive em staging/leis/VIGENCIA.md.
"""
import hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAMO = os.path.join(ROOT, "staging/leis-brasil")
UP = sys.argv[sys.argv.index("--upstream") + 1] if "--upstream" in sys.argv else "/tmp/leis-up"
PIN_VINICIUS = "5a28c48be2635e6fc648ca78167646194c825d22"
PIN_LEX = "8ecf01ddf4eac8ae830df3e482febfad37469b53"
RAW_V = f"https://raw.githubusercontent.com/viniciusdsandrade/leis/{PIN_VINICIUS}"
RAW_L = f"https://raw.githubusercontent.com/oliveiracarlosadv/Lex-Vade-Mecum/{PIN_LEX}"

CURADO = {  # slug: (disciplinas, titulo)
 "constituicao-federal": (["direito-constitucional"], "Constituição Federal de 1988"),
 "codigo-civil": (["direito-civil"], "Código Civil (Lei 10.406/2002)"),
 "cpc": (["direito-processual-civil"], "Código de Processo Civil (Lei 13.105/2015)"),
 "codigo-penal": (["direito-penal"], "Código Penal (Decreto-Lei 2.848/1940)"),
 "cpp": (["direito-processual-penal"], "Código de Processo Penal (Decreto-Lei 3.689/1941)"),
 "clt": (["direito-do-trabalho"], "CLT (Decreto-Lei 5.452/1943)"),
 "ctn": (["direito-tributario"], "Código Tributário Nacional (Lei 5.172/1966)"),
 "cdc": (["direito-do-consumidor"], "Código de Defesa do Consumidor (Lei 8.078/1990)"),
 "ctb": (["direito-de-transito"], "Código de Trânsito Brasileiro (Lei 9.503/1997)"),
 "codigo-eleitoral": (["direito-eleitoral"], "Código Eleitoral (Lei 4.737/1965)"),
 "lindb": (["direito-civil"], "LINDB (Decreto-Lei 4.657/1942)"),
 "lep": (["direito-penal"], "Lei de Execução Penal (Lei 7.210/1984)"),
 "lei-8213": (["direito-previdenciario"], "Lei 8.213/1991 (benefícios previdenciários)"),
 "estatuto-oab": (["etica-profissional"], "Estatuto da OAB (Lei 8.906/1994)"),
 "ced-oab": (["etica-profissional"], "Código de Ética e Disciplina da OAB"),
 "cpm": (["direito-penal-militar"], "Código Penal Militar (Decreto-Lei 1.001/1969)"),
 "cppm": (["direito-processual-penal-militar"], "Código de Processo Penal Militar (Decreto-Lei 1.002/1969)"),
 "nr-01": (["direito-do-trabalho", "seguranca-do-trabalho"], "NR-01 (disposições gerais SST)"),
 "portaria-mte-2041": (["direito-do-trabalho"], "Portaria MTE 2.041"),
 "ctm-belem": (["direito-tributario"], "Código Tributário do Município de Belém"),
 "tst-precedentes": (["direito-do-trabalho"], "Precedentes do TST"),
 "trt8-precedentes": (["direito-do-trabalho"], "Precedentes do TRT8"),
}

def write(rel, txt):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(txt)

def sha(b): return hashlib.sha256(b).hexdigest()[:12]

def parse_yaml(txt):
    m = re.match(r"^---\n(.*?)\n---\n", txt, re.S); d = {}
    if m:
        for linha in m.group(1).splitlines():
            if ":" in linha:
                k, v = linha.split(":", 1); d[k.strip()] = v.strip().strip('"')
    return d

def artigos(txt):
    """Índice livro/título/capítulo/seção/artigo com âncora (linha)."""
    out, ctx = [], {}
    for i, linha in enumerate(txt.splitlines(), 1):
        h = re.match(r"^(#{2,5})\s+(.*)", linha)
        if h:
            nivel, titulo = len(h.group(1)), h.group(2).strip()
            chave = {2: "parte_livro", 3: "titulo", 4: "capitulo", 5: "secao"}.get(nivel)
            if chave: ctx[chave] = titulo
            m = re.search(r"Art\.?\s*(\d+[ºo°]?(?:-[A-Z])?)", titulo)
            if m: out.append({**ctx, "artigo": m.group(1), "linha": i})
            continue
        m = re.match(r"^\*\*Art\.?\s*(\d+[ºo°]?(?:-[A-Z])?)\*\*", linha)
        if m: out.append({**ctx, "artigo": m.group(1), "linha": i})
    return out

def main():
    registros = []
    # --- camada curada (Lex-Vade-Mecum, texto via raw pinado) ---
    import urllib.request
    for slug, (disc, titulo) in sorted(CURADO.items()):
        url = f"{RAW_L}/leis/{slug}/{slug}-completa.md"
        rel = f"staging/leis-brasil/curado/{slug}.md"
        local = os.path.join(ROOT, rel)
        if os.path.isfile(local) and os.path.getsize(local) > 0:
            txt = open(local, encoding="utf-8", errors="ignore").read()
        else:
            try:
                txt = urllib.request.urlopen(url, timeout=60).read().decode("utf-8", "ignore")
            except Exception as e:
                print(f"AVISO curado {slug}: {e}"); continue
            write(rel, txt)
        arts = artigos(txt)
        write(f"staging/leis-brasil/curado/artigos/{slug}.jsonl",
              "".join(json.dumps(a, ensure_ascii=False) + "\n" for a in arts))
        registros.append({
            "urn": f"lex:{slug}", "esfera": "federal", "tipo": "curado",
            "numero": slug, "data": None, "ementa": titulo,
            "situacao": "nao-verificada", "vigencia": "ver staging/leis/VIGENCIA.md",
            "disciplinas": disc, "caminho_local": rel,
            "ponteiro_upstream": url, "fonte_oficial": "planalto.gov.br (via Lex-Vade-Mecum)",
            "hash": sha(txt.encode()), "artigos_indexados": len(arts)})
    # --- texto federal/estadual já em sparse-checkout no upstream ---
    importados = 0
    for base in ("federal", "estaduais", "reguladores", "tratados"):
        origem = os.path.join(UP, base)
        if not os.path.isdir(origem): continue
        for dp, dn, fn in os.walk(origem):
            dn[:] = [d for d in dn if not d.startswith(("_", "."))]
            for nome in sorted(fn):
                if not nome.endswith(".md"): continue
                src = os.path.join(dp, nome)
                rel_up = os.path.relpath(src, UP)
                rel = f"staging/leis-brasil/{rel_up}"
                dst = os.path.join(ROOT, rel)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copyfile(src, dst); importados += 1
                txt = open(src, encoding="utf-8", errors="ignore").read(8192)
                y = parse_yaml(txt)
                partes = rel_up.split("/")
                registros.append({
                    "urn": y.get("urn") or f"vinicius:{rel_up}",
                    "esfera": partes[0], "tipo": partes[1] if len(partes) > 1 else None,
                    "numero": y.get("numero"), "data": y.get("data"),
                    "ementa": y.get("ementa"), "situacao": y.get("situacao", "nao-informada"),
                    "vigencia": "nao-certificada-upstream; ver staging/leis/VIGENCIA.md",
                    "disciplinas": [], "caminho_local": rel,
                    "ponteiro_upstream": f"{RAW_V}/{rel_up}",
                    "fonte_oficial": y.get("fonte"), "hash": sha(open(src,'rb').read())})
    print(f"curado+upstream importados: {len(registros)} registros ({importados} do sparse)")
    # --- índice filtrável JSONL fatiado ≤1,5 MB por esfera/tipo ---
    grupos = {}
    for r in registros:
        grupos.setdefault(f"{r['esfera']}-{r['tipo']}", []).append(r)
    fatias = []
    for grupo, regs in sorted(grupos.items()):
        parte, buf = 0, []
        def flush():
            nonlocal parte, buf
            if not buf: return
            nome = f"staging/leis-brasil/indice/{grupo}-{parte:02d}.jsonl"
            write(nome, "".join(buf)); fatias.append((nome, len(buf))); buf = []; parte += 1
        for r in regs:
            linha = json.dumps(r, ensure_ascii=False) + "\n"
            if sum(len(x.encode()) for x in buf) + len(linha.encode()) > 1_400_000: flush()
            buf.append(linha)
        flush()
    write("staging/leis-brasil/indice/INDICE.md",
          "# Índice filtrável — leis-brasil\n\nVoltar: [master](../../INDICE-MASTER.md) · "
          "[memória](../../memoria/MEMORIA-MEGGY.md) · [ramo](../INDICE.md)\n\n"
          + "\n".join(f"- `{os.path.basename(n)}` — {c} registros" for n, c in fatias) + "\n")
    print("fatias de índice:", fatias)
    return 0

if __name__ == "__main__":
    sys.exit(main())
