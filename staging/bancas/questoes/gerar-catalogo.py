#!/usr/bin/env python3
"""Gera CATALOGO.md + catalogo.json do banco curado (complemento do INDICE).

O INDICE.md roteia banca -> exame -> total. Este catálogo dá o eixo que
faltava para navegação assertiva: disciplina -> total, por banca e por
ano, com os ficheiros exactos da fatia. Contagem: linhas ^## Q / ^### Q
(método do INDICE). Idempotente.
"""
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

BASE = Path(__file__).resolve().parent
QRE = re.compile(r"^#{2,3} Q\d", re.M)
ANO_RE = re.compile(r"-(\d{4})$")


def main() -> None:
    disc = defaultdict(lambda: {"total": 0, "bancas": Counter(),
                                "anos": Counter(), "ficheiros": []})
    bancas_global, anos_global = Counter(), Counter()
    total = 0
    for f in sorted(BASE.glob("*/*/*.md")):
        if f.name == "INDICE.md":
            continue
        banca, exame, slug = f.parts[-3], f.parts[-2], f.stem
        n = len(QRE.findall(f.read_text(encoding="utf-8", errors="ignore")))
        if not n:
            continue
        m = ANO_RE.search(exame)
        ano = m.group(1) if m else "sem-ano"
        d = disc[slug]
        d["total"] += n
        d["bancas"][banca] += n
        d["anos"][ano] += n
        d["ficheiros"].append(
            {"caminho": f"{banca}/{exame}/{f.name}", "questoes": n})
        bancas_global[banca] += n
        anos_global[ano] += n
        total += n

    disciplinas = [{
        "slug": slug, "total": d["total"],
        "bancas": dict(d["bancas"].most_common()),
        "anos": dict(sorted(d["anos"].items())),
        "ficheiros": sorted(d["ficheiros"], key=lambda x: x["caminho"]),
    } for slug, d in sorted(disc.items())]

    catalogo = {
        "fonte": "banco curado staging/bancas/questoes/<banca>/<exame>/"
                 "<disciplina>.md (gabarito confirmado; roteamento "
                 "banca->exame no INDICE.md)",
        "total_questoes": total,
        "total_disciplinas": len(disciplinas),
        "bancas": dict(bancas_global.most_common()),
        "anos": dict(sorted(anos_global.items())),
        "disciplinas": disciplinas,
    }
    (BASE / "catalogo.json").write_text(
        json.dumps(catalogo, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8")

    L = ["# Banco curado — CATÁLOGO por disciplina (navegação assertiva)\n",
         "Gerado por `gerar-catalogo.py` (contagem `^## Q<digito>`/`^### Q<digito>`). "
         "Complementa o `INDICE.md` (banca → exame → total) com o eixo "
         "disciplina → banca/ano → ficheiro exacto da fatia. "
         "Ano = ano no slug do exame (`sem-ano` = exame sem ano no "
         "slug, ex. `oab-1fase`).\n",
         "**Como navegar (Meggy):** master `meggy-kb-mega` ramo "
         "Questões → este catálogo (ou o INDICE, conforme o eixo do "
         "pedido) → resolver disciplina/banca/ano com contagens → ler "
         "só o ficheiro da fatia. Fatia fora do catálogo não existe: "
         "dizer o que existe. Nunca ler o banco inteiro.\n",
         f"**Total: {total:,} questões reais** em "
         f"{len(disciplinas)} disciplinas, {len(bancas_global)} bancas."
         .replace(",", ".") + "\n",
         "## Bancas (global)\n",
         " · ".join(f"{b} {n:,}".replace(",", ".")
                    for b, n in bancas_global.most_common()) + "\n",
         "## Anos (global)\n",
         " · ".join(f"{a}: {n:,}".replace(",", ".")
                    for a, n in sorted(anos_global.items())) + "\n",
         "## Disciplinas (índice alfabético)\n",
         "| Disciplina (slug) | Questões | Bancas | Anos |",
         "|---|---:|---|---|"]
    for d in disciplinas:
        L.append(f"| [{d['slug']}](#{d['slug']}) | {d['total']:,} | "
                 + " · ".join(f"{b} {n}" for b, n in d["bancas"].items())
                 + " | " + " · ".join(f"{a}: {n}"
                                      for a, n in d["anos"].items())
                 + " |")
    L.append("")
    for d in disciplinas:
        L.append(f"## {d['slug']}\n")
        L.append(f"**{d['total']:,} questões.** Bancas: "
                 .replace(",", ".")
                 + " · ".join(f"{b} {n}" for b, n in d["bancas"].items())
                 + ". Anos: "
                 + " · ".join(f"{a}: {n}" for a, n in d["anos"].items())
                 + ".")
        L.append("- Fatias: " + " · ".join(
            f"`{x['caminho']}` ({x['questoes']})" for x in d["ficheiros"]))
        L.append("")
    (BASE / "CATALOGO.md").write_text("\n".join(L), encoding="utf-8")
    print(f"disciplinas={len(disciplinas)} total={total} "
          f"bancas={len(bancas_global)} anos={sorted(anos_global)}")


if __name__ == "__main__":
    main()
