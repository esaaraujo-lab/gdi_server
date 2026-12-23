# Leis do Brasil — depósito próprio da Meggy

Voltar: [master](../INDICE-MASTER.md) · [memória](../memoria/MEMORIA-MEGGY.md) ·
[leia-me IA](../LEIA-ME-IA.md) · [vigência](../leis/VIGENCIA.md)

Ramificação do índice master (§15, apontador): material novo entra
por commit + índices/master regenerados, sem deploy. Fonte, licença
e commits pinados em [FONTE-E-LICENCA.md](FONTE-E-LICENCA.md).
Gerador: `tools/gerar-ramo-leis-brasil.py`; depois
`tools/gerar-indice-master.py` e `tools/validar-master.py`.

## Sub-ramificações

- `curado/` — camada curada: 22 normas essenciais com análise por
  artigo (Lex-Vade-Mecum, CC-BY-4.0) + `curado/artigos/<slug>.jsonl`
  com livro/título/capítulo/seção/artigo e linha (âncora).
- Federal (LC 244, EC 198, regimentos 3, LO 16.847, DL 12.376,
  MP 7.511): índice filtrável completo em `indice/` com ponteiro
  raw pinado + fonte oficial por norma; texto integral importado
  nesta fatia é a camada `curado/`. Importação de texto federal
  em massa ficou bloqueada por reinícios de sessão no download
  (ver FONTE-E-LICENCA.md); o gerador importa o delta quando a
  sessão aguentar, sem mudar caminho nem índice.
- `estadual/` — constituições estaduais e normas estaduais de
  concurso importadas; estadual genérico é ponteiro+índice.
- `tribunais/` — legislação de tribunais: regimentos e resoluções
  (índice com fonte oficial; texto onde o upstream tem).
- `tce-tcm/` — Tribunais de Contas: leis orgânicas, regimentos e
  instruções normativas (índice/ponteiro por UF, texto sob demanda).
- `reguladores/` — instruções normativas de órgãos que caem em
  prova (RFB, TCU, CGU, BACEN e outros do upstream), índice/ponteiro.
- `indice/` — índice filtrável JSONL fatiado ≤1,5 MB por
  esfera/tipo: urn, tipo, número, data, ementa, situação, vigência,
  disciplinas, caminho local ou ponteiro upstream, fonte oficial, hash.
- [INTERCONEXOES.md](INTERCONEXOES.md) — norma ↔ vigência (37) ↔
  julgados (95) ↔ doutrinas ↔ questões (mapa disciplina→banca→ano)
  ↔ bancas/editais. Ausência declarada, nada inventado.

## Como filtrar

Por artigo/capítulo: `curado/artigos/*.jsonl` (âncora por linha) e,
nas normas importadas, headings de Parte/Livro/Título/Capítulo e
`**Art. N**` no próprio MD. Por esfera/tipo/ano/situação/disciplina:
fatias em `indice/*.jsonl`, legíveis em qualquer sistema/IA.
Vigência verificada: [`staging/leis/VIGENCIA.md`](../leis/VIGENCIA.md);
sem registo lá, `nao-verificada` — confira a fonte oficial.
