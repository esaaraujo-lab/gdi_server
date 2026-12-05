# Registo — Provas Cebraspe (Cespe) descarregadas e convertidas

Base de bancas da Meggy · Pasta: `bancas-db/provas/cebraspe-concursos/`
Ronda: 2026-12-05 · Banca: **CEBRASPE** · Total: **8 provas/cargos** (29 ficheiros MD)

## Método (notas para rondas futuras)

- Fonte primária: CDN oficial `cdn.cebraspe.org.br/concursos/<CODIGO>/arquivos/`. O site do Cebraspe é uma SPA sem listagem de ficheiros; os nomes foram descobertos por indexação em motores de busca e confirmados por sondagem HTTP (200 + PDF real).
- Padrão de nomes confirmado por concurso: provas em `<CODIGO_NUMERICO>_<SIGLA>_<CARGO>.PDF` legível; gabaritos definitivos ora em `GAB_DEFINITIVO_<codigo>.PDF` / `Gab_Definitivo_<codigo>.PDF` (INSS, TSE, BCB, PRF), ora em PDF de **nome-hash** de 1 página (PF 2025, TCU TEFC 2025) gerado a partir da folha `.xlsm` "GabaritosDefinitivos".
- Conversão: `pdf2md.py --engine liteparse` em **todos** os ficheiros. O motor por omissão (pymupdf4llm) perde ~2/3 do texto nas páginas de duas colunas do Cebraspe (ex.: INSS CE 6.259 B vs 19.652 B com liteparse). Com liteparse, o MD ≈ 100% do texto extraível do PDF.
- Nota de tamanhos: as provas Cebraspe são compactas (3 páginas densas ≈ 19–20 KB de texto). Vários MDs de prova ficam ligeiramente abaixo do limiar nominal de 20 KB, mas estão **completos** — verificado por cobertura de itens (primeiro e último item presentes) e equivalência com o texto bruto do PDF. Gabaritos: 2,2–4,1 KB (> 2 KB ✓).
- Regra aplicada: MD verificado → PDF apagado. **Zero PDFs restantes nesta pasta.**

---

## 1. INSS 2022 — Técnico do Seguro Social

- Edital nº 1 – INSS, de 15/9/2022 · Aplicação: 27/11/2022
- Estrutura: **120 itens** certo/errado. Conhecimentos Básicos (itens 1–50): Língua Portuguesa, Ética no Serviço Público, Direito Constitucional, Direito Administrativo, Noções de Informática, Raciocínio Lógico-Matemático. Conhecimentos Específicos (itens 51–120): Seguridade Social / Direito Previdenciário.
- URLs (cdn.cebraspe.org.br/concursos/INSS_22/arquivos/):
  - Prova CB: `760_INSS_CB1_01.PDF` · Prova CE: `760_INSS_001_01.PDF`
  - Gabaritos: `GAB_DEFINITIVO_760_INSS_CB1_01.PDF` · `GAB_DEFINITIVO_760_INSS_001_01.PDF`
- MDs: `inss-tecnico-2022-cb.md` (19.518 B) · `inss-tecnico-2022-ce.md` (19.652 B) · `inss-tecnico-2022-gabarito-cb.md` (3.864 B) · `inss-tecnico-2022-gabarito-ce.md` (3.917 B)
- PDFs apagados: **sim** (4/4)

## 2. TSE Unificado 2024 (CPNUJE) — Técnico Judiciário, Área Administrativa (cargo 19)

- Concurso Público Nacional Unificado da Justiça Eleitoral · Aplicação: 08/12/2024
- Estrutura: **120 itens** certo/errado. CB (itens 1–50, caderno específico do cargo 19), CE (itens 51–120).
- URLs (cdn.cebraspe.org.br/concursos/CPNUJE_24/arquivos/):
  - Prova CB: `988_CPNUJE_CB5_01.PDF` · Prova CE: `988_CPNUJE_019_01.PDF`
  - Gabaritos: `GAB_DEFINITIVO_988_CPNUJE_CB5_01.PDF` · `GAB_DEFINITIVO_988_CPNUJE_019_01.PDF`
