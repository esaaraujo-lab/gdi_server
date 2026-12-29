# Base de Skills de Bancas — ÍNDICE MASTER

Base de conhecimento da Meggy sobre **o que cai em cada prova**, organizada
por **banca × tipo × exame/concurso**. Fonte única de verdade: estes
ficheiros. O worker semeia os perfis de incidência a partir daqui
(`BANCA_PROFILES_SEED` / tabela `banca_profiles` do D1) — em caso de
divergência, vale este índice e os ficheiros ligados.

## Como a Meggy usa esta base (regra do plano)

1. Lê o **edital** (URL, PDF ou texto): extrai a **data da prova** e o
   **conteúdo programático** (as disciplinas do anexo).
2. Identifica **banca + exame** pelos sinais do edital (ver tabela de
   roteamento) e abre o ficheiro do exame.
3. Gera o plano **só com as disciplinas do edital**; o ficheiro do exame
   entra com os **pesos** (nº de questões) e os **tópicos que mais caem**.
   Disciplina fora do edital NUNCA entra no plano.
4. Sem ficheiro do exame, usa o **perfil geral da banca** (ponto de
   partida, incidência genérica) — e o plano diz isso na nota.


## Slugs por concurso/órgão (2026-12-28)

205 slugs em [concursos/INDICE.md](concursos/INDICE.md): polícias 32 (PF, PRF, polícias civis pc-<uf> incl. pc-sp/pc-df, delegado, polícia-df), tribunais 117 (STF/STJ/TST/TSE/STM, TRF 1-6, TRT 1-24, TRE/TJ/TCE por UF, TCU), casas legislativas 56 (Senado, Câmara, assembleias/CLDF, câmaras das capitais). Cada cartão liga leis relevantes, disciplinas/questões, doutrinas, julgados e edital quando existe; regimento interno por recolher da fonte oficial apontada.

## Roteamento — sinais do edital → ficheiro

| Sinais no edital / nome do concurso | Banca | Exame | Ficheiro |
|---|---|---|---|
| "Exame de Ordem Unificado", "Ordem dos Advogados do Brasil", "OAB" | FGV | OAB 1ª fase | [fgv/oab-primeira-fase.md](fgv/oab-primeira-fase.md) |
| "Exame de Ordem", 2ª fase / prova prático-profissional, área escolhida | FGV | OAB 2ª fase | [fgv/oab-segunda-fase.md](fgv/oab-segunda-fase.md) |
| "Exame Nacional da Magistratura", "ENAM", "ENFAM" | FGV | ENAM | [fgv/enam.md](fgv/enam.md) |
| Outro concurso FGV (fiscal, tribunais, bancário…) | FGV | — (perfil geral) | [fgv/perfil-geral.md](fgv/perfil-geral.md) |
| Concurso Cebraspe (certo/errado) | Cebraspe | — (perfil geral) | [cebraspe/perfil-geral.md](cebraspe/perfil-geral.md) |
| Direito Administrativo em concurso Cebraspe | Cebraspe | incidência por disciplina | [cebraspe/direito-administrativo.md](cebraspe/direito-administrativo.md) |
| Concurso FCC | FCC | — (perfil geral) | [fcc/perfil-geral.md](fcc/perfil-geral.md) |
| Concurso Vunesp | Vunesp | — (perfil geral) | [vunesp/perfil-geral.md](vunesp/perfil-geral.md) |
| Concurso IBFC | IBFC | — (perfil geral) | [ibfc/perfil-geral.md](ibfc/perfil-geral.md) |
| ENEM / vestibular | — | usar as skills de ENEM/vestibulares da plataforma | — |

## Provas reais e skills de questões (ordem do Elton, 2026-12-05)

- As **provas e os gabaritos** de cada exame/concurso são descarregados
  para `provas/<banca>-<exame>/`, convertidos para MD com o conversor
  da casa (`scanner-externo/pdf2md.py`) e **o PDF é APAGADO** depois
  da conversão verificada — o MD é o artefacto de trabalho.
- De cada prova convertida extraem-se as **questões reais com o
  gabarito**, separadas por **disciplina → assunto**, para
  `questoes/<banca>/<exame>/<disciplina>.md` (um ficheiro por
  disciplina, secções por assunto; cada questão com enunciado,
  alternativas, resposta certa e proveniência: exame, edição, nº).
