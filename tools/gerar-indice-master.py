#!/usr/bin/env python3
"""Gera o índice master fatiado v3 da Meggy a partir da árvore de staging/.

Uso: python3 tools/gerar-indice-master.py [--check]

v3 (23/12/2026): a raiz staging/INDICE-MASTER.json é pequena — só ramos
com total, hash e ponteiro para o sub-master de cada ramo
(staging/<ramo>/INDICE-MASTER.json). Sub-master grande (>150 KB) fatia
de novo: filho grande vira ponteiro para o INDICE-MASTER.json da própria
pasta (ex.: leis-brasil/federal/leis-ordinarias/). Quem lê (Meggy
kbGet112, outra IA) carrega a raiz + só os sub-masters do caminho —
nunca a árvore inteira (2,16 MB/45 mil arquivos na v2 estourava o
orçamento de CPU do Worker a cada isolate novo).

Material novo: commite em staging/<ramo>/..., rode este script, commite
raiz + sub-masters gerados junto. Sem deploy (§15).
"""
import hashlib
import json
import os
import sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STAGING = os.path.join(ROOT, "staging")
MASTER_MD = os.path.join(STAGING, "INDICE-MASTER.md")
SELF = {"INDICE-MASTER.json", "INDICE-MASTER.md"}
INDEX_NAMES = ("INDICE", "VIGENCIA", "REGISTO", "CATALOGO", "COBERTURA", "MAPA", "README")
INLINE_MAX = 60_000   # filho até isto vai inline no sub-master do pai
SHARD_MAX = 150_000    # teto de cada sub-master serializado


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
        if nome in SELF:
            continue  # master/sub-master não entra na própria árvore
        rel = f"{rel_dir}/{nome}"
        if os.path.isdir(os.path.join(abs_dir, nome)):
            filhos[nome] = ramo(rel)
        else:
            with open(os.path.join(abs_dir, nome), "rb") as fh:
                h = hashlib.sha256(fh.read()).hexdigest()[:12]
            arquivos.append([nome, h])
    total = len(arquivos) + sum(f["total_arquivos"] for f in filhos.values())
    return {"total_arquivos": total,
            "indices": [a[0] for a in arquivos if tipo(a[0]) == "indice"],
            "arquivos": arquivos, "ramificacoes": filhos}


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n"


def tamanho(obj):
    return len(dump(obj).encode("utf-8"))


# sub-masters gerados nesta rodada: caminho -> texto
SHARDS = {}


def montar_limitado(no, rel_dir):
    """montar() garantindo o teto: se passar, força ponteiros nos filhos."""
    global SHARDS
    antes = dict(SHARDS)
    montado = montar(no, rel_dir)
    if tamanho(montado) <= SHARD_MAX or not no["ramificacoes"]:
        return montado
    SHARDS = antes  # refaz forçando ponteiro em todo filho
    return montar(no, rel_dir, forcar_ponteiros=True)


def montar(no, rel_dir, forcar_ponteiros=False):
    filhos = {}
    for nome, filho in no["ramificacoes"].items():
        rel_filho = f"{rel_dir}/{nome}"
        if forcar_ponteiros or tamanho(filho) > INLINE_MAX:
            sub = montar_limitado(filho, rel_filho)
            texto = dump({"versao": 3, "ramo": rel_filho, **sub})
            caminho = f"{rel_filho}/INDICE-MASTER.json"
            SHARDS[caminho] = texto
            filhos[nome] = {
                "total_arquivos": filho["total_arquivos"],
                "indices": filho["indices"],
                "sub_master": caminho,
                "hash": hashlib.sha256(texto.encode("utf-8")).hexdigest()[:12],
            }
        else:
            filhos[nome] = montar(filho, rel_filho)
    return {"total_arquivos": no["total_arquivos"], "indices": no["indices"],
            "arquivos": no["arquivos"], "ramificacoes": filhos}


def coletar(no, prefixo, acc):
    for a in no["arquivos"]:
        acc.append(f"{prefixo}/{a[0]}")
    for nome, f in no["ramificacoes"].items():
        coletar(f, f"{prefixo}/{nome}", acc)
    return acc


def validar(arvore):
    erros = []
    caminhos = coletar(arvore, "staging", [])
    if len(caminhos) != arvore["total_arquivos"]:
        erros.append(f"total {arvore['total_arquivos']} != coletados {len(caminhos)}")
    if len(set(caminhos)) != len(caminhos):
        erros.append("caminhos duplicados no master")
    for c in caminhos:
        if not os.path.isfile(os.path.join(ROOT, c)):
            erros.append(f"caminho referenciado não existe: {c}")
    for caminho, texto in SHARDS.items():
        if len(texto.encode("utf-8")) > SHARD_MAX + 200:
            erros.append(f"sub-master acima do teto: {caminho} "
                         f"({len(texto.encode('utf-8'))} bytes)")
    return erros


