# PLANO DE EXPANSÃO DA BASE — Meggy (ordem do Elton 2026-12-05)

Plano único e por etapas de TUDO o que foi pedido para a base de
conhecimento. Regra de ouro do plano: **nada entra sem REGISTO,
nada fecha sem verificação, nenhuma lacuna fica sem dono** — a
fila de lacunas (secção 6) é varrida todos os dias até zerar ou
ser decidida pelo Elton.

## 1. Princípios (já em vigor, não se renegociam)

- Fontes oficiais públicas; ritmo moderado; sem contornar
  bloqueios/logins. URL e gabarito nunca inventados.
- PDF convertido → verificado → **apagado**. Questão sem gabarito
  oficial confirmado **não entra**.
- Formato leve (FORMATO.md): ficheiros ≤ ~40 KB, cartão de
  abertura, interligação pelo índice.
- Commits no GitHub pela sessão do browser do Elton, **verificados
  por md5** pelo orquestrador antes de reportar.
- Deploy de workers só com ordem expressa (§2); candidato primeiro
  (§14: login do admin provado antes/depois).

## 2. Estado actual (2026-12-05 02:35)

FEITO E NO REPO: perfis das 6 bancas (FGV, Cebraspe, FCC, Vunesp,
IBFC, Cesgranrio) + 29 perfis de concursos contados (2.810
questões); provas convertidas de ~35 concursos/exames; OAB 10
edições; leis (índice + vigência desenhada); jurisprudência
amostra (10 julgados); vestibulares particulares (12 perfis +
Mackenzie).
A CORRER: questões OAB completas (787; reclassificação da ed. 47
por conteúdo em curso); questões alto nível (Q1); questões
polícias+restantes (Q2); ENAM recolha+separação (Q3); doutrinas
livro a livro ramificadas; vestibulares ENEM e
Fuvest/Unicamp/Unesp/UERJ; súmulas STF/STJ e TST/TSE/TCU+temas.
DESENHADO, POR IMPLEMENTAR: worker .112 (runtime da base).

## 2B. Trilhas paralelas — leis, jurisprudência e doutrinas

A base NÃO é só provas. Quatro trilhas correm em paralelo e
alimentam-se umas às outras (o assunto liga as quatro):

**Trilha B — LEIS** (`staging/leis/`): índice master das leis
federais (58 confirmadas) + exemplos. Por fazer: verificação de
vigência lei a lei no Planalto (fila em VIGENCIA.md, começa pelos
pares 8.666↔14.133, CPC/1973↔CPC/2015, 8.429↔14.230); catálogos
estaduais/municipais; as 3 leis não localizadas. O aviso de lei
revogada entra no material do aluno via worker .112.

**Trilha C — JURISPRUDÊNCIA** (`staging/jurisprudencia/`):
- Julgados: amostra Damásio (10, licitações) no repo; crescer por
  disciplina via scraper Damásio + SCON oficial (skill
  stj-jurisprudencia) — meta: cada disciplina do núcleo (Adm,
  Const, Civil, Proc Civil, Penal, Proc Penal, Tributário,
  Trabalho) com julgados recentes comentados.
- Súmulas (estado 2026-12-05): **STJ COMPLETO — 676 verbetes**
  por disciplina, 29 canceladas marcadas; **STF vinculantes
  completas** (62 textos; nº 30 pendente de publicação na fonte;
  nº 9 cancelada); **TCU completo (296)**; TSE parcial; TST em
  lacuna; **STF comuns (736) em lacuna** (portal oficial não
  responde às ferramentas — rota: browser com sessão).
- Temas: repercussão geral STF e repetitivos STJ com tese —
  recolha em curso; meta: todos os temas com tese das
  disciplinas do núcleo.
- Acórdãos e inovações: a varredura diária regista julgados
  novos relevantes (informativos STF/STJ) por disciplina.

