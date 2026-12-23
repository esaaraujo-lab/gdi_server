#!/usr/bin/env python3
"""Gera o ramo staging/questoes/ (1ª classe) + apontadores skills/regras.

Fonte: catálogos já no repo (coleção 105.501 e banco curado) e ALIASES
de disciplinas. Não duplica questões: o JSONL da coleção já vive em
staging/bancas/colecao-500k/questoes/ (241 ficheiros, ~80 MiB); aqui
entram índices, mapa disciplina→banca→ano e interconexões validadas.
Questões vivas: D1 meggy-questoes; fatias disciplina→banca→ano são
geradas no deploy para Static Assets (4.838 fatias) — ponteiros, não
cópia. Depois rode tools/gerar-indice-master.py.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return json.load(f)


def dump(p, obj):
    os.makedirs(os.path.dirname(os.path.join(ROOT, p)), exist_ok=True)
    with open(os.path.join(ROOT, p), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")


def write(p, txt):
    os.makedirs(os.path.dirname(os.path.join(ROOT, p)), exist_ok=True)
    with open(os.path.join(ROOT, p), "w", encoding="utf-8") as f:
        f.write(txt)


def existe(p):
    return os.path.exists(os.path.join(ROOT, p))


def main():
    col = load("staging/bancas/colecao-500k/catalogo.json")
    cur = load("staging/bancas/questoes/catalogo.json")
    ali = load("staging/bancas/disciplinas/ALIASES.json")
    erros = []

    mapa = {
        "fonte": "staging/bancas/colecao-500k/catalogo.json",
        "total_questoes": col["total_questoes"],
        "total_disciplinas": col["total_disciplinas"],
        "bancas": col["bancas"],
        "anos": col["anos"],
        "vivas": {
            "d1": "meggy-questoes (105.501 questões; leitura D1 primeiro)",
            "assets": "fatias disciplina→banca→ano geradas no deploy "
                      "para Static Assets (4.838 fatias), fallback jsDelivr",
            "git": "JSONL fonte em staging/bancas/colecao-500k/questoes/"
                   "<slug>.jsonl — sem duplicar neste ramo",
        },
        "disciplinas": [],
    }
    for d in col["disciplinas"]:
        jsonl = f"staging/bancas/colecao-500k/questoes/{d['slug']}.jsonl"
        if not existe(jsonl):
            erros.append(f"JSONL em falta: {jsonl}")
        mapa["disciplinas"].append({
            "slug": d["slug"], "disciplina": d["disciplina"],
            "total": d["total"], "bancas": d["bancas"],
            "anos": d["anos"], "banca_ano": d["banca_ano"],
            "jsonl": jsonl,
        })
    if sum(d["total"] for d in mapa["disciplinas"]) != col["total_questoes"]:
        erros.append("soma das disciplinas != total_questoes")

    # Interconexões por disciplina base: questões ↔ doutrina ↔ leis ↔
    # jurisprudência ↔ bancas/editais, via ALIASES (ganchos existentes).
    juris = open(os.path.join(
        ROOT, "staging/jurisprudencia/INDICE.md"), encoding="utf-8").read()
    secoes = re.findall(r"^## (.+?) \(\d+\)", juris, re.M)
    inter = {
        "descricao": "Ligações cruzadas por disciplina: questões (coleção "
                     "e banco curado), doutrina, leis/vigência, "
                     "jurisprudência e bancas/editais. Caminhos validados "
                     "na geração; ausência é declarada, nunca inventada.",
        "master": "staging/INDICE-MASTER.json",
        "memoria": "staging/memoria/MEMORIA-MEGGY.md",
        "leis": ["staging/leis/INDICE.md", "staging/leis/VIGENCIA.md"],
        "jurisprudencia": ["staging/jurisprudencia/INDICE.md",
                           "staging/jurisprudencia/CATALOGO.md"],
        "secoes_jurisprudencia": secoes,
        "bancas": "staging/bancas/INDICE.md",
        "editais": "staging/bancas/editais/INDICE.md",
        "disciplinas": {},
    }
    for slug, a in sorted(ali["aliases"].items()):
        dout = a.get("doutrina")
        dout_path = f"staging/doutrinas/{dout}/INDICE.md" if dout else None
        if dout_path and not existe(dout_path):
            erros.append(f"índice doutrina em falta: {dout_path}")
            dout_path = None
        cartao = f"staging/bancas/disciplinas/{slug}.md"
        inter["disciplinas"][slug] = {
            "colecao_slug": a.get("colecao"),
            "jsonl": (f"staging/bancas/colecao-500k/questoes/"
                      f"{a['colecao']}.jsonl") if a.get("colecao") else None,
            "cartao_disciplina": cartao if existe(cartao) else None,
            "doutrina": dout_path,
            "via_alias": a.get("via"),
        }
    for p in inter["leis"] + inter["jurisprudencia"] + [
            inter["bancas"], inter["editais"], inter["memoria"]]:
        if not existe(p):
            erros.append(f"caminho interconexão em falta: {p}")

    if erros:
        print("RAMO QUESTÕES INVÁLIDO:", *erros, sep="\n  ")
        return 1

    dump("staging/questoes/MAPA-DISCIPLINA-BANCA-ANO.json", mapa)
    dump("staging/questoes/INTERCONEXOES.json", inter)
    com_dout = sum(1 for v in inter["disciplinas"].values() if v["doutrina"])
    write("staging/questoes/INDICE.md", f"""# Questões — ramo de primeira classe do master