- MDs: `tse-tecnico-adm-2024-cb.md` (19.114 B) · `tse-tecnico-adm-2024-ce.md` (21.528 B) · `tse-tecnico-adm-2024-gabarito-cb.md` (3.234 B) · `tse-tecnico-adm-2024-gabarito-ce.md` (3.306 B)
- PDFs apagados: **sim** (4/4)

## 3. Polícia Federal 2025 — Agente, Escrivão e Delegado

- Edital nº 1 – PF – Policial, de 20/05/2025 · Aplicação: 27/07/2025
- Estrutura: Agente/Escrivão/Papiloscopista partilham o Bloco I (itens 1–60, conhecimentos básicos) e o Bloco II (itens 61–96, conhecimentos gerais); Bloco III específico por cargo (itens 97–120). Delegado: caderno único de 120 itens específicos.
- URLs (cdn.cebraspe.org.br/concursos/PF_25/arquivos/):
  - Provas: `106_PF_CB2_01.PDF` (Bloco I) · `106_PF_CG1_01.PDF` (Bloco II) · `106_PF_016_01.PDF` (Agente) · `106_PF_015_01.PDF` (Escrivão) · `106_PF_001_01.PDF` (Delegado)
  - Gabaritos (nome-hash, 1 página cada, pasta `pf_25/arquivos/`): Bloco I `D0F881898A969B6733B878291FC1201E6CFE079281391E04B7EE322628BC888C.pdf` · Bloco II `A78F5BA07173AF0B8A5E611A1D7AAB166B7BD473E5D7AC2220F0F1B7DDB641E9.pdf` · Agente `CDC24D454696C9FE260E6C50FE758707F322649AEE24B6FB664FDDA10E307BCF.pdf` · Escrivão `570C8865F7DDA1651ED10E330A6297A95466A2393EEEC633290FE754912D6143.pdf`
- MDs: `pf-agente-2025-bloco1.md` (20.995 B) · `pf-agente-2025-bloco2.md` (9.710 B) · `pf-agente-2025-ce.md` (5.698 B) · `pf-escrivao-2025-ce.md` (4.627 B) · `pf-delegado-2025.md` (36.373 B) · gabaritos: `pf-agente-2025-gabarito-bloco1.md` (2.311 B) · `pf-agente-2025-gabarito-bloco2.md` (2.240 B) · `pf-agente-2025-gabarito-ce.md` (2.223 B) · `pf-escrivao-2025-gabarito-ce.md` (2.226 B)
- PDFs apagados: **sim** (9/9)
- ⚠️ **Falta:** o gabarito definitivo do **Delegado** (código 106_PF_001) não foi localizado — a folha de gabaritos é nome-hash e o padrão `GAB_DEFINITIVO_106_PF_...` devolve 404. Registado como em falta; a prova do Delegado está completa.

## 4. Banco Central 2024 — Analista (Área 1: Economia e Finanças)

- Edital nº 8 – BCB, de 29/05/2024 · Aplicação: 4/8/2024
- Estrutura: **120 itens** certo/errado. CB (itens 1–50, comum aos dois cargos), CE (itens 51–120) por área. Convertido o cargo 1 (Economia e Finanças); o cargo 2 (TI, `959_BCB_002_01`) existe no CDN mas ficou fora do orçamento desta ronda.
- URLs (cdn.cebraspe.org.br/concursos/BCB_24/arquivos/):
  - Provas: `959_BCB_CB1_01.PDF` · `959_BCB_001_01.PDF`
  - Gabaritos: `GAB_DEFINITIVO_959_BCB_CB1_01.PDF` · `GAB_DEFINITIVO_959_BCB_001_01.PDF`
- MDs: `bcb-analista-2024-cb.md` (18.908 B) · `bcb-analista-economia-2024-ce.md` (19.626 B) · `bcb-analista-2024-gabarito-cb.md` (2.411 B) · `bcb-analista-economia-2024-gabarito-ce.md` (2.526 B)
- PDFs apagados: **sim** (4/4)

