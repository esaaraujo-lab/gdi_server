# Interconexão Meggy — auditoria 2026-12-28 (ordem Elton 21:17)

Prova por script (resolução real de slugs/caminhos), sem deploy.

## Matriz ramo × função (resumo)
| Ramo | Tutora/personas | Questões/Simulado | Plano | Resumo/flash/mapa | Material .174 | Sugestões .173 | Geração |
|---|---|---|---|---|---|---|---|
| Leis vigência 49 | ligado (worker lê staging/leis/VIGENCIA ×4) | solto declarado | solto | ligado (kbLawWarning) | solto | solto | ligado (aviso lei revogada) |
| Leis relevantes 15.230 | **solto no worker** (0 refs a `relevantes`); dados ligados via ganchos-areas.json | solto | solto | solto | solto | solto | solto |
| Questões 105.501+OAB 2.166+vest 5.649 | ligado | ligado (/api/questoes) | ligado | ligado | ligado | ligado | ligado (reais c/ proveniência) |
| Doutrinas 215 livros/13.646 cap | ligado (INDICE-DOUTRINADORES) | solto declarado | solto | ligado | ligado (/doutrinadores) | ligado | ligado |
| Jurisprudência 95+2.366 súmulas/temas | ligado (jurisprudencia/INDICE ×4) | solto declarado | solto | ligado | solto | solto | ligado |
| Editais 8 (7 questoes.md) | ligado (editais ×6 no worker) | ligado | ligado | solto | solto | solto | ligado (fronteira) |
| Fitness 627 | ligado (fitness-biblioteca) | fora de âmbito | solto | ligado | solto | solto | fora de âmbito |
| Disciplinas 139 cartões/227 canónicas | ligado | ligado | ligado | ligado | ligado | ligado | ligado |
| Memória master v3 | ligado (INDICE-MASTER ×3) | ligado | ligado | ligado | ligado | ligado | ligado |

## Contagens provadas
- Disciplinas: 278 nós, 0 cartões quebrados; aliases 102 resolvidos, 37 ambíguos declarados, 98 com colecção, 21 com doutrina.
- Questões curadas: 348 fatias, 0 caminhos quebrados, 3.665 questões; 388 ficheiros fora do catálogo (expansão OAB declarada).
- Leis relevantes: 15.230 mapeadas/24 áreas + 1.699 por classificar; ganchos-areas.json novo: 11.645 leis com disciplina que resolve, 3.585 sem disciplina equivalente (agrário, digital-dados, educação, militar, saúde, trânsito) — ausência declarada.
- Doutrinas: 13.646 capítulos, 8.569 com disciplina, 5.077 sem (6 pastas não resolvidas, maior direito-geral 3.339).
- Jurisprudência: **corrigido** — ganchos regenerados 62→95 julgados, nós 2.428→2.461; 298 sem matéria declarados.
- Fitness 627, leis vigência 49, disciplinas/questões: geradores idempotentes, já actuais (md5 igual).

## Corrigido nesta ronda
1. jurisprudencia-db/ganchos.json regenerado (95 julgados).
2. leis-db/relevantes/ganchos-areas.json criado (área→disciplina/doutrina/matéria jurisprudência, existência provada).

## Pendente (motivo)
- Worker não lê leis relevantes: fatia de deploy preparada como próximo passo (kbGet staging/leis/relevantes/ganchos-areas.json + índice por área nas personas advogada/juiz/tutora), staging primeiro + §14 + md5 — não deployado nesta ronda.
- 1.699 leis por classificar; doutrinas fora dos assets (jsDelivr); FSRS server-side; 37 aliases ambíguos; 298 nós jurisprudência sem matéria; processo do trabalho 0 leis isoladas.
