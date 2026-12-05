# ENAM — Registo de recolha (provas e gabaritos)

Exame: ENAM (Exame Nacional da Magistratura) — ENFAM/FGV, 80 questões,
grelha fixa de 8 disciplinas (perfil em `../../fgv/enam.md`).

## Estado por edição

| Edição | Prova | Data | Prova na base | Gabarito na base |
|---|---|---|---|---|
| 1ª (2024/1) | 14/04/2024 (+ reaplicação em Manaus) | — | NÃO | NÃO |
| 2ª (2024/2) | 20/10/2024 | — | NÃO | NÃO |
| 3ª (2025/1) | 18/05/2025 | — | NÃO | NÃO |
| 4ª (2025/2) | 26/10/2025 | — | NÃO | **SIM — definitivo** (`enam-4-gabarito.md`, 4 tipos) |
| 5ª (2026/1) | 07/06/2026 | — | NÃO | NÃO |
| 6ª (2026/2) | 29/11/2026 | — | NÃO | NÃO (definitivo previsto p/ 11/01/2027) |

## Fontes oficiais

- **FGV Conhecimento** — `https://conhecimento.fgv.br/exames/enam` e páginas
  por edição (`/5exame`, `/6exame`, ligadas da página oficial da ENFAM):
  é onde vivem TODAS as provas e gabaritos. **INACESSÍVEL desta VM**
  (proxy devolve 403 no CONNECT e o fetch falha — o mesmo bloqueio já
  registado para o `oab.fgv.br`). Nada foi contornado.
- **ENFAM** — `https://www.enfam.jus.br/enam/`: acessível, mas a biblioteca
  de media oficial só guarda 2 gabaritos do ENAM e NENHUMA prova:
  - gabarito definitivo da 4ª edição:
    `wp-content/uploads/2025/12/gabarito-definitivo_enam-4-edicao.pdf` → convertido.
  - gabarito preliminar da 4ª edição (2025/2):
    `wp-content/uploads/2025/10/enam-20252-gabaritos-para-publicacao_adakk.pdf`
    → substituído pelo definitivo; não convertido.

## Lacuna (exacta)

Sem os cadernos de prova não há questões para separar: a separação por
disciplina em `questoes/fgv/enam/` fica pendente até haver acesso ao
portal da FGV (ou a ENFAM passar a hospedar as provas). Fontes de
terceiros (QConcursos, Estratégia, blogs) NÃO foram usadas — regra da base.
