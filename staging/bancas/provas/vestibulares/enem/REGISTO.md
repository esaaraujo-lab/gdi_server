<!-- CARTAO -->
# REGISTO — ENEM · provas e gabaritos 2017–2026
> **O que é:** registo da recolha das 10 últimas edições do ENEM (aplicação regular, Caderno Azul) para a base da Meggy.
> **Conteúdo:** por edição — fontes oficiais (INEP), tamanhos, tema da redação, verificação e ligações para os ficheiros.
> **Estrutura de cada edição:** Dia 1 = Linguagens (1–45) + Redação + Ciências Humanas (46–90) · Dia 2 = Ciências da Natureza (91–135) + Matemática (136–180) · total 180 questões.
> **Perfil de incidência:** [../../../vestibulares/enem.md](../../../vestibulares/enem.md)
> **Estado:** 10/10 edições convertidas e verificadas; 40/40 PDFs apagados após a conversão.
<!-- /CARTAO -->

## Nota de acesso às fontes (transparência)

- As URLs fonte são as **oficiais do INEP** (páginas «Provas e Gabaritos» de cada ano, gov.br/inep).
- O servidor `download.inep.gov.br` **fecha a ligação** a pedidos directos desta máquina (curl/wget/urllib — resposta vazia após o TLS), por isso os ficheiros foram obtidos do **arquivo da Wayback Machine dos mesmos URLs oficiais** e o conteúdo foi conferido (capa e código do caderno oficial INEP; gabaritos 180/180 em todas as edições).
- Padrão de URL 2020–2026: `https://download.inep.gov.br/enem/provas_e_gabaritos/<ANO>_PV_impresso_D1_CD1.pdf` (prova Dia 1), `..._PV_impresso_D2_CD7.pdf` (prova Dia 2), `..._GB_impresso_D1_CD1.pdf` e `..._GB_impresso_D2_CD7.pdf` (gabaritos). Em 2017–2019 as provas seguem o mesmo nome sob `educacao_basica/enem/provas/<ANO>/` e os gabaritos têm nomes próprios (indicados por edição abaixo).
- Conversão: `pdf2md.py --engine liteparse` (o motor pymupdf devolve 0 caracteres nestes PDFs). O PDF de 2019 Dia 1 tinha um objecto corrompido («object is not a stream»); foi regravado com PyMuPDF (garbage=4) antes de converter — conteúdo íntegro, 32 páginas.

## Por edição

### ENEM 2026 — aplicação 8 e 15 nov 2026 · gabaritos oficiais publicados pelo INEP em 18 nov 2026
- **Redação:** «A valorização do Sistema Único de Saúde (SUS) como direito universal»
- **Anulada:** 1 questão de Matemática (Caderno Azul, Q159) — divulgação do INEP reproduzida na imprensa especializada.
- Fontes: padrão 2020–2026 (acima). PDFs: prova D1 3.400.792 B · D2 2.805.289 B · gab D1 169.274 B · D2 173.056 B — **apagados**.
- MDs: [enem-2026-dia1.md](enem-2026-dia1.md) (123.977 B) · [enem-2026-dia2.md](enem-2026-dia2.md) (74.843 B) · [enem-2026-gabarito.md](enem-2026-gabarito.md) (3.473 B) — gabarito 180/180 ✓

### ENEM 2025
- **Redação:** «Perspectivas acerca do envelhecimento na sociedade brasileira»
- Fontes: padrão 2020–2026. PDFs: D1 3.343.529 B · D2 3.685.677 B · gab D1 132.331 B · D2 293.450 B — **apagados**.
- MDs: [enem-2025-dia1.md](enem-2025-dia1.md) (112.045 B) · [enem-2025-dia2.md](enem-2025-dia2.md) (77.109 B) · [enem-2025-gabarito.md](enem-2025-gabarito.md) (3.484 B) — gabarito 180/180 ✓

### ENEM 2024
- **Redação:** «Desafios para a valorização da herança africana no Brasil»
- **Anulada:** Q129 do Caderno Azul (Ciências da Natureza) — INEP/gov.br.
- Fontes: padrão 2020–2026. PDFs: D1 4.808.950 B · D2 5.456.870 B · gab D1 118.234 B · D2 120.684 B — **apagados**.
- MDs: [enem-2024-dia1.md](enem-2024-dia1.md) (126.286 B) · [enem-2024-dia2.md](enem-2024-dia2.md) (74.326 B) · [enem-2024-gabarito.md](enem-2024-gabarito.md) (3.473 B) — gabarito 180/180 ✓

### ENEM 2023
- **Redação:** «Desafios para o enfrentamento da invisibilidade do trabalho de cuidado realizado pela mulher no Brasil»
- Fontes: padrão 2020–2026. PDFs: D1 6.977.304 B · D2 3.753.721 B · gab D1 592.479 B · D2 592.375 B — **apagados**.
- MDs: [enem-2023-dia1.md](enem-2023-dia1.md) (123.145 B) · [enem-2023-dia2.md](enem-2023-dia2.md) (79.283 B) · [enem-2023-gabarito.md](enem-2023-gabarito.md) (3.471 B) — gabarito 180/180 ✓

