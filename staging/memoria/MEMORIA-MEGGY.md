# Memória Master da Meggy

Fonte única de memória da Meggy. Liga todos os ambientes — meucurso
(`meuc.urso.workers.dev`), staging, produção e `educa.eu.org` — sem
memória separada por ambiente. Só Meggy, sem MiMi, sem segredos.

Regras: ver Regras de Ouro §2 (MD de memória commita automático) e §15
(desenho master) na fonte única das regras; aqui só apontadores, sem
copiar texto. Atualização: commit neste arquivo + master regenerado
(`python3 tools/gerar-indice-master.py`), sem deploy. Leitura: pelo
índice master (`staging/INDICE-MASTER.json`), GitHub primeiro com hash
conferido, assets/KV/Drive como fallback.

## Ambientes

- Produção / `educa.eu.org`: worker `educa-candidato`, rota
  `*educa.eu.org/*`. Worker `educa-eu-org`
  (`educa-eu-org.aprovado.workers.dev`) é outro monolito Meggy nesta
  conta, também ligado ao master/cruzamento em 23/12/2026 (sem binding
  `QUESTOES_DB`).
- Staging (fase 3, revisão 29/12/2026): `meggy-staging` +
  `meggy-tts/questoes/planos/generation/ai-staging`. KV próprio, mesmo
  D1 da produção por escolha do Elton.
- meucurso: worker `meuc` em `meuc.urso.workers.dev` (outra conta
  Cloudflare; no código, ambiente `meuc`, D1 `meggy-meuc`). Lê a mesma
  base pelo GitHub; atualização do worker dele é da frente dona da conta.

## Arquitetura e fallback

- Só dois D1 nesta conta: `meggy` e `meggy-questoes`;
  `MEGGY_D1_PEER` é o mesmo `meggy`.
- Fallback em camadas: D1 → KV quente (journal `fbop:`, snapshots
  `fbsnap:`, lessons fatiado por curso) → Drive fallback do fallback.
- Leitura da biblioteca (`kbGet112`): memória → KV `fbsnap:kb:`
  (doutrinas/fitness primeiro; leis/jurisprudência fallback final) →
  cache → índice master validando caminho e sha256 → GitHub raw →
  jsDelivr → Static Assets → KV fallback final. Master ausente ou hash
  divergente cai no comportamento anterior (assets primeiro).
- GitHub é a fonte de verdade do conteúdo: publica-se primeiro no GH +
  master, assets geram-se depois. Material novo = commit + master
  regenerado, sem deploy (Regras de Ouro §15).

## Base de conhecimento

- Repo `esaaraujo-lab/gdi_server@main`, cópia sob `staging/`:
  leis (vigência 37), jurisprudência (95 julgados), doutrinas
  (37 autores, 40 livros, 12 disciplinas, 3.503 capítulos), bancas,
  fitness-biblioteca, modular, modular-memorial, memoria, questoes
  (ramo de 1ª classe: mapa disciplina→banca→ano das 105.501,
  interconexões com doutrina/leis/julgados/bancas; vivas no D1
  meggy-questoes, fatias em assets, JSONL fonte em bancas/colecao-500k
  sem duplicar), skills e regras (apontadores). Repositório único:
  bases de trabalho/skills/GOLDEN_RULES fora publicam para cá;
  student_gdi privado é só fallback /modular/.
- `leis-db/` e `jurisprudencia-db/` são espelhos locais da outra
  frente, não caminhos do repo.
- Cruzamento biblioteca × aluno: geração (resumo/pílulas/flashcards/
  questões) injeta questões reais da banca/disciplina, contexto
  recursivo do caminho × cursos/planos do aluno, cartão da disciplina,
  julgados ligados e aviso de vigência antes de gerar; tutor cruza
  biblioteca com concurso/banca do aluno; prova/simulado puxa questões
  reais por disciplina/frente/assunto/banca/ano (modo "do aluno"
  mapeado, pendente).

## Regras de trabalho

- Conteúdo da Meggy em pt-BR sempre com "você".
- Corrigir sem quebrar: backup antes, staging primeiro, produção só
  com ok do Elton, rollback pronto. Nunca republicar sem baixar o
  código vigente — outra frente também publica.
- Cadastro fechado; contagens `users`/`app_secrets` conferidas nas
  rondas (13/12 em 22–23/12/2026).
- Fase 3 (separação de domínios) continua só staging até a revisão de
  29/12/2026; produção foi liberada em 23/12 só para master/KB e
  cruzamento.

## Pendências

- Teste manual logado: admin, Meus Cursos, geração completa, tutor com
  contexto do aluno, primeira chave KV de leis/jurisprudência.
- Modo simulado "do aluno" (disciplinas/banca do concurso dele).
- Worker `meuc` receber o mesmo patch master/cruzamento na conta dele.
- Migrar credenciais de produção em texto comum para Secrets com
  rotação; apagar cliente OAuth antigo do gdi se houver acesso.
- D1 bateu o limite diário gratuito de leitura em 23/12/2026 —
  contagens por query voltam após a virada UTC; vigiar consumo.


---

Ligação master: [índice master](../INDICE-MASTER.md) · memória master: `staging/memoria/MEMORIA-MEGGY.md` (este arquivo) · [entrada para IAs](../LEIA-ME-IA.md)
