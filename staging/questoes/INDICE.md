# Questões — ramo de primeira classe do master

Repositório único da Meggy: `esaaraujo-lab/gdi_server@main`, sob
`staging/`, ramificado pelo índice master
(`staging/INDICE-MASTER.json`) e ligado à memória master
(`staging/memoria/MEMORIA-MEGGY.md`). Regras de Ouro §15 (apontador;
texto na fonte única das regras, fora deste repo).

## Onde as questões vivem (sem duplicar)

- **Vivas:** D1 `meggy-questoes` — 105501 questões,
  241 disciplinas. Leitura D1 primeiro.
- **Fatias:** disciplina→banca→ano geradas no deploy para Static
  Assets (4.838 fatias), fallback jsDelivr. Ponteiro, não cópia.
- **Fonte no git:** JSONL da coleção em
  `staging/bancas/colecao-500k/questoes/<slug>.jsonl`
  (241 ficheiros, ~80 MiB, já commitados — este ramo liga, não duplica).
- **Banco curado:** 3665 questões reais com gabarito
  confirmado em `staging/bancas/questoes/<banca>/<exame>/`, índice em
  `staging/bancas/questoes/INDICE.md`.

## Neste ramo

- `MAPA-DISCIPLINA-BANCA-ANO.json` — mapa completo das
  241 disciplinas: total, bancas, anos,
  banca×ano e caminho do JSONL fonte, gerado de
  `staging/bancas/colecao-500k/catalogo.json`.
- `INTERCONEXOES.json` / `INTERCONEXOES.md` — ligações cruzadas por
  disciplina com doutrina, leis/vigência, jurisprudência e
  bancas/editais (19 disciplinas com doutrina ligada via
  `staging/bancas/disciplinas/ALIASES.json`; ausência declarada).
- Gerador: `tools/gerar-ramo-questoes.py` (valida caminhos e somas;
  depois rode `tools/gerar-indice-master.py`).

## Cruzamento com o aluno

A Meggy cruza este ramo com os cursos/disciplinas do aluno: geração e
tutor puxam questões reais da banca/disciplina, prova/simulado filtra
frente→disciplina→assunto→banca→ano, sempre com lei vigente
(`staging/leis/VIGENCIA.md`), julgados
(`staging/jurisprudencia/INDICE.md`) e doutrina da disciplina ao lado.
