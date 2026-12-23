# Índice Master — base de conhecimento da Meggy

Um link master leva às ramificações e sub-ramificações. A Meggy lê
`staging/INDICE-MASTER.json`, valida o caminho na árvore e busca o
arquivo no GitHub (raw → jsDelivr), com KV/assets/Drive como fallback.

## Como adicionar material novo (sem deploy)

1. Commite o arquivo em `staging/<ramo>/...` na `main`.
2. Rode `python3 tools/gerar-indice-master.py` e commite o master gerado.
3. Pronto: em minutos (cache de 10 min) a Meggy enxerga o material.
   Nenhum deploy, nenhum refresh de assets.

## Regra de fluxo (fonte de verdade)

O GitHub é a fonte de verdade: publica-se primeiro no GH + master,
e os Static Assets geram-se depois a partir disso. Cada arquivo no
master leva o sha256 curto do conteúdo; a Meggy só prefere o GH
quando o conteúdo bate com o hash — divergindo (GH atrás dos
assets, cache velho), cai para assets/fallback. GH atrás de assets
é exceção detectável pelo hash, não estado normal.

## Repositório único (concentração)

Este repo (`esaaraujo-lab/gdi_server@main`) é o repositório
único de memória/cérebro/biblioteca da Meggy: master, memória
master (`staging/memoria/MEMORIA-MEGGY.md`), questões
(`staging/questoes/`, ponteiros D1/assets sem duplicar as
105.501 no git), doutrinas, leis, julgados, bancas/editais,
fitness, skills e regras (apontadores) — tudo ramificado pelo
master e interconectado (`staging/questoes/INTERCONEXOES.md`).
Bases de trabalho, skills e GOLDEN_RULES.md vivem fora e
publicam para cá; `student_gdi` privado é só fallback /modular/.

## Regra de Ouro §15 (apontador)

O desenho master é a Regra de Ouro §15. O texto vive na fonte
única das Regras de Ouro (fora deste repo); aqui só o apontador,
sem copiar texto. Memória master da Meggy:
`staging/memoria/MEMORIA-MEGGY.md`, fonte única de meucurso,
staging, produção e educa.eu.org (atualização pela §2).

Gerado em 2026-12-23T11:41:18Z · 19288 arquivos

| Ramo | Arquivos | Índices do ramo |
|---|---|---|
| `staging/bancas/` | 1220 | `staging/bancas/INDICE.md`, `staging/bancas/MAPA-MILITARES-BIBLIOGRAFIAS.md` |
| `staging/core/` | 2 | `staging/core/INDICE.md` |
| `staging/doutrinas/` | 3558 | `staging/doutrinas/INDICE-DOUTRINADORES.md`, `staging/doutrinas/INDICE.md`, `staging/doutrinas/REGISTO.md` |
| `staging/fitness-biblioteca/` | 540 | `staging/fitness-biblioteca/COBERTURA.md`, `staging/fitness-biblioteca/INDICE.md`, `staging/fitness-biblioteca/MAPA-146.md` |
| `staging/jurisprudencia/` | 193 | `staging/jurisprudencia/CATALOGO.md`, `staging/jurisprudencia/INDICE.md` |
| `staging/leis/` | 8 | `staging/leis/INDICE.md`, `staging/leis/VIGENCIA.md` |
| `staging/leis-brasil/` | 13572 | `staging/leis-brasil/INDICE.md` |
| `staging/memoria/` | 1 | — |
| `staging/modular/` | 140 | `staging/modular/INDICE.md` |
| `staging/modular-memorial/` | 41 | `staging/modular-memorial/INDICE.md` |
| `staging/planos/` | 1 | `staging/planos/INDICE.md` |
| `staging/questoes/` | 6 | `staging/questoes/INDICE.md`, `staging/questoes/MAPA-CURSO-DISCIPLINA-BANCA.json`, `staging/questoes/MAPA-CURSO-DISCIPLINA-BANCA.md`, `staging/questoes/MAPA-DISCIPLINA-BANCA-ANO.json` |
| `staging/regras/` | 1 | `staging/regras/INDICE.md` |
| `staging/skills/` | 1 | `staging/skills/INDICE.md` |