**Trilha D — DOUTRINAS** (`staging/doutrinas/`): pipeline livro
a livro (converter → apagar PDF → ramificar por capítulos →
commitar → próximo). Fonte: pasta do Drive (12 disciplinas).
Estado: conversão em curso na estrutura ramificada nova.
Meta: esgotar a pasta; livros sem texto → fila de OCR.

**Ligação entre trilhas**: o INDICE de cada assunto aponta para
provas/questões (Trilha A), leis vigentes (B), julgados/súmulas/
temas (C) e capítulos de doutrina (D) — é essa teia que a .112
serve à Meggy.

## 3. Cobertura alvo — TODAS as bancas, TODOS os tribunais

**Bancas** (perfil + provas das maiores e mais recentes):
FGV · Cebraspe · FCC · Vunesp · Cesgranrio · IBFC · Quadrix ·
Instituto AOCP · FUNDATEC · IADES · Consulplan · Objetiva ·
FGV/OAB · ENFAM/ENAM · bancas próprias de tribunais (comissões
próprias de TJs/TRTs) quando houver.

**Tribunais e órgãos** (provas por órgão × cargo, 10 edições ou
as existentes):
- Superiores: STF, STJ, TST, TSE, STM.
- TRFs 1–6 · TRTs 1–24 (todos) · TREs (via TSE unificado +
  residuais) · TJs dos 27 estados/DF · TCEs/TCMs estaduais e
  municipais · MPs (MPU + MPs estaduais) · Defensorias (DPU +
  estaduais) · Procuradorias (AGU, PGEs, PGMs de capitais).
- Federais: PF, PRF, DEPEN, Receita, BCB, INSS, Caixa, BB,
  Correios, universidades federais (assistentes/professores),
  agências reguladoras.
- **Assembleias Legislativas** dos 27 estados/DF.
- **Câmaras Municipais** das 27 capitais + cidades grandes
  (>500 mil hab.: Guarulhos, Campinas, São Gonçalo, Duque de
  Caxias, São Bernardo, Osasco, Santo André, Mauá região, Recife
  já é capital… — lista fechada na Etapa 4) e prefeituras das
  capitais (cargos de nível médio/superior mais procurados).
- Vestibulares: ENEM + Fuvest, Unicamp, Unesp, UERJ, UEMG/UERGS
  e demais estaduais com prova pública + particulares com
  bolsas (frente aberta, 12 perfis feitos).

**Conteúdo por órgão**: perfil (grelha por cargo) → provas
convertidas → questões separadas por disciplina/assunto →
incidência contada → ligação a súmulas/julgados/doutrina do tema.

## 4. Etapas (sequência obrigatória; etapa só fecha com critério)

**Etapa 0 — Fundação (FEITA)**: skills master, formato leve,
conversor, pipeline de commits verificado, varredura diária.
**Etapa 1 — Fechar o que está aberto (em curso)**: questões OAB
(787) + reclassificação ed. 47; Q1 alto nível; Q2 polícias;
Q3 ENAM; doutrinas (12 disciplinas); vestibulares (ENEM +
estaduais paulistas/UERJ); súmulas e temas. *Critério de saída:
cada frente com REGISTO fechado, ficheiros commitados e md5
verificado, lacunas na fila da secção 6.*
**Etapa 2 — Runtime (worker .112)**: a Meggy lê a base ao vivo
(fetch por camadas), plano por carreira, questões reais com
explicações completas, alimentação cruzada (resumo/pílulas/mapa),
mapa por contexto+histórico, estratégia de professores
(Alfacon/Ênfase → Papa), plano alternativo de iniciante, aviso de
lei revogada, PDF do plano na web. *Critério: provas ao vivo nos
3 workers com o edital real da OAB e um concurso de tribunal;
§14 cumprida.*
**Etapa 3 — Tribunais completo**: varredura órgão a órgão da
secção 3 (superiores → TRFs → TRTs → TJs → TCEs → MPs →
Defensorias), 1–2 órgãos por ronda da varredura diária, cada um
com perfil+provas+questões. *Critério: matriz da secção 3 sem
células vazias por órgão (ou lacuna decidida).*
**Etapa 4 — Legislativo e municípios**: Assembleias (27) e
Câmaras de capitais + grandes cidades; prefeituras de capitais.
Mesmo pipeline da Etapa 3.
**Etapa 5 — Bancas restantes**: AOCP, FUNDATEC, IADES, Quadrix,
Consulplan, Objetiva e comissões próprias — perfil + maiores
concursos de cada uma.
**Etapa 6 — Profundidade contínua**: classificação por ASSUNTO de
todas as questões (não só disciplina), explicações completas
geradas e revistas para as questões reais mais cobradas,
vigência das leis verificada no Planalto (fila VIGENCIA.md),
jurisprudência a crescer por disciplina (Damásio + SCON),
doutrinas a converter até esgotar a pasta do Drive. *Sem fim:
é o regime permanente da varredura diária.*

