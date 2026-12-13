# PLANO DE EXPANSÃO DA BASE — Meggy (ordem do Elton 2026-12-05)

Plano único e por etapas de TUDO o que foi pedido para a base de
conhecimento. Regra de ouro do plano: **nada entra sem REGISTO,
nada fecha sem verificação, nenhuma lacuna fica sem dono** — a
fila de lacunas (secção 6) é varrida todos os dias até zerar ou
ser decidida pelo Elton.

## 0. Prioridades (reordenado 2026-12-09, actualizado 2026-12-10, ordem do Elton)

Uma coisa de cada vez; a etapa só fecha com o critério de saída.
Ordem: P0 → P1 → P2 → P3; P4 em vigor; P5 corre com o P0.

**P0 — .135: interligar TUDO por assunto (aprovado 2026-12-09).**
Doutrina, julgados, jurisprudência, decisões de colegiado,
questões de provas, editais e leis do Brasil — tudo ligado à Meggy
na master ramificada, interligado entre os tipos de dados e
mesclado por assunto. O worker hoje NÃO lê `staging/doutrinas/`,
`staging/jurisprudencia/` nem `staging/editais/` — é isso que a
.135 liga. Regras: questões ficam e buscam-se nas suas frentes;
só misturar mesmo cargo/nível/dificuldade; conflito doutrina ×
jurisprudência recente apresenta os dois e diz qual prevalece.
Inclui (ordem 2026-12-10 10:47): **todos os índices completos**
(doutrinas, jurisprudência, leis, editais, questões, súmulas/temas,
disciplinas — auditoria e construção em curso, com gerador
retomável e contagens verificadas) e o **índice de doutrinadores**
(construído 2026-12-10: 38 autores, 41 livros, 12 disciplinas;
por commitar e ligar). *Dependências: índices commitados no repo;
decisão do Elton sobre o desenho da ligação (secção 8 do plano do
assistente jurídico). Critério: índices ao vivo no repo + worker
a lê-los por slug, provado no staging-c, §14 antes/depois, ordem
de deploy.*

**P1 — Piloto STJ, Tier A (aprovado 2026-12-09; EM CURSO).**
Assistente jurídico p/ advogados: Informativo do STJ → MD →
catalogação por slug, timer diário próprio ~06:00. Estado
2026-12-10: catálogo 62 julgados (56 STJ + 6 STF, Info 913);
os 64 ficheiros do piloto + 9 da varredura estão a ser commitados
no LOTE 3 (6 blocos, 10:41–). *Critério: 4 semanas sem falha;
≥95% das edições catalogadas em 48 h.* Depois: TST → STF → TCU →
TSE (Tier A), Tier B em D1, Tier C índice.

**P2 — Concursos militares (ordem 2026-12-09; POR COMEÇAR).**
Provas e gabaritos da Força Aérea, Naval, Exército e afins — hoje
ZERO na base. Mapa pronto em `MAPA-MILITARES-BIBLIOGRAFIAS.md`
(16 exames, fontes oficiais por confirmar na ronda) — a próxima
ronda começa a recolher pela ordem sugerida (EsPCEx → ESA → EPCAR
→ EEAR). *Dependência: P0 não bloqueia; recolha pela varredura
diária. Critério: primeiro exame com prova+gabarito convertidos e
catalogados por assunto/dificuldade N1–N3.*

**P3 — Bibliografias dos vestibulares (ordem 2026-12-09; POR
COMEÇAR).** Livros e bibliografias de cada vestibular em PDF → MD
com a técnica das doutrinas; busca por matérias e dificuldades p/
vestibulares e militares. Listas 2027 mapeadas no mesmo ficheiro
(Fuvest 9, Unicamp 9, UERJ 4, Unesp sem lista; UFPR/UFRGS/UEL por
confirmar no edital). *Critério: primeira obra em domínio público
convertida, catalogada e ligada por disciplina/assunto.*

**P4 — Mega skill + masters (APROVADO 2026-12-09; EM VIGOR,
reestruturado 2026-12-10).** Skill master única `meggy-kb-mega`:
7 ramos de conteúdo (questões, livros, julgados, súmulas,
doutrinadores, leis, editais) + 10 masters por tarefa (ordem do
Elton 2026-12-10 10:40). Os índices novos entram na skill à medida
que forem criados. *Critério: em vigor; fecha quando todos os
ramos tiverem índice completo e números actuais na skill.*

