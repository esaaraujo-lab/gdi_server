#!/usr/bin/env python3
"""Gera staging/INDICE-MASTER.json (+ .md) a partir da árvore real de staging/.

Uso: python3 tools/gerar-indice-master.py [--check]
  sem flag: regenera o master.
  --check : só valida (não escreve); falha alto se caminho referenciado
            não existe ou contagens não batem.

Material novo: commite o arquivo em staging/<ramo>/..., rode este script,
commite o master junto. A Meggy lê o master e navega a árvore — sem deploy.
"""
import hashlib
import json
import os
import sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STAGING = os.path.join(ROOT, "staging")
MASTER_JSON = os.path.join(STAGING, "INDICE-MASTER.json")
MASTER_MD = os.path.join(STAGING, "INDICE-MASTER.md")
SELF = {"INDICE-MASTER.json", "INDICE-MASTER.md"}
INDEX_NAMES = ("INDICE", "VIGENCIA", "REGISTO", "CATALOGO", "COBERTURA", "MAPA", "README")


def tipo(nome):
    base = os.path.splitext(nome)[0].upper()
    return "indice" if any(base.startswith(p) for p in INDEX_NAMES) else "arquivo"


def ramo(rel_dir):
    """Nó da árvore: sub-ramificações (pastas) + arquivos desta pasta."""
    abs_dir = os.path.join(ROOT, rel_dir)
    filhos, arquivos = {}, []
    for nome in sorted(os.listdir(abs_dir)):
        if nome.startswith("."):
            if nome == ".gitkeep" and os.path.isfile(os.path.join(abs_dir, nome)):
                pass
            else:
                continue
        rel = f"{rel_dir}/{nome}"
        if os.path.isdir(os.path.join(abs_dir, nome)):
            filhos[nome] = ramo(rel)
        elif not (rel_dir == "staging" and nome in SELF):
            with open(os.path.join(abs_dir, nome), "rb") as fh:
                h = hashlib.sha256(fh.read()).hexdigest()[:12]
            arquivos.append([nome, h])
    total = len(arquivos) + sum(f["total_arquivos"] for f in filhos.values())
    return {"total_arquivos": total,
            "indices": [a[0] for a in arquivos if tipo(a[0]) == "indice"],
            "arquivos": arquivos, "ramificacoes": filhos}


def coletar(no, acc, prefixo="staging"):
    for a in no["arquivos"]:
        acc.append(f"{prefixo}/{a[0]}")
    for nome, f in no["ramificacoes"].items():
        coletar(f, acc, f"{prefixo}/{nome}")
    return acc


def validar(master):
    erros = []
    caminhos = coletar(master["arvore"], [])
    if len(caminhos) != master["total_arquivos"]:
        erros.append(f"total {master['total_arquivos']} != coletados {len(caminhos)}")
    if len(set(caminhos)) != len(caminhos):
        erros.append("caminhos duplicados no master")
    for c in caminhos:
        if not os.path.isfile(os.path.join(ROOT, c)):
            erros.append(f"caminho referenciado não existe: {c}")
    for nome, r in master["arvore"]["ramificacoes"].items():
        if r["total_arquivos"] != len(coletar(r, [])):
            erros.append(f"ramo {nome}: total não bate com a árvore")
    return erros


def main():
    arvore = ramo("staging")
    master = {
        "versao": 2,
        "gerado_em": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "raiz": "staging",
        "total_arquivos": arvore["total_arquivos"],
        "ramos": {n: r["total_arquivos"] for n, r in arvore["ramificacoes"].items()},
        "arvore": arvore,
    }
    erros = validar(master)
    if erros:
        print("MASTER INVÁLIDO:", *erros, sep="\n  ")
        return 1
    if "--check" in sys.argv:
        print(f"ok: master válido, {master['total_arquivos']} arquivos, "
              f"ramos={master['ramos']}")
        return 0
    with open(MASTER_JSON, "w", encoding="utf-8") as f:
        json.dump(master, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    linhas = [
        "# Índice Master — base de conhecimento da Meggy",
        "",
        "Um link master leva às ramificações e sub-ramificações. A Meggy lê",
        "`staging/INDICE-MASTER.json`, valida o caminho na árvore e busca o",
        "arquivo no GitHub (raw → jsDelivr), com KV/assets/Drive como fallback.",
        "",
        "## Como adicionar material novo (sem deploy)",
        "",
        "1. Commite o arquivo em `staging/<ramo>/...` na `main`.",
        "2. Rode `python3 tools/gerar-indice-master.py` e commite o master gerado.",
        "3. Pronto: em minutos (cache de 10 min) a Meggy enxerga o material.",
        "   Nenhum deploy, nenhum refresh de assets.",
        "",
        "## Regra de fluxo (fonte de verdade)",
        "",
        "O GitHub é a fonte de verdade: publica-se primeiro no GH + master,",
        "e os Static Assets geram-se depois a partir disso. Cada arquivo no",
        "master leva o sha256 curto do conteúdo; a Meggy só prefere o GH",
        "quando o conteúdo bate com o hash — divergindo (GH atrás dos",
        "assets, cache velho), cai para assets/fallback. GH atrás de assets",
        "é exceção detectável pelo hash, não estado normal.",
        "",
        "## Repositório único (concentração)",
        "",
        "Este repo (`esaaraujo-lab/gdi_server@main`) é o repositório",
        "único de memória/cérebro/biblioteca da Meggy: master, memória",
        "master (`staging/memoria/MEMORIA-MEGGY.md`), questões",
        "(`staging/questoes/`, ponteiros D1/assets sem duplicar as",
        "105.501 no git), doutrinas, leis, julgados, bancas/editais,",
        "fitness, skills e regras (apontadores) — tudo ramificado pelo",
        "master e interconectado (`staging/questoes/INTERCONEXOES.md`).",
        "Bases de trabalho, skills e GOLDEN_RULES.md vivem fora e",
        "publicam para cá; `student_gdi` privado é só fallback /modular/.",
        "",
        "## Regra de Ouro §15 (apontador)",
        "",
        "O desenho master é a Regra de Ouro §15. O texto vive na fonte",
        "única das Regras de Ouro (fora deste repo); aqui só o apontador,",
        "sem copiar texto. Memória master da Meggy:",
        "`staging/memoria/MEMORIA-MEGGY.md`, fonte única de meucurso,",
        "staging, produção e educa.eu.org (atualização pela §2).",
        "",
        f"Gerado em {master['gerado_em']} · {master['total_arquivos']} arquivos",
        "",
        "| Ramo | Arquivos | Índices do ramo |",
        "|---|---|---|",
    ]
    for nome, r in arvore["ramificacoes"].items():
        idx = ", ".join(f"`staging/{nome}/{i}`" for i in r["indices"]) or "—"
        linhas.append(f"| `staging/{nome}/` | {r['total_arquivos']} | {idx} |")
    linhas.append("")
    with open(MASTER_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(linhas))
    print(f"master gerado: {master['total_arquivos']} arquivos, ramos={master['ramos']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
