# Lacunas — FCC (exames fora da base de questões)

Exames FCC convertidos em `bancas-db/provas/` que **não** entraram na
separação por disciplina, com a razão exacta de cada um. As lacunas
parciais (questões individuais excluídas de exames que entraram) estão
nos `INDICE.md` de cada exame.

## trt11-tecnico-2024 — TRT-11 Técnico Judiciário (Área Administrativa, R18)

- **Gabarito: extracção do PDF RESULTADO.** O PDF tem camada de texto e o
  pymupdf extraiu a chave completa e inequívoca: "Tipo de Gabarito: 3",
  que corresponde ao caderno da prova (R18, Tipo 003) — 59 respostas com
  "Gabarito sem alteração" + questão 8 marcada "T — Questão atribuída"
  (equivalente a anulada).
- **Exame fora por causa da prova, não do gabarito:** o MD convertido da
  prova (`trt11-tecnico-2024.md`) tem OCR fortemente corrompido —
  marcadores de alternativas trocados ((4) por (A), (8) por (B), (Dj) por
  (D), alternativas duplicadas), numeração destruída em vários pontos
  ("aa." em vez de "33.", "32," em vez de "32.") e cabeçalhos ilegíveis.
  O emparelhamento alternativa↔letra do gabarito não é fiável; incluir as
  questões arriscaria associar o gabarito à alternativa errada.
- Retomar se/quando houver reconversão limpa da prova.

## tcego-analista-contabilidade-2022 — TCE-GO Analista de Controle Externo (Contabilidade, B02)

- A prova convertida é o caderno **Tipo 003** (B02, Tipo 003).
- O MD do gabarito (relação da página da FCC, 210 respostas de vários
  tipos/cargos) só traz blocos completos e legíveis dos **Tipos 4 e 5**;
  os cabeçalhos dos Tipos 1, 2 e 3 aparecem **sem respostas** (a tabela
  colapsou na conversão).
- A chave do Tipo 3 — a única que corresponde ao caderno convertido —
  não é recuperável a partir do MD. Tipo errado = exame fora.

## tjce-analista-psicologia-2026 — TJ-CE Analista Judiciário (Psicologia)

- Gabarito só em PDF, **sem MD utilizável**: PDF digitalizado sem camada
  de texto aproveitável — a conversão falhou nos três motores (motor por
  defeito 0 caracteres; liteparse 21 caracteres; pymupdf 0 caracteres),
  conforme o REGISTO de `provas/fcc-concursos/`.

## trepb-tecnico-2015 — TRE-PB Técnico Judiciário (Área Administrativa)

- Gabarito só em PDF, **sem MD utilizável**: PDF digitalizado (0
  caracteres de texto) — conversão falhou no motor por defeito (0
  caracteres) e no liteparse (12 caracteres), conforme o REGISTO de
  `provas/fcc-concursos/`.