**P5 — MCP (LANÇADO COM P0, ordem 2026-12-09; SCAFFOLD PRONTO).**
Servidor MCP com as 8 tools do roteador + 4 do assistente
jurídico, construído em paralelo com a .135; scaffold local
verificado (smoke 13/13, 2026-12-09). *Dependência: o endpoint de
pesquisa por slug no worker é entrega da P0 que o MCP consome.
Critério: tools a lerem o endpoint do worker em vez do espelho
local, sem inventar.*

**P6 — Meggy autónoma + 8 personas (ordem 2026-12-10 10:51;
DRAFT ENTREGUE 2026-12-10 10:54, por rever).** A Meggy aprende e
evolui sozinha: tutora, assistente jurídico, advogado, juiz,
promotor, professor, concurseiro e o examinador da banca (que
escolhe qual questão cai na prova). Skill
`~/workspace/custom-skills/meggy-autonoma/SKILL.md` (172 linhas)
+ `PERSONAS.md` (334 linhas), com cross-referência na
meggy-kb-mega. Ciclo autónomo em 8 passos: Detectar (log em
`LACUNAS.md`) → Buscar (só fontes públicas/gratuitas; 403/captcha/
429 → parar e reportar, nunca contornar) → Verificar (duas fontes
ou uma oficial) → Converter → Catalogar por slug → Registar
("Estado vivo" + fila de commits na mesma ronda) → Fila → Aprender
(resposta registada alimenta calibragem, evocação, FSRS e mapa de
fracos). O agente nunca commita nem deploya (§2). Personas: tutora
(grounding + mantém o assunto, FIX 4b), assistente jurídico
(entendimento vigente, mais recentes primeiro), advogado
(fundamentação da peça, dois lados), juiz (só o vigente
fundamenta), promotor (tese antecipando o contraditório),
professor (do zero, doutrina por capítulo), concurseiro (regista
cada resposta, mapa de fracos, fila FSRS — é ele que faz a Meggy
aprender), examinador da banca (questões prováveis por incidência
+ perfil + edital + jurisprudência recente, marcadas `PROVÁVEL —
previsão, não questão real`). Secção 6 liga o ciclo às propostas
P1–P8 da análise DB/ML: sem fine-tuning, o ganho está no
retrieval + nos dados. *Em falta: `LACUNAS.md` ainda não existe
(cria-se quando o ciclo arrancar); skill
`assistente-juridico-master` (§5 do plano) por redigir — a persona
2 delega a ela quando existir. Dependências: P0 (índices +
ligação por assunto) e P4 (skill master); execução depende de
P1–P8 da P7 (worker .135, registo de respostas, FSRS) e dos
timers existentes. Critério: draft revisto pelo Elton; primeiro
ciclo completo (lacuna detectada → ficheiro na fila de commits,
sem tocar produção) provado em staging.*

**P7 — Tutora com grounding + dados do aluno (análise DB/ML,
2026-12-10; relatório `ANALISE-DB-ML.md`).** Achado central
verificado: a tutora (`/api/ai/stream`) recebe o histórico mas
**não chama a ponte KB** — responde só do modelo (NVIDIA nemotron
550B); é por isso que dá doutrinadores de outros ramos. O FIX 4b
da .135 trata o sintoma; o grounding é a cura. Ordem do
relatório (números dele, não deste plano): **RAG por slug** (P1
do relatório — cartão do assunto + doutrinadores + 1–2 questões
reais no stream, tecto 6 fetches/4 s, falha declarada sem fonte)
**é parte do grounding da P0**; **registar cada resposta do
aluno** (P3 do relatório — uma linha por resposta: questão, banca,
disciplina, certa/errada) anda **em paralelo com o RAG** e é
pré-requisito de tudo o resto; depois **evocação por disciplina**
(P2), **honestidade dos dados** (P8: B4 + dedupe + LIMIT 500);
só com dados de P3: **FSRS no servidor** (P4 — skill `fsrs` como
está escrita: `user_reviews` + `review_log`, 4 notas, retenção
0.9, `ts-fsrs` vendado), **dificuldade calibrada** (P5) e **mapa
de fracos** (P6); **similaridade** (P7 do relatório) só no fim.
Não fazer: treinar/fine-tunar modelo próprio, estado de revisão
em KV, SM-2, inventar contagem de evocação, tocar produção.
*Critério: RAG provado em staging-c (resposta com fonte citada);
registo de respostas a correr; FSRS só depois de haver dados
reais.*

**Em contínuo (não é etapa):** varredura diária 16:58 alimenta
as skills (Estado vivo em cada master afectada); questões nas suas
frentes; frente de concursos só tribunais superiores (excepção:
questão que cite julgado regional/federal).