## 5. PRF 2021 — Policial Rodoviário Federal

- Edital nº 1, de 18/01/2021 · Aplicação: 9/5/2021 · É a edição mais recente da PRF (sem concurso novo desde então).
- Estrutura: **120 itens** certo/errado + prova discursiva. Bloco I (55 itens): Língua Estrangeira 1–8, Língua Portuguesa 9–21, Redação Oficial 22–26, Raciocínio Lógico-Matemático 27–32, Informática 33–39, Física Aplicada 40–44, Ética e Cidadania 45–50, Geopolítica 51–55. Bloco II (30 itens): Legislação de Trânsito 56–85. Bloco III (35 itens): Direito Administrativo 86–92, Direito Constitucional 93–99, Direito Penal 100–104, Direito Processual Penal 105–109, Legislação Especial 110–115, Direitos Humanos e Cidadania 116–120. 10 itens anulados no gabarito definitivo.
- URLs (cdn.cebraspe.org.br/concursos/PRF_21/arquivos/):
  - Provas: `578_PRF_001_01.PDF` (itens 9–120) · `578_PRF_ING_01.PDF` (caderno de Inglês, itens 1–8; existe versão Espanhol equivalente)
  - Gabaritos: `Gab_Definitivo_578_PRF_001_01.PDF` · `Gab_Definitivo_578_PRF_ING_01.PDF`
- MDs: `prf-policial-2021.md` (30.643 B) · `prf-policial-2021-ingles.md` (5.085 B — caderno curto, só 8 itens) · `prf-policial-2021-gabarito.md` (4.069 B) · `prf-policial-2021-gabarito-ingles.md` (3.827 B)
- PDFs apagados: **sim** (4/4)

## 6. TCU 2025 — Técnico Federal de Controle Externo (TEFC)

- Aplicação: 03/08/2025
- Estrutura: **120 itens** certo/errado. CB (itens 1–50), CE (itens 51–120).
- URLs (cdn.cebraspe.org.br/concursos/tcu_25_tefc/arquivos/):
  - Provas: `108_TCUTEFC_CB1_01.PDF` · `108_TCUTEFC_001_01.PDF`
  - Gabarito (nome-hash): `E53AB5C65454510E881F7667E620F44B6DDD1C083D5175412CF8725A3C9B9C9F.pdf`
- MDs: `tcu-tecnico-2025-cb.md` (16.662 B) · `tcu-tecnico-2025-ce.md` (19.624 B) · `tcu-tecnico-2025-gabarito.md` (2.521 B)
- PDFs apagados: **sim** (3/3)
- Notas: (a) o concurso TCU Auditor (AUFC) 2021/2022 foi organizado pela **FGV**, não pelo Cebraspe; (b) há também o TCU AUFC 2025/2026 do Cebraspe (200 itens), cujos ficheiros são nome-hash e não foram recolhidos nesta ronda — o TEFC 2025 é o representante TCU/Cebraspe desta ronda.

---

## Resumo da ronda

| Concurso | Edição | Cargos cobertos | MDs | PDFs apagados |
|---|---|---|---|---|
| INSS | 2022 | Técnico do Seguro Social | 4 | sim |
| TSE Unificado (CPNUJE) | 2024 | Técnico Judiciário – Adm. | 4 | sim |
| Polícia Federal | 2025 | Agente, Escrivão, Delegado | 9 | sim |
| Banco Central | 2024 | Analista – Economia e Finanças | 4 | sim |
| PRF | 2021 | Policial Rodoviário Federal | 4 | sim |
| TCU (TEFC) | 2025 | Técnico Federal de Controle Externo | 3 | sim |

**Falhas/lacunas:** gabarito do Delegado PF 2025 não localizado (folha nome-hash); BCB Analista TI e TCU AUFC 2025/2026 identificados mas fora do orçamento de ~10 provas desta ronda.
