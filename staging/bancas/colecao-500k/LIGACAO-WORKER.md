# Ligação das 105.501 questões ao worker — proposta de desenho

Ordem do Elton 2026-12-13 14:03 ("liga as 105.501 questões à Meggy").
Passo 1 feito nesse dia: MCP local ligado (`kb_questoes_colecao`, smoke
17/17), registo nas skills, verificação R2 e esta proposta. **Nada foi
deployado, commitado ou uploaded** — a escolha da opção é do Elton.

## Estado

- Colecção: **105.501 questões reais** (BrasilConcursos 2018, filtro de
  lei/assunto ultrapassado aplicado), 241 ficheiros JSONL em
  `questoes/<slug>.jsonl`, **84 MB** no total (~19 MB gzip, rácio ~4,5×).
  Mediana por disciplina 90 KB; média 341 KB; 21 disciplinas >1 MB;
  maior: Português 15.608 questões / 11,5 MB. Questão média ~800 bytes.
- Ligada ao MCP local (`mcp-server/`, tool `kb_questoes_colecao`:
  disciplina slug/nome + banca + ano + texto + limite, gabarito e
  proveniência, tipo sempre `real`).
- Worker: **não ligado**. A tutora e o batalhão ainda não vêem a colecção.

## Verificação R2 (2026-12-13, só leitura, via API)

| Conta | GET `/accounts/<id>/r2/buckets` | Resultado |
|---|---|---|
| Sandbox `0cc33b4c…` (staging-c/meuc) | 403 | `code 10042: Please enable R2 through the Cloudflare Dashboard.` |
| Produção `918ca2d0…` (educa) | 403 | idem |

**R2 não está activo em nenhuma das contas.** Activar é acção do Elton no
dashboard da Cloudflare e, mesmo dentro do free tier, a Cloudflare pede
normalmente um método de pagamento registado na conta para subscrever o
R2 — confirmar no dashboard antes de contar com esta opção.

## Opções

### (a) R2 — shards por disciplina em chunks + índice

- **Forma**: bucket `meggy-questoes`; por disciplina, chunks JSONL de
  ≤256 KB (~330 questões) + 1 objecto-índice JSON (contagens e mapa
  banca/ano → chunks). Total ≈ 330 chunks + 241 índices, 84 MB
  (ou ~19 MB se os chunks forem gzip e o worker descomprimir — CPU a
  mais; começar sem gzip).
- **Free tier R2**: 10 GB storage, 1M operações Class A/mês (escritas),
  10M Class B/mês (leituras), egress grátis. Nós: 84 MB (0,8% do tecto),
  upload único ~570 PUTs, leituras 1–2 GET por pedido sem cache —
  ordens de magnitude abaixo dos tectos. **Zero consumo de quota D1/KV.**
- **Worker**: binding `r2_buckets` no wrangler.toml; fluxo por pedido:
  índice da disciplina (Cache API, TTL 1 h) → escolher chunk(s) pelos
  filtros → GET do chunk → parse das linhas → filtrar/amostrar `n`.
  Parse de 256 KB são poucos ms de CPU; no plano Free (10 ms CPU/pedido)
  é viável mas justo — cache do chunk parseado em memória do isolate
  (Map ao nível do módulo) amortiza pedidos seguintes.
- **Upload**: script por API (PUT object), retomável, uma vez por conta
  (sandbox primeiro, provar no staging-c, depois produção).
- **Precisa do Elton**: activar o R2 no dashboard nas duas contas
  (provável pedido de cartão/método de pagamento) + ordem de deploy.

### (b) Tabela D1 dedicada

- **Forma**: base D1 nova `meggy-questoes` (isolada da `meggy` de
  produção), tabela `questoes(id, disciplina, ano, banca, instituicao,
  cargo, enunciado, alternativas_json, gabarito)` + índices
  `(disciplina, banca, ano)`. Storage ~84 MB de dados + índices
  (estimativa 150–250 MB; tecto free 5 GB — cabe).
- **Carga**: 105.501 escritas no mínimo. O tecto free é **100 mil
  escritas/dia por conta, partilhado** — a produção já o estoura em dias
  normais (login, scanner, progresso). Carregar = espalhar por 2–3 dias
  em lotes pequenos, a competir com o serviço vivo; na sandbox idem
  (scanners). É o recurso mais escasso da plataforma a pagar a factura.
