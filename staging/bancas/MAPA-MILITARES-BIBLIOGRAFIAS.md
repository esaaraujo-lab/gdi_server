# Mapa — militares + bibliografias de vestibulares

**Origem:** ordem do Elton 2026-12-09 18:25 (duas frentes novas).
**Estado:** MAPA (2026-12-09). Nada convertido, nada commitado — a próxima
ronda da varredura usa este mapa para começar a recolher. Só fontes
públicas e gratuitas; nunca contornar bloqueios.

---

## 1. Concursos militares — exames (0 na base hoje)

| Exame | Força | Nível | Cargo | Prova (referência) |
|---|---|---|---|---|
| EsPCEx | Exército | Médio | Cadete | set |
| ESA | Exército | Médio | Sargento (CFGS) | jul |
| IME | Exército | Médio + Superior | Oficial (engenharia) | set–out |
| EsFCEx | Exército | Superior | Oficial quadro complementar / saúde / capelães | jul |
| Escola Naval | Marinha | Médio | Aspirante | ago |
| Colégio Naval | Marinha | Fundamental (9º ano) | Aluno | ago |
| EAM | Marinha | Fundamental/Médio | Aprendiz-marinheiro | — |
| EFOMM | Marinha Mercante | Médio | Oficial da Marinha Mercante | — |
| CFN | Marinha | Médio | Fuzileiro naval | — |
| AFA | FAB | Médio | Oficial (CFOAV/CFOINT/CFOINF) | — |
| EPCAR | FAB | Fundamental completo | Aluno | jul |
| EEAR | FAB | Médio | Sargento especialista | — |
| ITA | FAB | Médio | Oficial (engenharia) | — |
| Colégios Militares | Exército | 6º ano / 1º ano | Aluno | — |
| EAGS | FAB | Médio | Sargento | — |
| SMV | Marinha | Médio | Serviço militar voluntário | — |

**Fontes oficiais das provas (a confirmar na próxima ronda — NÃO adivinhar
URLs):** portais de ingresso de cada força (Exército, Marinha/DEnsM,
FAB). As provas antigas circulam também em acervos gratuitos de
preparatórios (ex.: 965 ficheiros EPCAR/Colégio Naval/EsPCEx/EEAR/EFOMM/
Escola Naval/ITA/IME — com conta grátis; só usar se o PDF for a prova
oficial e a fonte permitir download livre). Regra da base: sem gabarito
confirmado, a questão não entra; sem PDF público e gratuito, não se
converte.

**Estrutura-alvo (proposta p/ a próxima ronda confirmar):**
`bancas-db/questoes/militares/<exame>/<ano>/` — questões reais com
proveniência, catalogadas por matéria e dificuldade (eixos §3B, N1–N3),
como os concursos. Editais em `bancas-db/editais/militares/<exame>-<ano>/`
no formato de `editais/INDICE.md`.

**Ordem de entrada sugerida:** EsPCEx → ESA → EPCAR → EEAR (maior volume
de candidatos) → AFA/ITA/IME (engenharia) → Escola Naval/Colégio Naval →
restantes. A ronda decide pela disponibilidade de provas oficiais.

---

## 2. Bibliografias dos vestibulares — listas 2027 (verificadas)

Só as obras entram como material de apoio por disciplina/assunto (como a
doutrina nos concursos) — nunca substituem a prova real. Conversão com
`pdf2md.py` → capítulos/assuntos → INDICE; PDF apagado após conversão
verificada. Atenção ao direito de autor: só obras em domínio público ou
com PDF público e gratuito da editora/universidade entram como texto
integral; as restantes entram como ficha/resumo por assunto, sem copiar
o livro.

### Fuvest 2027 — 9 obras (só autoras de língua portuguesa)

Fonte: Guia de Provas Fuvest 2027, p. 15 (fuvest.br).
1. Opúsculo Humanitário — Nísia Floresta (1853)
2. Nebulosas — Narcisa Amália (1872)
3. Memórias de Martha — Julia Lopes de Almeida (1899)
4. Caminho de pedras — Rachel de Queiroz (1937)
5. A paixão segundo G. H. — Clarice Lispector (1964)
6. Geografia — Sophia de Mello Breyner Andresen
7. Balada de amor ao vento — Paulina Chiziane
8. Canção para ninar menino grande — Conceição Evaristo
9. A visão das plantas — Djaimilia Pereira de Almeida (2019)

### Unicamp 2027 — 9 obras

Fonte: Comvest, listas 2027/2028/2029 (portal Unicamp).
- Prosas seguidas de odes mínimas — José Paulo Paes
- Olhos d'água — Conceição Evaristo (contos)
- A vida não é útil — Ailton Krenak
- Vida e morte de M.J. Gonzaga de Sá — Lima Barreto
- Morangos mofados — Caio Fernando Abreu (só 6 contos)
- No seu pescoço — Chimamanda Ngozi Adichie (contos, em tradução)
- Canções escolhidas — Paulo César Pinheiro (14 composições)
- Alice no país das maravilhas (tradução indicada pela Comvest)
- + 1 obra a confirmar na lista oficial

### UERJ 2027 — 4 leituras

Fonte: UERJ, escolha por consulta pública (dez 2025).
- 1º Exame de Qualificação: Ainda estou aqui — Marcelo Rubens Paiva
- 2º Exame de Qualificação: O Cortiço — Aluísio Azevedo
- Exame Discursivo (LP e Literaturas): Luanda, Lisboa, Paraíso —
  Djaimilia Pereira de Almeida
- Exame Discursivo (Redação): O bem-amado — Dias Gomes

### Unesp — sem lista obrigatória

Repertório literário, não pacote fechado.

### Outras (a mapear na próxima ronda)

- UFPR 2027: 8 obras de literatura brasileira (ex.: A falência, de Julia
  Lopes de Almeida) — lista completa por confirmar no edital.
- UFRGS 2027: 12 obras (ex.: Quincas Borba; A visão das plantas —
  também Fuvest; O demônio familiar — também UFPR) — 4 trocadas por ano.
- UEL: 7 livros + 1 álbum musical.
- ENEM: sem lista obrigatória (matriz de referência, não bibliografia).

**Estrutura-alvo (proposta p/ a próxima ronda confirmar):**
`bancas-db/provas/vestibulares/bibliografias/<vestibular>/<obra>/` —
ficha por obra (autor, ano, porquê na lista, assuntos cobrados) + MD
dos capítulos quando o texto for público e gratuito.

---

## 3. Busca por matérias e dificuldades (vestibulares + militares)

A catalogação por matéria e dificuldade (eixos §3B, N1–N3) aplica-se
igual aos concursos: cada questão real leva matéria + assunto + nível
N1/N2/N3; as bibliografias rodam por matéria (a obra serve os assuntos
que a prova cobra). A interligação por assunto (.135) junta as frentes
sem as dissolver — militar e vestibular ficam nas suas frentes, como as
questões de concurso ficam nas delas.