**Dependências fora deste plano:** deploy do worker no educa —
a integração Git foi configurada pelo Elton (repo privado GDI
study); o teste .134 só provou que o push não chegou em 10 min,
não o porquê — falta ver no dashboard dele (repo/branch ligados,
build do eeee2d6); token de produção morto (401). Desktop 1.9.23
entregue 2026-12-09 (CI #79 verde, DMG enviado).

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
edições; leis (índice + vigência desenhada + 11 leis verificadas
em 2026-12-05/06/07/08/09: 8.666/1993, 10.520/2002 e 5.869/1973 revogadas,
14.133/2021, 13.105/2015, 14.230/2021 e 9.784/1999 em vigor, 8.429/1992 em vigor
parcialmente alterada pela 14.230/2021, 10.406/2002, 2.848/1940 e 8.112/1990 em vigor
parcialmente alteradas); jurisprudência amostra (25 julgados, incl. 5 de
Direito Civil de 2026-12-05, 5 de Direito Penal de 2026-12-06 e 5 de Direito Administrativo de 2026-12-09); vestibulares particulares (12 perfis +
Mackenzie).
A CORRER: questões OAB completas (787; reclassificação da ed. 47
por conteúdo em curso); questões alto nível (Q1); questões
polícias+restantes (Q2); ENAM recolha+separação (Q3); doutrinas
livro a livro ramificadas; vestibulares ENEM e
Fuvest/Unicamp/Unesp/UERJ; súmulas STF/STJ e TST/TSE/TCU+temas.
DESENHADO, POR IMPLEMENTAR: worker .112 (runtime da base).
**ACTUALIZAÇÃO 2026-12-09: .112 EM PRODUÇÃO desde 2026-12-05;
doutrinas LOTE 2 fechado (3.556 ficheiros, 12 disciplinas);
questões reais ~3.900; vestibulares 175 MDs (ENEM 2017–2026,
Fuvest 2018–2027, Unicamp 2017–2025, Unesp 1.080 q, UERJ 600 q);
julgados 25; vigência 11 registos; .133 em staging-c + meuc; .134
em staging-c (à espera de prova de delete e ordem de deploy);
educa ainda .129 — token de produção morto.**

## 2B. Trilhas paralelas — leis, jurisprudência e doutrinas

A base NÃO é só provas. Quatro trilhas correm em paralelo e
alimentam-se umas às outras (o assunto liga as quatro):

**Trilha B — LEIS** (`staging/leis/`): índice master das leis
federais (58 confirmadas) + exemplos. Por fazer: verificação de
vigência lei a lei no Planalto (fila em VIGENCIA.md, começa pelos
pares 8.666↔14.133 ✓, CPC/1973↔CPC/2015 ✓, 8.429↔14.230 ✓
2026-12-07); catálogos
estaduais/municipais; as 3 leis não localizadas. O aviso de lei
revogada entra no material do aluno via worker .112.

**Trilha C — JURISPRUDÊNCIA** (`staging/jurisprudencia/`):
- Julgados: amostra Damásio (20; licitações + Direito Civil — 5
  novos em 2026-12-05 — + Direito Penal — 5 novos em 2026-12-06) no repo; crescer por disciplina via
  scraper Damásio + SCON oficial (skill stj-jurisprudencia) —
  meta: cada disciplina do núcleo (Adm, Const, Civil, Proc
  Civil, Penal, Proc Penal, Tributário, Trabalho) com julgados
  recentes comentados.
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

## 3B. Catalogação multidimensional (ordem do Elton 2026-12-05)

Toda a prova/questão da base é catalogada em CINCO eixos — é o
que permite compor assuntos entre concursos do mesmo nível
(arquitectura em árvore) sem misturar dificuldades:

1. **Banca** (FGV, Cebraspe, FCC, Vunesp, …)
2. **Órgão/concurso** (PF, PC-SP, TRT-15, Assembleia-SP, …)
3. **Cargo** (Delegado, Escrivão, Investigador, Agente, Técnico,
   Analista, Oficial de Justiça, …)
4. **Nível de escolaridade** (fundamental · médio · superior ·
   superior específico, ex.: bacharel em Direito)
5. **Dificuldade das questões** — por exame no INDICE (predominante)
   e por questão na Etapa 6, classificada pelo conteúdo:
   - **N1** — memorização/lei seca literal;
   - **N2** — interpretação e aplicação a caso simples;
   - **N3** — caso concreto complexo, jurisprudência, armadilhas
     típicas da banca.

Vale com força total para as **polícias civis** (todos os cargos
de todos os estados) e, por arrasto, para toda a base: o INDICE
de cada exame regista cargo(s), escolaridade e dificuldade; a
composição por assunto só mistura questões do mesmo eixo 4–5.

## 3C. Rede de disciplinas entre concursos (ordem do Elton 2026-12-05)

As disciplinas ligam concursos entre si pelo slug: a família
policial federal (PF, PRF, DEPEN) partilha o núcleo de
disciplinas, e disciplinas de nicho ligam esferas — ex.:
Legislação de Trânsito da PRF liga a agentes de trânsito
estaduais/municipais e DETRANs. O slug liga; os eixos da §3B
filtram (só mistura mesmo cargo/nível/dificuldade). Mapa vivo
em `disciplinas/INDICE.md`; DEPEN por recolher.

## 4. Etapas (sequência obrigatória; etapa só fecha com critério)

**Etapa 0 — Fundação (FEITA)**: skills master, formato leve,
conversor, pipeline de commits verificado, varredura diária.
**Etapa 1 — Fechar o que está aberto (em curso)**: questões OAB
(787) + reclassificação ed. 47; Q1 alto nível; Q2 polícias;
Q3 ENAM; doutrinas (12 disciplinas); vestibulares (ENEM +
estaduais paulistas/UERJ); súmulas e temas. *Critério de saída:
cada frente com REGISTO fechado, ficheiros commitados e md5
verificado, lacunas na fila da secção 6.*
**Etapa 2 — Runtime (worker .112) (FEITA 2026-12-05)**: a Meggy lê a base ao vivo
(fetch por camadas), plano por carreira, questões reais com
explicações completas, alimentação cruzada (resumo/pílulas/mapa),
mapa por contexto+histórico, estratégia de professores
(Alfacon/Ênfase → Papa), plano alternativo de iniciante, aviso de
lei revogada, PDF do plano na web. *Critério: provas ao vivo nos
3 workers com o edital real da OAB e um concurso de tribunal;
§14 cumprida.* Próximo: .135 (P0).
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

## 6B. Banco massivo de VESTIBULARES e ENEM (ordem do Elton 2026-12-05)

Depois do banco massivo de concursos (Etapas 1–6), constrói-se
o equivalente para vestibulares, com o MESMO pipeline e regras:
- ENEM: 10 edições já convertidas (1.800 questões) → separação
  por área/disciplina/assunto com slug, catalogação por eixos
  (instituição × área × disciplina × assunto × dificuldade).
- Fuvest, Unicamp, Unesp, UERJ, Mackenzie e demais com prova
  pública: idem, a partir das provas recolhidas.
- Perfis por instituição alimentados pela incidência contada
  (já iniciado: ENEM + 12 particulares).
- O motor de inéditas (`questoes-ineditas`) aplica-se igual:
  grupos por slug × resposta-conceito, pegadinhas de cada
  instituição, lei seca substituída por texto-base/fórmulas
  conforme a área.
*Critério de saída: ENEM e as 4 grandes estaduais com questões
separadas por disciplina/assunto e índice por slug.*

## 6C. Camada de aprendizagem da Meggy (ordem do Elton 2026-12-05)

A Meggy "aprende enquanto trabalha" por DADOS e ESTATÍSTICA — não
por treino de um modelo novo (fora do alcance e do orçamento zero;
o modelo de IA continua o Workers AI gratuito). Três circuitos:

1. **Aprende a banca** — cada prova nova que entra recalcula a
   incidência por disciplina/assunto; os perfis e os planos
   pesam o que cai de verdade (já corre na varredura diária).
2. **Aprende o aluno** — cada resposta alimenta mapa de fracos,
   SRS e o modelo de domínio por assunto; o plano repondera e o
   mapa mental enfatiza os nós fracos (desenhado; entra no .112).
3. **Aprende com os resultados (calibração)** — a dificuldade
   N1–N3 de cada questão é recalibrada pela taxa real de acerto
   dos alunos; questões geradas com erro em massa voltam à fila
   de revisão/regeneração; as explicações dos erros mais
   frequentes viram pílulas. Estatística simples sobre o banco
   de respostas — sem treino de rede neural.

*Regra: aprender = acumular conhecimento estruturado e estatísticas
verificáveis na base; nunca "memória" invisível dentro do modelo.*

## 7. Cadência

- Varredura diária ~16:58 -03 (script de agente): 1–2 frentes da
  fila/etapa corrente por dia, com relatório.
- Commits: por lote fechado, na conversa, com verificação md5.
- Revisão do plano: a cada etapa fechada, este ficheiro é
  actualizado (estado, matriz, fila) na mesma volta.
