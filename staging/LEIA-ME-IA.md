# Leia-me, IA — base de conhecimento da Meggy

Você é uma IA lendo este repositório. Comece aqui; não varra a
árvore às cegas nem invente fonte.

## Entrada única

- **Master:** `staging/INDICE-MASTER.json` — raiz pequena (v3 fatiado):
  só ramos com total, hash e ponteiro `sub_master` para
  `staging/<ramo>/INDICE-MASTER.json`; sub-master grande aponta de
  novo (`ramificacoes.<nome>.sub_master`) para o da sub-pasta.
  Carregue a raiz + só os sub-masters do caminho, nunca a árvore
  inteira; confira o sha256 curto de cada sub-master e arquivo.
  Versão legível: `staging/INDICE-MASTER.md`.
- **Memória:** `staging/memoria/MEMORIA-MEGGY.md` — fonte única de
  memória da Meggy (meucurso, staging, produção, educa.eu.org).
- **Regras:** `staging/regras/INDICE.md` — só apontadores por número
  (§2, §4, §12, §14, §15); o texto das Regras de Ouro vive fora
  deste repo, nunca copie nem presuma o texto.
- **Skills:** `staging/skills/INDICE.md` — apontadores por ramo.

## Como navegar

1. Leia o master, ache o ramo (`staging/<ramo>/`), abra o
   `INDICE.md` do ramo e desça pelas sub-ramificações; cada pasta
   tem índice com volta ao master/memória.
2. Ramos: `leis` (vigência), `jurisprudencia` (julgados, súmulas,
   temas), `doutrinas` (autores/livros/capítulos), `questoes`
   (mapa disciplina→banca→ano, interconexões, mapa
   curso→disciplina→banca), `bancas` (perfis, provas, editais,
   coleção), `planos` (apontador pendente), `fitness-biblioteca`,
   `memoria`, `skills`, `regras`, `modular`, `modular-memorial`,
   `core`, `leis-brasil` (depósito de leis: curado por artigo,
   índice federal filtrável com ponteiro pinado, estadual/
   tribunais/TCE-TCM/reguladores por índice).
3. Cruzamento: `staging/questoes/INTERCONEXOES.json` liga cada
   disciplina a questões, doutrina, leis/vigência, jurisprudência
   e bancas/editais. Ausência é declarada (`null`/“sem
   equivalente”) — respeite, não preencha de memória como fonte.
4. Questões vivas não estão no git: D1 `meggy-questoes` (105.501),
   fatias em assets, JSONL fonte em
   `staging/bancas/colecao-500k/questoes/`. Ponteiros no ramo
   `questoes`, sem duplicar.
5. Links quebrados conhecidos e justificados:
   `staging/LINKS-PENDENTES.json`. Arquivos >1,5 MB são fonte
   fatiada/JSONL — leia por partes, não inteiro no contexto.

## Como citar e o que não inventar

- Cite caminho do arquivo no repo + ramo (ex.:
  `staging/leis/VIGENCIA.md`). Lei: confira vigência antes de
  afirmar; dispositivo riscado não é texto em vigor.
- Julgado/doutrinador/questão: só os que estão nos índices; se o
  assunto não aparece, declare a ausência em vez de inventar
  processo, relator, capítulo ou gabarito.
- Conteúdo da Meggy em pt-BR, sempre com “você”.

## Como atualizar (material novo, sem deploy)

Commit do arquivo em `staging/<ramo>/...` + rodar
`python3 tools/gerar-indices-ramos.py`,
`python3 tools/gerar-ramo-questoes.py` (se questões/skills/planos),
`python3 tools/gerar-indice-master.py` e
`python3 tools/validar-master.py` verde + commit do master.
GitHub é a fonte de verdade; assets geram-se depois (Regra de
Ouro §15, apontador).