## 5. Mecanismo anti-falha

1. **REGISTO por frente** — toda a recolha nasce com REGISTO.md
   (fontes, estado por item, lacunas). Sem REGISTO, não há commit.
2. **Fila única de lacunas** (secção 6) — cada lacuna tem frente,
   razão e próxima acção; a varredura diária ataca 1–2 por dia.
3. **Verificação em duas camadas** — o agente reporta; o
   orquestrador confere contagens e md5 no repo antes de dizer
   "feito" ao Elton.
4. **Commits pequenos e nomeados** por frente/lote — erro isola-se
   num lote, nunca na base inteira.
5. **Nada se apaga da base** sem ordem (súmulas anuladas e leis
   revogadas marcam-se, não se apagam).
6. **Relatório por etapa** ao Elton com números (ficheiros,
   questões, lacunas) — sem relatório, a etapa não está fechada.

## 6. Fila de lacunas (viva — actualizada a cada ronda)

- OAB: 13 questões sem texto (ed. 39 Q44–47; ed. 40 Q9–13;
  ed. 44 Q45–48) — recuperar de outra fonte oficial/mirror.
- TCU AUFC Cebraspe: caderno CB (itens 1–100) + gabarito
  definitivo — só existe cópia fotografada (não utilizável);
  fonte HTML integral identificada no REGISTO.
- Câmara 2023 Edital 3 (Técnica Legislativa) — PDF não localizado
  (varredura de IDs feita); tentar arquivo da Câmara.
- FCC: gabaritos TRT-15/TRT-11 (extrair por colunas dos PDFs
  guardados); TJ-CE 2026 e TRE-PB 2015 (gabaritos digitalizados —
  OCR ou fonte alternativa).
- Vunesp: 4 gabaritos com MD completo <2 KB — decisão do Elton
  sobre a regra formal (manter PDF ou aceitar o MD).
- PUC-Rio: repositório oficial 1998–2027 confirmado; recolha
  bloqueada neste ambiente — tentar pela sessão do browser.
- Leis: 3 não localizadas no repositório (4.717/1965, 1.079/1950,
  7.716/1989); fila de verificação de vigência no Planalto.
- Mackenzie: % da Bolsa Mérito por documento oficial;
  classificação de assuntos das questões 2027/1.
- Questões OAB ed. 39/40/44: itens em falta acima.
- ENAM: provas das 6 edições no portal FGV Conhecimento,
  inacessível desta VM (403, como o oab.fgv.br) — recolha pela
  sessão do browser; entrou só o gabarito definitivo da 4ª ed.
  (via ENFAM). 6ª ed.: gabarito definitivo previsto 11/01/2027.
- STF súmulas comuns (736): portal oficial não responde às
  ferramentas automáticas — rota: browser com sessão ou PDF
  oficial consolidado.
- TST súmulas/OJs e TSE (completar): registados no INDICE das
  súmulas com a razão de cada lacuna.

## 7. Cadência

- Varredura diária ~16:58 -03 (script de agente): 1–2 frentes da
  fila/etapa corrente por dia, com relatório.
- Commits: por lote fechado, na conversa, com verificação md5.
- Revisão do plano: a cada etapa fechada, este ficheiro é
  actualizado (estado, matriz, fila) na mesma volta.