Repositório único da Meggy: `esaaraujo-lab/gdi_server@main`, sob
`staging/`, ramificado pelo índice master
(`staging/INDICE-MASTER.json`) e ligado à memória master
(`staging/memoria/MEMORIA-MEGGY.md`). Regras de Ouro §15 (apontador;
texto na fonte única das regras, fora deste repo).

## Onde as questões vivem (sem duplicar)

- **Vivas:** D1 `meggy-questoes` — {col['total_questoes']} questões,
  {col['total_disciplinas']} disciplinas. Leitura D1 primeiro.
- **Fatias:** disciplina→banca→ano geradas no deploy para Static
  Assets (4.838 fatias), fallback jsDelivr. Ponteiro, não cópia.
- **Fonte no git:** JSONL da coleção em
  `staging/bancas/colecao-500k/questoes/<slug>.jsonl`
  (241 ficheiros, ~80 MiB, já commitados — este ramo liga, não duplica).
- **Banco curado:** {cur['total_questoes']} questões reais com gabarito
  confirmado em `staging/bancas/questoes/<banca>/<exame>/`, índice em
  `staging/bancas/questoes/INDICE.md`.

## Neste ramo

- `MAPA-DISCIPLINA-BANCA-ANO.json` — mapa completo das
  {col['total_disciplinas']} disciplinas: total, bancas, anos,
  banca×ano e caminho do JSONL fonte, gerado de
  `staging/bancas/colecao-500k/catalogo.json`.
- `INTERCONEXOES.json` / `INTERCONEXOES.md` — ligações cruzadas por
  disciplina com doutrina, leis/vigência, jurisprudência e
  bancas/editais ({com_dout} disciplinas com doutrina ligada via
  `staging/bancas/disciplinas/ALIASES.json`; ausência declarada).
- Gerador: `tools/gerar-ramo-questoes.py` (valida caminhos e somas;
  depois rode `tools/gerar-indice-master.py`).

## Cruzamento com o aluno

A Meggy cruza este ramo com os cursos/disciplinas do aluno: geração e
tutor puxam questões reais da banca/disciplina, prova/simulado filtra
frente→disciplina→assunto→banca→ano, sempre com lei vigente
(`staging/leis/VIGENCIA.md`), julgados
(`staging/jurisprudencia/INDICE.md`) e doutrina da disciplina ao lado.
""")
    linhas = ["# Interconexões — questões × biblioteca", "",
              "Gerado por `tools/gerar-ramo-questoes.py` a partir de",
              "`staging/bancas/disciplinas/ALIASES.json`. Leis:",
              "`staging/leis/INDICE.md` + `VIGENCIA.md` · Jurisprudência:",
              "`staging/jurisprudencia/INDICE.md` · Bancas/editais:",
              "`staging/bancas/INDICE.md`, `staging/bancas/editais/INDICE.md`",
              "· Memória: `staging/memoria/MEMORIA-MEGGY.md` · Master:",
              "`staging/INDICE-MASTER.json`.", "",
              "| Disciplina | Coleção (JSONL) | Doutrina |",
              "|---|---|---|"]
    for slug, v in inter["disciplinas"].items():
        linhas.append(f"| `{slug}` | `{v['jsonl'] or '—'}` | "
                      f"`{v['doutrina'] or '— (sem equivalente)'}` |")
    write("staging/questoes/INTERCONEXOES.md", "\n".join(linhas) + "\n")

    write("staging/skills/INDICE.md", """# Skills — ramificação do master (apontador)

As skills da Meggy são ramificação de primeira classe do índice
master (`staging/INDICE-MASTER.json`), ligadas à memória master
(`staging/memoria/MEMORIA-MEGGY.md`).

Fonte de trabalho das skills vive fora deste repo (bases locais das
frentes) e publica para cá — Regras de Ouro §4 (skills buscar no
GitHub) e §15 (desenho master), apontadores apenas, sem copiar texto
das regras. Skill nova ou alterada: commit do MD da skill neste ramo
+ master regenerado (`tools/gerar-indice-master.py`), sem deploy.
""")
    write("staging/regras/INDICE.md", """# Regras de Ouro — ramificação do master (apontador)

As Regras de Ouro são ramificação de primeira classe do índice master
(`staging/INDICE-MASTER.json`), mas o texto vive na fonte única fora
deste repo (`GOLDEN_RULES.md` da frente dona) — aqui só apontadores
por número, nunca cópia do texto.

Apontadores usados neste repo: §2 (MD de memória commita automático),
§4 (skills buscar no GitHub), §12 (gdi_server acompanha a plataforma),
§14 (nunca quebrar login do admin), §15 (desenho master: material
novo por commit + master regenerado, sem deploy; memória master em
`staging/memoria/MEMORIA-MEGGY.md`).
""")
    print(f"ramo questoes gerado: {col['total_questoes']} questões, "
          f"{col['total_disciplinas']} disciplinas, "
          f"{len(inter['disciplinas'])} interconexões "
          f"({com_dout} com doutrina)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