### ENEM 2022
- **Redação:** «Desafios para a valorização de comunidades e povos tradicionais no Brasil»
- Fontes: padrão 2020–2026. PDFs: D1 7.714.964 B · D2 6.854.310 B · gab D1 211.180 B · D2 210.705 B — **apagados**.
- MDs: [enem-2022-dia1.md](enem-2022-dia1.md) (123.819 B) · [enem-2022-dia2.md](enem-2022-dia2.md) (82.778 B) · [enem-2022-gabarito.md](enem-2022-gabarito.md) (3.475 B) — gabarito 180/180 ✓

### ENEM 2021
- **Redação:** «Invisibilidade e registro civil: garantia de acesso à cidadania no Brasil» (tema oficial do INEP; os textos motivadores do caderno — certidão de nascimento, «Invisíveis» — confirmam o tema; a frase do enunciado sai degradada na extracção por codificação da fonte do PDF)
- Fontes: padrão 2020–2026. PDFs: D1 2.254.970 B · D2 1.354.632 B · gab D1 224.151 B · D2 224.392 B — **apagados**.
- MDs: [enem-2021-dia1.md](enem-2021-dia1.md) (122.470 B) · [enem-2021-dia2.md](enem-2021-dia2.md) (86.889 B) · [enem-2021-gabarito.md](enem-2021-gabarito.md) (3.465 B) — gabarito 180/180 ✓

### ENEM 2020 (aplicação impressa regular, jan 2021)
- **Redação:** «O estigma associado às doenças mentais na sociedade brasileira»
- Fontes: padrão 2020–2026. PDFs: D1 5.554.330 B · D2 6.518.863 B · gab D1 129.591 B · D2 129.835 B — **apagados**.
- MDs: [enem-2020-dia1.md](enem-2020-dia1.md) (109.623 B) · [enem-2020-dia2.md](enem-2020-dia2.md) (77.920 B) · [enem-2020-gabarito.md](enem-2020-gabarito.md) (3.573 B) — gabarito 180/180 ✓

### ENEM 2019
- **Redação:** «Democratização do acesso ao cinema no Brasil»
- Fontes: provas `educacao_basica/enem/provas/2019/2019_PV_impresso_D1_CD1.pdf` e `..._D2_CD7.pdf`; gabaritos `educacao_basica/enem/gabaritos/2019/gabarito_1_dia_caderno_1_azul_aplicacao_regular.pdf` e `gabarito_2_dia_caderno_7_azul_aplicacao_regular.pdf`.
- PDFs: D1 13.242.368 B · D2 11.071.532 B · gab D1 165.462 B · D2 166.467 B — **apagados** (D1 regravado antes de converter — ver nota de acesso).
- MDs: [enem-2019-dia1.md](enem-2019-dia1.md) (107.778 B) · [enem-2019-dia2.md](enem-2019-dia2.md) (82.536 B) · [enem-2019-gabarito.md](enem-2019-gabarito.md) (3.316 B) — gabarito 180/180 ✓

### ENEM 2018
- **Redação:** «Manipulação do comportamento do usuário pelo controle de dados na internet»
- Fontes: provas `educacao_basica/enem/provas/2018/2018_PV_impresso_D1_CD1.pdf` e `..._D2_CD7.pdf`; gabaritos `educacao_basica/enem/gabaritos/2018/GAB_ENEM_2018_DIA_1_AZUL.pdf` e `GAB_ENEM_2018_DIA_2_AZUL.pdf`.
- PDFs: D1 7.353.737 B · D2 6.003.014 B · gab D1 152.963 B · D2 150.054 B — **apagados**.
- MDs: [enem-2018-dia1.md](enem-2018-dia1.md) (109.878 B) · [enem-2018-dia2.md](enem-2018-dia2.md) (84.427 B) · [enem-2018-gabarito.md](enem-2018-gabarito.md) (3.320 B) — gabarito 180/180 ✓

### ENEM 2017
- **Redação:** «Desafios para a formação educacional de surdos no Brasil»
- Fontes: provas `educacao_basica/enem/provas/2017/2017_PV_impresso_D1_CD1.pdf` e `..._D2_CD7.pdf`; gabaritos `educacao_basica/enem/gabaritos/2017/cad_1_gabarito_azul_5112017.pdf` (Dia 1) e `cad_7_gabarito_azul_12112017.pdf` (Dia 2, Caderno 7 Azul).
- PDFs: D1 5.699.702 B · D2 6.637.338 B · gab D1 197.114 B · D2 197.286 B — **apagados**.
- MDs: [enem-2017-dia1.md](enem-2017-dia1.md) (119.569 B) · [enem-2017-dia2.md](enem-2017-dia2.md) (76.649 B) · [enem-2017-gabarito.md](enem-2017-gabarito.md) (3.321 B) — gabarito 180/180 ✓

## Ligações por área

| Área (questões) | Ficheiros (todas as edições) |
|---|---|
| Linguagens (1–45) + Redação | `enem-<ano>-dia1.md` |
| Ciências Humanas (46–90) | `enem-<ano>-dia1.md` |
| Ciências da Natureza (91–135) | `enem-<ano>-dia2.md` |
| Matemática (136–180) | `enem-<ano>-dia2.md` |
| Gabaritos (1–180) | `enem-<ano>-gabarito.md` |
| Incidência por disciplina/assunto | [../../../vestibulares/enem.md](../../../vestibulares/enem.md) |