- **Índice do ramo:** [questoes/INDICE.md](questoes/INDICE.md) — roteamento banca → exame → disciplinas, com o nº real de questões por ficheiro (3.665 questões em 40 exames, 5 bancas, verificado 2026-12-10).
- **Regra de geração da Meggy:** ao gerar questões de uma matéria, a
  Meggy usa as duas fontes — as questões **reais de prova** destas
  skills (quando existirem para a disciplina/assunto) e as questões
  que extrai do **material da aula** (transcrição/MD). As reais entram
  no banco marcadas como reais, com a proveniência; nunca se inventa
  gabarito: questão sem gabarito confirmado não entra.

## Editais estruturados (ramo `editais/`)

- Os **editais** entram convertidos e **extraídos** em `editais/<banca>/<concurso>-<ano>/`:
  um **cartão** (`edital.md`, ≤15 linhas) com o tipo do edital, órgão, banca,
  vagas e datas, e **um ficheiro por cargo** com o conteúdo programático
  específico desse cargo — é a fonte dos planos de estudo quando o edital
  existe na base (ver `editais/INDICE.md`).
- A varredura diária alimenta este ramo como alimenta provas e questões.
  Primeiro edital semeado 2026-12-06: 48º Exame de Ordem Unificado (FGV) — ver `editais/INDICE.md`.

## Tipos cobertos

- **exame** — provas de habilitação profissional (OAB, ENAM): grelha de
  questões fixa por edital, igual em todas as edições.
- **concurso** — concursos públicos por área (fiscal, policial, tribunais,
  bancário, saúde, magistério): incidência medida em provas anteriores da
  banca na área; o perfil geral é o ponto de partida.
- **vestibular** — ENEM e vestibulares: skills próprias fora desta base.

## Estado da base

- FGV-OAB 1ª fase: **completo** (grelha das últimas 10 edições + temas).
- FGV-OAB 2ª fase: resumo + apontador para a skill completa.
- FGV-ENAM: **completo** (grelha fixa do edital, 8 disciplinas).
- Cebraspe — Direito Administrativo: **completo** (levantamento contado).
- Perfis gerais (5 bancas): semeados em 2026-11-13; ponto de partida —
  crescem exame a exame, como a biblioteca fitness.

## Arquitectura em árvore e fontes (ordem do Elton 2026-12-05)

Master → sub-master por banca → concurso → disciplinas → assuntos
mais cobrados. Questões de um assunto podem vir de vários concursos
do MESMO nível/dificuldade e de bancas diferentes que já tenham
organizado o mesmo concurso/cargo (proveniência registada por
questão). Fontes de cada assunto: questões cobradas (esta base),
julgados/jurisprudência (staging/jurisprudencia/), doutrina
(staging/doutrinas/) e leis (staging/leis/, com vigência).
Varredura diária automática procura materiais novos e incrementa
a base.

## Vestibulares (ordem do Elton 2026-12-05)

Ramo `vestibulares/<inst>.md` + `provas/vestibulares/<inst>/`:
ENEM (10 edições, incidência por área/disciplina/assunto),
Fuvest/USP, Unicamp, Unesp, UERJ (10 edições cada) e particulares
com bolsas gratuitas (perfil inclui o programa de bolsas com
fonte oficial). Mesma técnica dos concursos: o que é mais
cobrado, contado das provas reais.

Estado (2026-12-05): ENEM 2017–2026 ✓ (gabaritos 180/180 ×10) ·
Fuvest 2018–2027 ✓ (incidência por disciplina: por classificar —
a 1ª fase não imprime blocos) · Unicamp 2017–2026 ✓ (gabarito 2018 em
falta — lacuna no REGISTO) · Unesp 2018–2027 ✓
(1.080 questões; gabarito 2022 Exatas/Humanidades em falta) ·
UERJ 2018–2027 ✓ (600 questões contadas) · Particulares: 12
perfis ✓ (bolsa integral confirmada em 9; Mackenzie com provas
recolhidas; PUC-Rio por recolher via sessão).

## Rede de disciplinas (ordem do Elton 2026-12-05)

As disciplinas ligam concursos pelo slug — família policial
federal (PF/PRF/DEPEN) e nichos entre esferas (Legislação de
Trânsito: PRF ↔ agentes estaduais/municipais e DETRANs). Mapa
vivo: `disciplinas/INDICE.md`. O slug liga; os eixos da
catalogação (banca × cargo × nível × dificuldade) filtram.


---

Ligação master: [índice master](../INDICE-MASTER.md) · [memória master](../memoria/MEMORIA-MEGGY.md) · [entrada para IAs](../LEIA-ME-IA.md) · [questões/interconexões](../questoes/INDICE.md)


## Sub-ramificações

- [`cesgranrio/`](cesgranrio/)
- [`colecao-500k/`](colecao-500k/)
- [`concursos/`](concursos/)
