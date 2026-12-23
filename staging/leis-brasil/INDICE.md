# Leis do Brasil — depósito próprio da Meggy

Voltar: [master](../INDICE-MASTER.md) · [memória](../memoria/MEMORIA-MEGGY.md) ·
[leia-me IA](../LEIA-ME-IA.md) · [vigência](../leis/VIGENCIA.md)

Ramificação do índice master (§15, apontador): material novo entra
por commit + índices/master regenerados, sem deploy. Fonte, licença
e commits pinados em [FONTE-E-LICENCA.md](FONTE-E-LICENCA.md).
Geradores: `tools/gerar-ramo-leis-brasil.py` (curado/índice),
`tools/importar-texto-leis-brasil.py` (texto federal em lotes),
`tools/importar-ramos-leis-brasil.py` (estadual/reguladores/
tribunais); depois `tools/gerar-indice-master.py` e
`tools/validar-master.py`.

## Texto importado (38.495 normas, ~285 MiB, 148.674 artigos indexados)

- `curado/` — 22 normas essenciais com análise por artigo
  (Lex-Vade-Mecum, CC-BY-4.0) + `curado/artigos/<slug>.jsonl`.
- `federal/<tipo>/<ano>/` — texto integral do índice federal:
  emendas constitucionais 198, leis complementares 244, leis
  ordinárias 16.847, decretos-lei 12.376, medidas provisórias
  7.511, regimentos 3 (+ 104 imagens de anexo dos regimentos).
  Artigos/capítulos em `federal/artigos/<tipo>/<ano>.jsonl`.
- `estadual/constituicoes/<UF>/` — 26 constituições estaduais +
  Lei Orgânica do DF, artigos em `estadual/constituicoes/artigos/`.
- `reguladores/` — instruções normativas TCU 9, CGU 39, RFB 123,
  BCB 777; resoluções TCU 16. Artigos ao lado, em `artigos/<ano>.jsonl`.
- `tribunais/` — resoluções CNMP 2 e Poder Judiciário 299,
  súmulas Poder Judiciário 2; regimentos do Congresso/Senado/
  Câmara em `federal/regimentos/`.
- `tce-tcm/` — ponteiro por UF (ver índice do sub-ramo): texto
  sob demanda de edital ativo, ausência declarada.
- `indice/` — índice filtrável JSONL fatiado ≤1,5 MB por
  esfera/tipo: urn, tipo, número, data, ementa, situação, vigência,
  disciplinas, caminho local ou ponteiro upstream, fonte oficial,
  hash, bytes, artigos indexados.
- [INTERCONEXOES.md](INTERCONEXOES.md) — norma ↔ vigência (37) ↔
  julgados (95) ↔ doutrinas ↔ questões (mapa disciplina→banca→ano)
  ↔ bancas/editais. Ausência declarada, nada inventado.

## Ponteiro sem texto (ausência declarada)

Decretos federais (81.802+ no upstream, árvore truncada na API),
estadual/municipal genérico (centenas de milhares), infralegal
fora dos blocos importados e TCE/TCM: ponteiro+índice no sub-ramo,
importando texto sob demanda de edital/disciplina. Histórico/
redação anterior por artigo: ponteiro lexifina/brazil-law em
[FONTE-E-LICENCA.md](FONTE-E-LICENCA.md).

## Como filtrar

Por artigo/capítulo: `curado/artigos/*.jsonl`,
`federal/artigos/<tipo>/<ano>.jsonl` e `artigos/` dos sub-ramos
(livro/título/capítulo/seção/artigo + linha âncora), e headings de
Parte/Livro/Título/Capítulo e `**Art. N**` no próprio MD.
Por esfera/tipo/ano/situação/disciplina: fatias em `indice/*.jsonl`,
legíveis em qualquer sistema/IA. Vigência verificada:
[`staging/leis/VIGENCIA.md`](../leis/VIGENCIA.md); sem registo lá,
`nao-verificada` — confira a fonte oficial no YAML da norma.
