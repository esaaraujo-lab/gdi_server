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
        jsonl = (f"staging/bancas/colecao-500k/questoes/"
                 f"{a['colecao']}.jsonl") if a.get("colecao") else None
        if jsonl and not existe(jsonl):
            jsonl = None  # ausência declarada, nunca caminho inventado
        inter["disciplinas"][slug] = {
            "colecao_slug": a.get("colecao"),
            "jsonl": jsonl,
            "cartao_disciplina": cartao if existe(cartao) else None,
            "doutrina": dout_path,
            "via_alias": a.get("via"),
        }
    # Todas as disciplinas da coleção entram: sem alias, ausência
    # declarada (doutrina/cartão null), nunca disciplina fora da árvore.
    for d in col["disciplinas"]:
        if d["slug"] not in inter["disciplinas"]:
            jsonl = f"staging/bancas/colecao-500k/questoes/{d['slug']}.jsonl"
            cartao = f"staging/bancas/disciplinas/{d['slug']}.md"
            inter["disciplinas"][d["slug"]] = {
                "colecao_slug": d["slug"],
                "jsonl": jsonl if existe(jsonl) else None,
                "cartao_disciplina": cartao if existe(cartao) else None,
                "doutrina": None,
                "via_alias": None,
            }
    inter["disciplinas"] = dict(sorted(inter["disciplinas"].items()))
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

    write("staging/skills/INDICE.md", """# Skills — ramificação do master (apontador)

As skills da Meggy são ramificação de primeira classe do índice
master (`staging/INDICE-MASTER.json`), ligadas à memória master
(`staging/memoria/MEMORIA-MEGGY.md`) e à entrada para IAs
(`staging/LEIA-ME-IA.md`).

Fonte de trabalho vive fora deste repo (custom-skills locais das
frentes) e publica para cá — Regras de Ouro §4 e §15, apontadores
apenas, sem copiar texto das regras nem inventar conteúdo das
skills. Skill nova/alterada: commit do MD neste ramo + master
regenerado, sem deploy.

## Skills master por ramo (apontadores, publicação pendente da frente dona)

| Skill (local) | Ramo que ela navega |
|---|---|
| meggy-kb-mega | `staging/INDICE-MASTER.json` (todos os ramos) |
| leis | `staging/leis/` |
| bancas | `staging/bancas/` |
| doutrinas | `staging/doutrinas/` |
| questões | `staging/questoes/` |
| editais | `staging/bancas/editais/` |
| plano | `staging/planos/` |
| resumo | geração × `staging/doutrinas/` + `staging/leis/` |
| simulado | `staging/questoes/` × cursos do aluno |
| redação | `staging/bancas/` (provas/perfis) |
| prova-oral | `staging/jurisprudencia/` + `staging/doutrinas/` |
""")
    write("staging/planos/INDICE.md", """# Planos de estudo — ramificação do master (apontador pendente)

Ramificação de primeira classe do índice master
(`staging/INDICE-MASTER.json`), ligada à memória master
(`staging/memoria/MEMORIA-MEGGY.md`), a questões
(`staging/questoes/INTERCONEXOES.md`) e a editais
(`staging/bancas/editais/INDICE.md`). Regras de Ouro §15 (apontador).

Conteúdo ainda local na frente dona, publicação pendente — ausência
declarada, nada inventado aqui:

- Planos de estudo e MD de questões por edital: Receita/FGV,
  PC-TO/Cebraspe, Cofen/Quadrix, ANPD.
- Editais completos já em pacote aguardando aceitação para subir.

Quando publicar: MD neste ramo (um por edital/plano), ligando
disciplinas do mapa curso→disciplina→banca
(`staging/questoes/MAPA-CURSO-DISCIPLINA-BANCA.md`), + master
regenerado, sem deploy.
""")
    # Mapa curso->disciplina->banca a partir do que existe; curso é
    # lacuna declarada (vive nos cursos/planos do aluno, sem ficheiro
    # único no repo).
    por_slug = {d["slug"]: d for d in mapa["disciplinas"]}
    mapa_curso = {
        "descricao": "Mapa curso→disciplina→banca gerado do repo. "
                     "Curso não tem ficheiro único no repo (vive nos "
                     "cursos/planos do aluno e nos ganchos/catálogos): "
                     "lacuna declarada, disciplina→banca é o elo "
                     "publicado.",
        "master": "staging/INDICE-MASTER.json",
        "memoria": "staging/memoria/MEMORIA-MEGGY.md",
        "lacunas": ["curso: sem ficheiro único no repo; cruzar com "
                    "user_courses/planos do aluno em runtime",
                    "ganchos.json de leis/fitness não publicado "
                    "(apontadores nos índices declaram a ausência)"],
        "disciplinas": {},
    }
    for slug, v in sorted(inter["disciplinas"].items()):
        d = por_slug.get(v["colecao_slug"] or "", {})
        bancas = sorted((d.get("bancas") or {}).items(),
                        key=lambda kv: -kv[1])[:5]
        mapa_curso["disciplinas"][slug] = {
            "curso": None,
            "colecao_slug": v["colecao_slug"],
            "total_questoes": d.get("total"),
            "top_bancas": dict(bancas),
            "jsonl": v["jsonl"],
            "cartao_disciplina": v["cartao_disciplina"],
            "doutrina": v["doutrina"],
            "leis": inter["leis"],
            "jurisprudencia": inter["jurisprudencia"],
            "editais": inter["editais"],
            "planos": "staging/planos/INDICE.md",
        }
    dump("staging/questoes/MAPA-CURSO-DISCIPLINA-BANCA.json", mapa_curso)
    linhas = ["# Mapa curso → disciplina → banca", "",
              "Gerado por `tools/gerar-ramo-questoes.py`. Curso: lacuna",
              "declarada (sem ficheiro único no repo; cruza em runtime",
              "com cursos/planos do aluno). Master:",
              "`staging/INDICE-MASTER.json` · Memória:",
              "`staging/memoria/MEMORIA-MEGGY.md` · Planos:",
              "`staging/planos/INDICE.md`.", "",
              "| Disciplina | Questões | Top bancas | Doutrina |",
              "|---|---:|---|---|"]
    for slug, v in mapa_curso["disciplinas"].items():
        top = ", ".join(f"{b} {n}" for b, n in v["top_bancas"].items()) or "—"
        linhas.append(f"| `{slug}` | {v['total_questoes'] or '—'} | {top} | "
                      f"`{v['doutrina'] or '— (sem equivalente)'}` |")
    write("staging/questoes/MAPA-CURSO-DISCIPLINA-BANCA.md",
          "\n".join(linhas) + "\n")
    print(f"ramo questoes gerado: {col['total_questoes']} questões, "
          f"{col['total_disciplinas']} disciplinas, "
          f"{len(inter['disciplinas'])} interconexões "
          f"({com_dout} com doutrina)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
