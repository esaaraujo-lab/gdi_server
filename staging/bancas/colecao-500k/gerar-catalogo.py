#!/usr/bin/env python3
"""Gera CATALOGO.md + catalogo.json da colecção 500 mil (só metadados).

Navegação assertiva da Meggy: master -> ramificação -> CATÁLOGO -> fatia.
O catálogo diz o que existe (disciplina x banca x ano, com contagens) sem
ler enunciados; a fatia exacta busca-se depois (MCP kb_questoes_colecao /
rota D1 GET /api/questoes). Idempotente: mesma entrada, mesma saída.
"""
import json
from collections import Counter
from pathlib import Path

BASE = Path(__file__).resolve().parent
QDIR = BASE / "questoes"


def main() -> None:
    disciplinas = []
    bancas_global, anos_global = Counter(), Counter()
    total = 0
    for f in sorted(QDIR.glob("*.jsonl")):
        slug = f.stem
        nome, bancas, anos, banca_ano = slug, Counter(), Counter(), Counter()
        n = 0
        with f.open(encoding="utf-8") as fh:
            for linha in fh:
                linha = linha.strip()
                if not linha:
                    continue
                q = json.loads(linha)
                n += 1
                nome = q.get("disciplina") or nome
                banca = (q.get("banca") or "sem-banca").strip()
                ano = q.get("ano")
                bancas[banca] += 1
                if ano:
                    anos[int(ano)] += 1
                    banca_ano[f"{banca}|{int(ano)}"] += 1
        total += n
        bancas_global.update(bancas)
        anos_global.update(anos)
        disciplinas.append({
            "slug": slug, "disciplina": nome, "total": n,
            "anos": {str(a): anos[a] for a in sorted(anos)},
            "bancas": dict(bancas.most_common()),
            "banca_ano": dict(sorted(banca_ano.items())),
        })
    disciplinas.sort(key=lambda d: d["disciplina"].lower())

    catalogo = {
        "fonte": "colecao-500k (BrasilConcursos 2018, ingerida 2026-12-12; "
                 "filtro de lei ultrapassada — ver INDICE.md)",
        "total_questoes": total,
        "total_disciplinas": len(disciplinas),
        "disciplinas_com_questoes": sum(1 for d in disciplinas if d["total"]),
        "bancas": dict(bancas_global.most_common()),
        "anos": {str(a): anos_global[a] for a in sorted(anos_global)},
        "disciplinas": disciplinas,
    }
    (BASE / "catalogo.json").write_text(
        json.dumps(catalogo, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8")

    L = []
    L.append("# Colecção 500 mil — CATÁLOGO (navegação assertiva)\n")
    L.append("Gerado por `gerar-catalogo.py` a partir dos metadados dos "
             "`questoes/<slug>.jsonl` (sem enunciados). Proveniência e "
             "filtro de lei ultrapassada: `INDICE.md`.\n")
    L.append("**Como navegar (Meggy):** master `meggy-kb-mega` ramo "
             "Questões → este catálogo → resolver disciplina/banca/ano "
             "com as contagens à vista → buscar só a fatia exacta "
             "(MCP `kb_questoes_colecao` ou rota D1 `GET /api/questoes`). "
             "Fatia que não está no catálogo não existe: dizer o que "
             "existe em vez de consultar às cegas. Nunca carregar uma "
             "disciplina inteira para o contexto. A matriz banca×ano "
             "exacta está em `catalogo.json` (`banca_ano`).\n")
    L.append(f"**Total: {total:,} questões reais** em "
             f"{len(disciplinas)} disciplinas "
             f"({catalogo['disciplinas_com_questoes']} com questões), "
             f"{len(bancas_global)} bancas, anos "
             f"{min(anos_global)}–{max(anos_global)}.\n".replace(",", "."))
    L.append("## Anos (global)\n")
    L.append(" · ".join(f"{a}: {anos_global[a]:,}".replace(",", ".")
                         for a in sorted(anos_global)) + "\n")
    L.append("## Bancas (global, por total)\n")
    L.append(" · ".join(f"{b} {n:,}".replace(",", ".")
                         for b, n in bancas_global.most_common()) + "\n")
    L.append("## Disciplinas (índice alfabético)\n")
    L.append("| Disciplina | Slug | Questões | Anos |")
    L.append("|---|---|---:|---|")
    for d in disciplinas:
        anos = (f"{min(d['anos'])}–{max(d['anos'])}" if d["anos"] else "—")
        L.append(f"| [{d['disciplina']}](#{d['slug']}) | `{d['slug']}` "
                 f"| {d['total']:,} | {anos} |".replace(",", "."))
    L.append("")
    for d in disciplinas:
        L.append(f"## {d['slug']}\n")
        L.append(f"**{d['disciplina']}** — {d['total']:,} questões. "
                 f"Ficheiro: `questoes/{d['slug']}.jsonl`.".replace(",", "."))
        if d["total"]:
            L.append("- Anos: " + " · ".join(
                f"{a}: {n:,}".replace(",", ".")
                for a, n in d["anos"].items()))
            L.append("- Bancas: " + " · ".join(
                f"{b} {n:,}".replace(",", ".")
                for b, n in d["bancas"].items()))
        else:
            L.append("- Sem questões (removidas pelo filtro de lei/"
                     "assunto ultrapassado — ver INDICE.md).")
        L.append("")
    (BASE / "CATALOGO.md").write_text("\n".join(L), encoding="utf-8")
    print(f"disciplinas={len(disciplinas)} com_questoes="
          f"{catalogo['disciplinas_com_questoes']} total={total} "
          f"bancas={len(bancas_global)} anos="
          f"{min(anos_global)}-{max(anos_global)}")


if __name__ == "__main__":
    main()
