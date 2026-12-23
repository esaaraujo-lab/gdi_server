# Fonte e licença — leis-brasil

Voltar: [master](../INDICE-MASTER.md) · [memória](../memoria/MEMORIA-MEGGY.md) · [índice do ramo](INDICE.md)

Depósito próprio da Meggy, ramificação do índice master (§15,
apontador em `staging/regras/INDICE.md`), importado em fatias de
fontes públicas com commit pinado. Atualização: comparar o commit
pinado com o novo upstream, importar só o delta das fatias
escolhidas, regenerar índices/master, validar e commitar — sem deploy.

## Fontes

| Camada | Upstream | Commit pinado | Licença |
|---|---|---|---|
| Espelho fatiado (federal, estadual, reguladores, tratados) | `viniciusdsandrade/leis` | `5a28c48be2635e6fc648ca78167646194c825d22` (22/12/2026) | MIT — © 2026 João Davi, © 2026 Vinícius Andrade; aviso mantido aqui |
| Camada curada (`curado/`, análise por artigo) | `oliveiracarlosadv/Lex-Vade-Mecum` | `8ecf01ddf4eac8ae830df3e482febfad37469b53` (22/12/2026) | CC-BY-4.0 — atribuição: Lex Vade Mecum, oliveiracarlosadv |
| Histórico/redação anterior por artigo | `lexifina/brazil-law` | — (ponteiro, sem importar) | textos oficiais livres; organização CC0 |
| Erros conferidos na fonte | `Licitei/leis` | — (ponteiro) | MIT |

Os textos normativos são atos oficiais, sem proteção de direito
autoral (Lei nº 9.610/1998, art. 8º, IV). A organização, os
metadados e as análises seguem a licença de cada upstream acima.

## Vigência — não presumir

O upstream **não certifica vigência** (conversão automática, parte
por OCR em esferas estadual/municipal antigas). O campo `situacao`
do índice vem do YAML upstream quando existe; o registo verificado
lei a lei contra a fonte oficial vive em
[`staging/leis/VIGENCIA.md`](../leis/VIGENCIA.md) (37 registos).
Sem registo lá, o estado é `nao-verificada` — nunca presuma, e
confira a fonte oficial indicada antes de citar.
