# Worker v2.15.112 — SPEC (ordens do Elton 2026-12-05)

Objectivo: ligar a base de conhecimento (repo `staging/bancas|leis|jurisprudencia|doutrinas`)
ao runtime da Meggy. Hoje o worker só usa os perfis semeados no D1 + a trava do
edital (.111). A .112 faz a Meggy LER os masters do repo em camadas, como a
biblioteca fitness: índice → cartão → 1–3 ficheiros → fatias. Nunca o MD inteiro
de milhares de linhas.

## Arquitectura da ponte (KB)

- Fonte: repo público `esaaraujo-lab/gdi_server`, ramos `staging/bancas/`,
  `staging/leis/`, `staging/jurisprudencia/`, `staging/doutrinas/`.
- `kbGet112(path)` — fetch a `raw.githubusercontent.com/esaaraujo-lab/gdi_server/main/<path>`
  com cache (Cache API + mapa em isolate, TTL 600 s). Devolve texto ou null.
- `kbCard112(text)` — devolve só o CARTÃO inicial (até à primeira linha `---`
  após as primeiras ~40 linhas, ou as primeiras 40 linhas).
- Tecto de subrequests (50/invocação): no máximo **6 fetches KB por invocação**;
  cache aquece entre invocações. Falha da KB = degrada para o comportamento .111
  (nunca quebra geração).
- Resolução por contexto: banca+exame → `bancas/<banca>/perfil-geral.md` ou
  `bancas/fgv/oab-primeira-fase.md` etc.; disciplina → `bancas/questoes/<banca>/<exame>/<disciplina>.md`
  (amostra de questões reais, máx. ~6 questões / 6 KB); assunto → slug nas 4 trilhas.

## Âmbito (por ordem de implementação)

1. **Ponte KB** (acima) + uso no `handlePlanGenerate` e na geração de questões/
   resumo/mapa: o prompt recebe (a) cartão do perfil da banca/exame, (b) amostra
   de questões reais da disciplina quando existir, (c) incidência contada.
2. **Extractor de PDF — alcance**: na leitura de editais para planos, o extractor
   corta ~130 mil caracteres e perde disciplinas do anexo final (provado:
   Processo Penal da OAB). Aumentar o alcance efectivo (extrair por janelas /
   elevar o tecto para 400 mil caracteres no caminho dos planos) SEM estourar
   CPU: extrair em blocos e parar quando o texto passar 400 mil.
3. **Plano por CARREIRA**: o edital pode trazer várias carreiras. Detectar as
   carreiras no texto (secções/anexos por cargo), extrair as disciplinas
   RESTRINGIDAS à secção da carreira escolhida, e gravar um plano por
   (concurso, carreira) — campo `career` no pedido e no plano guardado.
   Sem carreira detectada/escolhida → comportamento .111.
4. **Estratégia de professores no plano**: texto do plano inclui, por disciplina,
   a recomendação — base Alfacon/Ênfase para quem não tem base; Papa Concursos
   (isoladas 2026) para quem já tem edital/estuda por disciplina; reta final
   Papa (bate-papo) na recta final ou para quem já fechou o curso regular;
   **plano alternativo de iniciante**: ver primeiro a aula básica do assunto
   (Alfacon/Ênfase) e depois a MESMA aula no Papa Concursos.
5. **Questões reais na geração + explicações completas**: quando a Meggy gera
   questões de uma disciplina com ficheiro de reais, o prompt inclui 3–6 reais
   (enunciado+gabarito) como modelo de estilo/nível; TODA a questão gerada sai
   com gabarito + porque a certa está certa + porque cada errada está errada.
6. **Protocolo de geração nos prompts** (resumo/questões/mapa): conteúdo =
   transcrição/material da aula; âmbito/estilo = edital + incidência + padrão
   da banca (via KB); consultar tantos ficheiros da base quantos precisos;
   nunca extrapolar para fora do que cai na prova.
7. **Mapa mental por contexto**: o pedido de geração passa a incluir curso/
   concurso/banca/disciplina/assunto derivados do CAMINHO da pasta da aula +
   histórico do aluno (vistos, erros no banco, mapa de fracos) — ênfase nos
   nós fracos; transcrição/material da aula = âncora (regra .110 mantém-se).
8. **Aviso de LEI REVOGADA**: se o material/transcrição citar lei com estado
   `revogada` em `leis/VIGENCIA.md` (via KB), o resumo/mapa devolvem
   `lawWarning` e a frente mostra o aviso GRANDE. Sem KB → sem aviso (não inventa).
9. **Chaves de perfil por concurso** no seed: gerar a partir de
   `bancas-db/*/perfis-concursos.md` + Cesgranrio + vestibulares — entradas
   `BANCA_PROFILES_SEED` novas (ex.: FCC-TRT-TECNICO, FCC-TRT-ANALISTA,
   CESGRANRIO-BB, CESGRANRIO-CAIXA, CEBRASPE-PF-AGENTE, CEBRASPE-PRF,
   VUNESP-TJSP-ESCREVENTE) com disciplinas e pesos CONTADOS. Script gerador
   `v2/gen-seeds-112.py` lê os MDs locais e emite o bloco JS.
10. **PDF do plano na WEB** (frente, versão seguinte à .110): botão no plano
    guardado abre janela de impressão (como o mapa mental) com disciplinas
    por peso + dia a dia. Fica registado; entra se a frente .111-front existir
    — senão fica para a frente .112-front separada.
11. **Inéditas em runtime** (skill `questoes-ineditas`): na geração por slug,
    agrupar reais por resposta-conceito e gerar inédita por fusão quando
    pedido `mode: 'inedita'`; proveniência registada; nunca apresentada
    como real. (Fase 2 dentro da .112 se os pontos 1–9 passarem nos testes.)
12. **Camada de aprendizagem §6C** (fase 2): dificuldade N1–N3 das geradas
    recalibrada pela taxa de acerto real; geradas com erro massivo voltam a
    fila de revisão. (Registo + hook mínimo na .112; calibração completa
    fica para a .113 se não couber.)

## Regras intocáveis

- §14: login do admin INTOCADO — nenhuma alteração no caminho de login.
- Comportamento .111 preservado quando a KB falha ou não há dados.
- Testes Node (CJS) por ponto, como nas versões anteriores; patch idempotente
  com âncoras contadas; as duas cópias do worker `cmp`-idênticas (excepto as
  ~20 linhas pré-existentes das raízes Drive) + `node --check`.
- Deploy: staging-c primeiro, prova ao vivo com o edital real da OAB
  (19–20 disciplinas, FGV-OAB, zero estranhas + Processo Penal incluída),
  depois meuc; produção SÓ com ordem expressa do Elton.
- Cópia limpa §12 para o repo (`repo-limpo/worker.js`) + commit verificado
  por md5, como na .111.

## Critério de saída

Provas ao vivo na staging-c: (a) plano OAB pelo link = 20/20 disciplinas
(Processo Penal incluída); (b) plano com carreira de um edital multi-carreira
só traz as disciplinas dessa carreira; (c) questão gerada de disciplina com
reais traz explicações completas e estilo da banca; (d) resumo de aula cuja
transcrição cita a Lei 8.666/1993 devolve `lawWarning`.
