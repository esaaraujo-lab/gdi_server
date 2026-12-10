# Vigência das leis — desenho da regra (ordem do Elton, 2026-12-05)

Regra do Elton: **a Meggy nunca gera material como se uma lei revogada
estivesse em vigor.** Quando gerar um resumo (ou questões, flashcards,
mapa) cuja lei-base estiver **revogada**, o material abre com um
**AVISO GRANDE** de lei revogada. Este ficheiro é o desenho: os
campos, os estados e o processo de verificação. Nenhum estado concreto
é afirmado aqui — estados nascem só da verificação lei a lei.

## Porque é preciso verificar (o que a base de origem diz)

- O README do acervo Licitei/leis avisa: a presença de um documento
  "não certifica sua integralidade nem sua vigência".
- Nos ficheiros amostrados, o frontmatter traz `situacao:
  "nao-informada"` e `vigencia_certificada: false`.
- Logo: **o estado de vigência não vem do acervo** — constrói-se aqui,
  lei a lei, contra a fonte oficial.

## Campos (um registo por lei, a viver junto do catálogo do INDICE)

| Campo | Valores / formato |
|---|---|
| `lei` | número/ano + caminho na base (chave do catálogo) |
| `situacao` | `em-vigor` · `revogada` · `parcialmente-alterada` · `nao-verificada` |
| `situacao_fundamento` | acto que revogou/alterou (ex.: "revogada pela Lei nº X/AAAA, art. N") — só com fonte |
| `verificado_em` | data da verificação (AAAA-MM-DD) |
| `fonte_verificacao` | URL oficial consultada (planalto.gov.br) |
| `alcance` | `total` (a lei inteira) ou `dispositivos` (arts. listados) — revogação pode ser parcial |

Estado inicial de **todas** as leis do catálogo: `nao-verificada`.

## Como se verifica (fonte oficial: planalto.gov.br)

1. Abrir a página da norma no Planalto (`fonte_url` do frontmatter,
   quando existir; senão a página canónica da lei no
   planalto.gov.br/ccivil_03).
2. Ler o cabeçalho e as notas da própria página: o Planalto anota
   revogações ("Revogada pela Lei nº …") e mantém o texto consolidado
   com os dispositivos revogados riscados.
3. Confirmar no texto da norma sucessora/revogadora, quando houver
   (a cláusula de revogação expressa é o fundamento).
4. Registar `situacao` + `situacao_fundamento` + `verificado_em` +
   `fonte_verificacao`. Sem fundamento documental, o estado fica
   `nao-verificada` — **nunca se presume**.

Nota de alcance: revogação pode atingir **dispositivos** dentro de uma
lei em vigor (os textos consolidados riscam-nos um a um). O registo
guarda o alcance; ao nível do artigo, a fonte de verdade continua a
ser o texto consolidado oficial.

## Comportamento da Meggy com cada estado

- **`revogada`** → o resumo/material abre com aviso bem grande, antes
  de qualquer conteúdo:

  > ## ⚠️ LEI REVOGADA
  > Esta lei foi revogada por \<fundamento registado\>. O material
  > abaixo é **histórico** — não uses como lei actual.

  Questões/flashcards novos **não** se geram sobre a lei como se
  estivesse em vigor; se o aluno pedir expressamente (ex.: prova
  antiga), geram-se marcados como "lei revogada — contexto histórico".
- **`parcialmente-alterada`** → o material avisa que houve alterações
  relevantes e aponta o fundamento; dispositivos revogados citados
  são assinalados um a um.
- **`em-vigor`** (verificado) → uso normal, com a data da verificação
  disponível para consulta.
- **`nao-verificada`** → uso permitido com transparência: o material
  indica "vigência ainda não verificada na fonte oficial".

## Registos verificados (2026-12-05 a 2026-12-09 — rondas da varredura diária)