- **Leitura**: SELECT indexado com LIMIT lê só as linhas devolvidas —
  barato e a consulta mais flexível das três (texto livre via `LIKE`
  sobre a disciplina é scan parcial; FTS5 é possível mas soma storage e
  escritas na carga).
- **Precisa do Elton**: só ordem (sem dashboard nem cartão), aceitando a
  carga repartida e o consumo contínuo de quota de leitura por pedido.

### (c) Shards estáticos no repo via jsDelivr

- **Forma**: os 241 JSONL commitados no `gdi_server`, worker faz
  fetch ao jsDelivr + cache KV/Cache API. jsDelivr serve ficheiros até
  20 MB (Português 11,5 MB passa) e o fetch não gasta quota D1.
- **Problemas**: (1) repo **público** — 105 mil questões com nomes de
  bancas/instituições expostas, contra a regra §12 (sem nomes de
  bancas/exames no repo público) e com exposição de direitos da
  compilação BrasilConcursos; (2) commit pela sessão do browser do
  Elton em blocos de ≤33 ficheiros = **≥8 blocos** de upload manual;
  (3) parse no worker igual ao R2, sem vantagem; (4) cada correcção à
  colecção = novo commit + purga jsDelivr.
- Variante repo privado (`student_gdi`) evita a exposição mas exige PAT
  de leitura dentro do worker (segredo novo para gerir, §1) e mantém o
  custo de commit.
- **Precisa do Elton**: ordem de commit + a sessão do browser para os
  blocos (ou aceitar a variante privada com PAT no worker).

(Variante KV, registada por completude: 241 chaves ≤25 MB cabem, mas
1.000 puts/dia no free tier torna a carga lenta e não há consulta —
inferior ao R2 em tudo.)

## Recomendação

**Opção (a) R2**, se o Elton activar o R2 (dashboard; confirmar o cartão).
É a única que não toca na quota D1 — o gargalo provado da plataforma —
não expõe a colecção publicamente e tem custo zero dentro do free tier
com folga de ordens de magnitude. Se o cartão for um não, **opção (b)
D1 dedicada** como plano B, com carga repartida por dias e prova no
staging-c antes de produção. A (c) não se recomenda pela exposição
pública (§12) e pelo custo de commit.

## Rota proposta (qualquer opção)

```
GET /api/questoes?disciplina=<slug>&banca=<banca>&ano=<ano>&texto=<termo>&n=<1..20>&seed=<s>
```

- Mesma sessão/autenticação das outras rotas `/api` do aluno.
- Resposta: `{ok, disciplina, total, questoes:[{id, ano, banca,
  instituicao, cargo, enunciado, alternativas, gabarito, tipo:'real',
  proveniencia}]}` — o mesmo formato da tool MCP `kb_questoes_colecao`.
- Amostragem pseudo-aleatória determinística por `seed` (sem seed,
  aleatória) para não devolver sempre as primeiras N; `total` é o total
  que casa os filtros, não só as devolvidas.
- Disciplina desconhecida → 404 com candidatos próximos, nunca inventa.

## Como a tutora e o batalhão usam (sem inventar)

- **Batalhão** (parte `questions`): antes de gerar, tenta a colecção
  pela disciplina do curso (mapa curso→slug); havendo questões reais
  suficientes, usa-as como estão, com banca/ano/cargo visíveis e
  gabarito oficial. Só gera inéditas quando a colecção não cobre o
  assunto — e as inéditas fundem 2+ reais da colecção como base
  (regra `questoes-ineditas`), marcadas INÉDITA com os ids de origem.
- **Tutora**: ao treinar um assunto, busca reais da disciplina/banca do
  aluno e cita a proveniência ("VUNESP, Câmara de Sumaré, 2017");
  explicação do gabarito pode ser gerada, a questão e o gabarito nunca.
- **Simulado/bateria por banca**: filtros banca+disciplina+ano dão
  baterias reais sem custo de geração nem de quota D1 (opção R2).
- Lei ultrapassada: o filtro da ingestão já removeu o grosso; a tutora
  mantém o aviso de vigência quando a questão cita lei alterada.

## Prova antes de produção (quando houver ordem)

1. Sandbox: upload/carga + deploy no **staging-c** (§2, candidato
   primeiro), prova da rota com as 3 consultas do smoke MCP
   (DA+VUNESP total 175; Português limite 5; Arqueologia total 80).
2. §14: login provado antes/depois do deploy que tocar no worker.
3. Só depois, com ordem do Elton: meuc e educa-candidato.
