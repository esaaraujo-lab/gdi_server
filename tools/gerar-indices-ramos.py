#!/usr/bin/env python3
"""Gera INDICE.md nas pastas de staging/ que ainda não têm índice.

Cada índice gerado lista sub-ramificações e arquivos da pasta e
linka de volta ao índice master e à memória master. Não sobrescreve
índice existente. Rode antes de tools/gerar-indice-master.py.
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STAGING = os.path.join(ROOT, "staging")
INDEX_NAMES = ("INDICE", "VIGENCIA", "REGISTO", "CATALOGO", "COBERTURA",
               "MAPA", "README", "LEIA-ME", "INTERCONEXOES", "MEMORIA")
MARCA = "<!-- indice-gerado: tools/gerar-indices-ramos.py -->"


def tem_indice(pasta):
    return any(os.path.splitext(n)[0].upper().startswith(INDEX_NAMES)
               for n in os.listdir(pasta)
               if os.path.isfile(os.path.join(pasta, n)))


def main():
    criados = 0
    for dp, dn, fn in os.walk(STAGING):
        dn[:] = sorted(d for d in dn if not d.startswith("."))
        if tem_indice(dp):
            continue
        rel = os.path.relpath(dp, ROOT)
        profundidade = rel.count(os.sep)  # staging=0
        volta = "../" * profundidade
        linhas = [MARCA, f"# Índice — `{rel}/`", "",
                  f"Ramificação do [índice master]({volta}INDICE-MASTER.md) · "
                  f"[memória master]({volta}memoria/MEMORIA-MEGGY.md) · "
                  f"[entrada para IAs]({volta}LEIA-ME-IA.md)", ""]
        if dn:
            linhas += ["## Sub-ramificações", ""]
            linhas += [f"- [`{d}/`]({d}/)" for d in dn] + [""]
        arquivos = sorted(f for f in fn if not f.startswith("."))
        if arquivos:
            linhas += ["## Arquivos", ""]
            linhas += [f"- [{f}]({f})" for f in arquivos] + [""]
        if not dn and not arquivos:
            linhas += ["Pasta vazia por enquanto — ausência declarada; "
                       "material novo entra por commit + master regenerado "
                       "(Regra de Ouro §15, apontador).", ""]
        with open(os.path.join(dp, "INDICE.md"), "w", encoding="utf-8") as fh:
            fh.write("\n".join(linhas))
        criados += 1
    print(f"índices criados: {criados}")


if __name__ == "__main__":
    main()