| Lei | Situação | Fundamento | Verificado em | Fonte |
|---|---|---|---|---|
| Lei nº 8.666/1993 | `revogada` | Art. 193, II, da Lei nº 14.133/2021 (redação da LC nº 198/2023): revogação em **30/12/2023**; arts. 89–108 já revogados na publicação (01/04/2021). O cabeçalho do Planalto anota "(Revogado pela Lei nº 14.133, de 2021)". | 2026-12-05 | https://www.planalto.gov.br/ccivil_03/leis/l8666cons.htm ; https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm (art. 193) |
| Lei nº 14.133/2021 | `em-vigor` | Art. 194: em vigor desde a publicação (01/04/2021); sem anotação de revogação na página oficial. | 2026-12-05 | https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm |
| Lei nº 10.520/2002 | `revogada` | Art. 193, II, b, da Lei nº 14.133/2021 (redação da LC nº 198/2023): revogação em **30/12/2023**. | 2026-12-05 | https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm (art. 193) |
| Lei nº 5.869/1973 | `revogada` | Art. 1.046 da Lei nº 13.105/2015: "ficando revogada a Lei nº 5.869, de 11 de janeiro de 1973" — revogação na entrada em vigor do CPC/2015 (**18/03/2016**). | 2026-12-06 | https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm (art. 1.046) ; https://www.planalto.gov.br/ccivil_03/leis/l5869.htm |
| Lei nº 13.105/2015 | `em-vigor` | Art. 1.045: entra em vigor após 1 ano da publicação oficial (publicada 17/03/2015 → em vigor desde **18/03/2016**); sem anotação de revogação na página oficial. | 2026-12-06 | https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm (arts. 1.045–1.046) |
| Lei nº 8.429/1992 | `parcialmente-alterada` | **Em vigor**, profundamente alterada pela Lei nº 14.230/2021: nova redacção dos arts. 1º–3º, 7º–12 e outros; revogados os arts. 4º, 5º e 6º, o parágrafo único do art. 1º e do art. 7º, o inciso XXI do art. 10 e os incisos I, II, IX e X do art. 11 (texto consolidado do Planalto; sem anotação de revogação da lei). O art. 25 da própria lei só revoga as Leis nº 3.164/1957 e 3.502/1958. | 2026-12-07 | https://www.planalto.gov.br/ccivil_03/leis/l8429.htm |
| Lei nº 14.230/2021 | `em-vigor` | Art. 5º: entra em vigor na data da publicação; dá nova redacção a dispositivos da Lei nº 8.429/1992 e revoga dispositivos dela (arts. 4º, 5º, 6º e outros, vistos no texto consolidado); sem anotação de revogação na página oficial. | 2026-12-07 | https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14230.htm (arts. 1º–5º) ; https://www.planalto.gov.br/ccivil_03/leis/l8429.htm |
| Lei nº 10.406/2002 | `parcialmente-alterada` | **Em vigor**, com muitas alterações posteriores: art. 2.044 — entra em vigor 1 ano após a publicação (DOU 11/01/2002 → em vigor desde **11/01/2003**); sem anotação de revogação na página oficial. Alterações relevantes vistas no texto consolidado: arts. 3º/4º com redacção da Lei nº 13.146/2015; art. 10, III, revogado pela Lei nº 12.010/2009. | 2026-12-08 | https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm (arts. 2.044–2.045) |
| Decreto-Lei nº 2.848/1940 | `parcialmente-alterada` | **Em vigor**: art. 361 — entra em vigor em **01/01/1942**; sem anotação de revogação na página oficial. Parte Geral com redacção integral da Lei nº 7.209/1984 (arts. 1º–120); alterações posteriores relevantes, entre outras a Lei nº 13.964/2019. | 2026-12-08 | https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm (art. 361) |
| Lei nº 8.112/1990 | `parcialmente-alterada` | **Em vigor**: art. 252 — entra em vigor na data da publicação; sem anotação de revogação na página oficial. Texto consolidado com dispositivos revogados/alterados, ex.: art. 8º, III (ascensão) revogado pela Lei nº 9.527/1997; art. 20 com redacção da MP nº 431/2008 (estágio probatório de 36 meses). | 2026-12-09 | https://www.planalto.gov.br/ccivil_03/leis/l8112cons.htm (arts. 8º, 20 e 252) |
| Lei nº 9.784/1999 | `em-vigor` | Art. 70: entra em vigor na data da publicação; sem anotação de revogação na página oficial. O Planalto não publica versão compilada desta lei — a página lida é o texto original. | 2026-12-09 | https://www.planalto.gov.br/ccivil_03/leis/l9784.htm (art. 70) |

Alcance dos cinco registos: `total`. Alcance dos dois registos de 2026-12-07: `dispositivos` (Lei nº 8.429/1992) e `total` (Lei nº 14.230/2021). Alcance dos dois registos de 2026-12-08: `dispositivos` (Lei nº 10.406/2002 e Decreto-Lei nº 2.848/1940 — leis em vigor com dispositivos revogados/alterados ao longo do texto consolidado). Alcance dos dois registos de 2026-12-09: `dispositivos` (Lei nº 8.112/1990 — lei em vigor com dispositivos revogados/alterados no texto consolidado) e `total` (Lei nº 9.784/1999).

## Fila de verificação (prioridade — pares antigo/novo primeiro)

Verificar primeiro os pares em que uma lei nova regula a mesma matéria
que uma antiga do catálogo (é onde o risco de material desactualizado é
maior), e depois as restantes por ordem de procura em concursos:

1. ~~Lei nº 8.666/1993 ↔ Lei nº 14.133/2021 (licitações)~~ — **verificado 2026-12-05** (ver registos acima).
2. ~~Lei nº 5.869/1973 (CPC/1973) ↔ Lei nº 13.105/2015 (CPC)~~ — **verificado 2026-12-06** (ver registos acima).
3. ~~Lei nº 8.429/1992 ↔ Lei nº 14.230/2021 (improbidade)~~ — **verificado 2026-12-07** (8.429 em vigor, parcialmente alterada; 14.230 em vigor).
4. ~~Lei nº 10.520/2002 (pregão) frente à Lei nº 14.133/2021~~ — **verificado 2026-12-05** (revogada 30/12/2023, mesmo fundamento).
5. Restantes do catálogo do INDICE, por frequência em provas. — **em curso**: 2026-12-08 verificados Lei nº 10.406/2002 (Código Civil) e Decreto-Lei nº 2.848/1940 (Código Penal), ambos `parcialmente-alterada` (em vigor, com alterações); 2026-12-09 verificados Lei nº 8.112/1990 (`parcialmente-alterada`, em vigor) e Lei nº 9.784/1999 (`em-vigor`). Próximos por frequência: Lei nº 9.099/1995 (Juizados Especiais) e Lei nº 8.069/1990 (ECA).

Cada verificação concluída actualiza o registo desta lei e sai da
fila. O trabalho é incremental, como a biblioteca fitness: nunca se
afirma o estado de uma lei que ainda está na fila.