def main():
    arvore = ramo("staging")
    # raiz: só arquivos diretos + ponteiro por ramo
    ramos = {}
    for nome, filho in arvore["ramificacoes"].items():
        rel = f"staging/{nome}"
        sub = montar_limitado(filho, rel)
        texto = dump({"versao": 3, "ramo": rel, **sub})
        caminho = f"{rel}/INDICE-MASTER.json"
        SHARDS[caminho] = texto
        ramos[nome] = {
            "total_arquivos": filho["total_arquivos"],
            "indices": filho["indices"],
            "sub_master": caminho,
            "hash": hashlib.sha256(texto.encode("utf-8")).hexdigest()[:12],
        }
    master = {
        "versao": 3,
        "gerado_em": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "raiz": "staging",
        "total_arquivos": arvore["total_arquivos"],
        "arquivos": arvore["arquivos"],
        "indices": arvore["indices"],
        "ramos": ramos,
        "leitura": "Carregue esta raiz e siga ramos.<ramo>.sub_master; "
                   "sub-master grande aponta de novo (ramificacoes.<nome>."
                   "sub_master). Confira o hash sha256[:12] de cada "
                   "sub-master e de cada arquivo [nome, hash].",
    }
    erros = validar(arvore)
    if erros:
        print("MASTER INVÁLIDO:", *erros, sep="\n  ")
        return 1
    if "--check" in sys.argv:
        print(f"ok: master v3 válido, {master['total_arquivos']} arquivos, "
              f"{len(SHARDS)} sub-masters, raiz {tamanho(master)} bytes")
        return 0
    # escreve sub-masters e remove os que sobraram de rodadas anteriores
    for caminho, texto in SHARDS.items():
        with open(os.path.join(ROOT, caminho), "w", encoding="utf-8") as f:
            f.write(texto)
    for dp, dn, fn in os.walk(STAGING):
        dn[:] = [d for d in dn if not d.startswith(".")]
        if "INDICE-MASTER.json" in fn:
            rel = os.path.relpath(os.path.join(dp, "INDICE-MASTER.json"), ROOT)
            if rel not in SHARDS and rel != "staging/INDICE-MASTER.json":
                os.remove(os.path.join(dp, "INDICE-MASTER.json"))
                print(f"sub-master obsoleto removido: {rel}")
    with open(os.path.join(STAGING, "INDICE-MASTER.json"), "w",
              encoding="utf-8") as f:
        f.write(dump(master))
    linhas = [
        "# Índice Master — base de conhecimento da Meggy",
        "",
        "Um link master leva às ramificações e sub-ramificações. A raiz",
        "`staging/INDICE-MASTER.json` (v3, pequena) aponta para o",
        "sub-master de cada ramo (`staging/<ramo>/INDICE-MASTER.json`);",
        "sub-master grande aponta de novo para o da sub-pasta. Quem lê",
        "carrega a raiz + só os sub-masters do caminho, confere o hash",
        "sha256 curto de cada sub-master/arquivo e busca o arquivo no",
        "GitHub (raw → jsDelivr), com KV/assets/Drive como fallback.",
        "",
        "## Como adicionar material novo (sem deploy)",
        "",
        "1. Commite o arquivo em `staging/<ramo>/...` na `main`.",
        "2. Rode `python3 tools/gerar-indice-master.py` e commite a raiz",
        "   e os sub-masters gerados junto.",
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
        f"Gerado em {master['gerado_em']} · {master['total_arquivos']} arquivos"
        f" · {len(SHARDS)} sub-masters · raiz {tamanho(master)} bytes",
        "",
        "| Ramo | Arquivos | Sub-master | Índices do ramo |",
        "|---|---|---|---|",
    ]
    for nome, r in ramos.items():
        idx = ", ".join(f"`staging/{nome}/{i}`" for i in r["indices"]) or "—"
        linhas.append(f"| `staging/{nome}/` | {r['total_arquivos']} | "
                      f"`{r['sub_master']}` | {idx} |")
    linhas.append("")
    with open(MASTER_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(linhas))
    maior = max(SHARDS.items(), key=lambda kv: len(kv[1].encode("utf-8")))
    print(f"master v3 gerado: {master['total_arquivos']} arquivos, "
          f"raiz {tamanho(master)} bytes, {len(SHARDS)} sub-masters, "
          f"maior {maior[0]} {len(maior[1].encode('utf-8'))} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
