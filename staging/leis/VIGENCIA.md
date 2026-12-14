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

## Registos verificados (2026-12-05 a 2026-12-14 — rondas da varredura diária)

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
| Lei nº 9.099/1995 | `parcialmente-alterada` | **Em vigor**: art. 96 — entra em vigor 60 dias após a publicação (DOU 27/09/1995 → em vigor desde **26/11/1995**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: § 1º do art. 8º com redacção da Lei nº 12.126/2009; art. 12-A incluído pela Lei nº 13.728/2018; conciliação não presencial (Lei nº 13.994/2020). O art. 97 revoga as Leis nº 4.611/1965 e 7.244/1984. | 2026-12-10 | https://www.planalto.gov.br/ccivil_03/leis/l9099.htm (arts. 8º, 12-A, 22–23, 96–97) |
| Lei nº 8.069/1990 | `parcialmente-alterada` | **Em vigor**: art. 266 — entra em vigor 90 dias após a publicação (DOU 16/07/1990 → em vigor desde **14/10/1990**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 4º com redacção da Lei nº 15.512/2026; art. 8º com redacção da Lei nº 13.257/2016; dispositivos incluídos pelas Leis nº 12.010/2009, 13.798/2019, 14.154/2021, 14.721/2023 e 15.240/2025. O art. 267 revoga as Leis nº 4.513/1964 e 6.697/1979 (Código de Menores). | 2026-12-10 | https://www.planalto.gov.br/ccivil_03/leis/l8069.htm (arts. 4º, 8º, 266–267) |
| Lei nº 8.078/1990 | `parcialmente-alterada` | **Em vigor**: art. 118 — entra em vigor 180 dias após a publicação (DOU 12/09/1990 → em vigor desde **11/03/1991**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: redacções das Leis nº 8.884/1994, 9.008/1995, 11.785/2008, 12.741/2012, 13.425/2017 e 13.486/2017. O art. 119 revoga as disposições em contrário. | 2026-12-11 | https://www.planalto.gov.br/ccivil_03/leis/l8078.htm (arts. 118–119) |
| Decreto-Lei nº 3.689/1941 | `parcialmente-alterada` | **Em vigor**: art. 810 — entra em vigor em **01/01/1942**; sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: dispositivos revogados pelas Leis nº 9.520/1997, 10.792/2003, 11.719/2008 e 12.403/2011; redacções das Leis nº 12.681/2012 e 13.964/2019 (pacote anticrime). O art. 811 revoga as disposições em contrário. | 2026-12-11 | https://www.planalto.gov.br/ccivil_03/decreto-lei/del3689.htm (arts. 810–811) |

| Lei nº 11.340/2006 | `parcialmente-alterada` | **Em vigor**: art. 46 — entra em vigor 45 dias após a publicação (DOU 08/08/2006 → em vigor desde **22/09/2006**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 7º, II, com redacção da Lei nº 13.772/2018 e novo inciso VI (violência vicária) incluído pela Lei nº 15.384/2026; art. 9º com redacção da Lei nº 14.887/2024; art. 10-A incluído pela Lei nº 13.505/2017. | 2026-12-12 | https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11340.htm (arts. 7º, 9º, 10-A, 46) |
| Lei nº 12.016/2009 | `parcialmente-alterada` | **Em vigor**: art. 28 — entra em vigor na data da publicação (DOU 10/08/2009); sem anotação de revogação na página oficial. Alteração posterior vista no texto consolidado: art. 16 com redacção da Lei nº 13.676/2018. O art. 29 revoga as Leis nº 1.533/1951, 4.166/1962, 4.348/1964 e 5.021/1966, entre outros dispositivos. | 2026-12-12 | https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2009/lei/l12016.htm (arts. 16, 28–29) |

Alcance dos cinco registos: `total`. Alcance dos dois registos de 2026-12-07: `dispositivos` (Lei nº 8.429/1992) e `total` (Lei nº 14.230/2021). Alcance dos dois registos de 2026-12-08: `dispositivos` (Lei nº 10.406/2002 e Decreto-Lei nº 2.848/1940 — leis em vigor com dispositivos revogados/alterados ao longo do texto consolidado). Alcance dos dois registos de 2026-12-09: `dispositivos` (Lei nº 8.112/1990 — lei em vigor com dispositivos revogados/alterados no texto consolidado) e `total` (Lei nº 9.784/1999). Alcance dos dois registos de 2026-12-10: `dispositivos` (Lei nº 9.099/1995 e Lei nº 8.069/1990 — leis em vigor com dispositivos revogados/alterados no texto consolidado). Alcance dos dois registos de 2026-12-11: `dispositivos` (Lei nº 8.078/1990 e Decreto-Lei nº 3.689/1941 — leis em vigor com dispositivos revogados/alterados no texto consolidado). | Lei nº 7.210/1984 | `parcialmente-alterada` | **Em vigor**: art. 204 — entra em vigor concomitantemente com a lei de reforma da Parte Geral do Código Penal, revogadas as disposições em contrário, especialmente a Lei nº 3.274/1957; sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 6º com redacção da Lei nº 10.792/2003; art. 16 com redacção da Lei nº 12.313/2010; art. 9º-A com redacção da Lei nº 15.295/2025. | 2026-12-13 | https://www.planalto.gov.br/ccivil_03/leis/l7210.htm (arts. 6º, 9º-A, 16, 204) |
| Lei nº 9.605/1998 | `parcialmente-alterada` | **Em vigor**: sem anotação de revogação na página oficial; art. 82 revoga as disposições em contrário (DOU 13/02/1998, retificado em 17/02/1998). Alterações posteriores vistas no texto consolidado, ex.: art. 25 com redacção da Lei nº 13.052/2014; art. 60 com pena em redacção da Lei nº 15.190/2025. | 2026-12-13 | https://www.planalto.gov.br/ccivil_03/leis/l9605.htm (arts. 25, 60, 80–82) |
| Lei nº 8.072/1990 | `parcialmente-alterada` | **Em vigor**: art. 12 — entra em vigor na data da publicação (DOU 26/07/1990); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 1º com redacções das Leis nº 13.964/2019, 14.994/2024 e 15.159/2025; inciso I-C (vicaricídio) incluído pela Lei nº 15.384/2026; § 2º do art. 2º revogado pela Lei nº 13.964/2019. O art. 13 revoga as disposições em contrário. | 2026-12-14 | https://www.planalto.gov.br/ccivil_03/leis/l8072.htm (arts. 1º, 2º, 12–13) |
| Lei nº 9.503/1997 | `parcialmente-alterada` | **Em vigor** (Código de Trânsito Brasileiro): art. 340 — entra em vigor 120 dias após a publicação (DOU 24/09/1997 → em vigor desde **22/01/1998**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 2º, parágrafo único, com redacção da Lei nº 13.146/2015; art. 10 com redacção da Lei nº 14.599/2023; Anexo I com redacção da Lei nº 14.599/2023. O art. 341 revoga, entre outras, a Lei nº 5.108/1966. | 2026-12-14 | https://www.planalto.gov.br/ccivil_03/leis/l9503.htm (arts. 2º, 10, 340–341) |

Alcance dos dois registos de 2026-12-12: `dispositivos` (Lei nº 11.340/2006 e Lei nº 12.016/2009 — leis em vigor com dispositivos alterados/incluídos no texto consolidado). Alcance dos dois registos de 2026-12-13: `dispositivos` (Lei nº 7.210/1984 e Lei nº 9.605/1998 — leis em vigor com dispositivos alterados no texto consolidado). Alcance dos dois registos de 2026-12-14: `dispositivos` (Lei nº 8.072/1990 e Lei nº 9.503/1997 — leis em vigor com dispositivos alterados/revogados no texto consolidado).

## Fila de verificação (prioridade — pares antigo/novo primeiro)

Verificar primeiro os pares em que uma lei nova regula a mesma matéria
que uma antiga do catálogo (é onde o risco de material desactualizado é
maior), e depois as restantes por ordem de procura em concursos:

1. ~~Lei nº 8.666/1993 ↔ Lei nº 14.133/2021 (licitações)~~ — **verificado 2026-12-05** (ver registos acima).
2. ~~Lei nº 5.869/1973 (CPC/1973) ↔ Lei nº 13.105/2015 (CPC)~~ — **verificado 2026-12-06** (ver registos acima).
3. ~~Lei nº 8.429/1992 ↔ Lei nº 14.230/2021 (improbidade)~~ — **verificado 2026-12-07** (8.429 em vigor, parcialmente alterada; 14.230 em vigor).
4. ~~Lei nº 10.520/2002 (pregão) frente à Lei nº 14.133/2021~~ — **verificado 2026-12-05** (revogada 30/12/2023, mesmo fundamento).
5. Restantes do catálogo do INDICE, por frequência em provas. — **em curso**: 2026-12-08 verificados Lei nº 10.406/2002 (Código Civil) e Decreto-Lei nº 2.848/1940 (Código Penal), ambos `parcialmente-alterada` (em vigor, com alterações); 2026-12-09 verificados Lei nº 8.112/1990 (`parcialmente-alterada`, em vigor) e Lei nº 9.784/1999 (`em-vigor`); 2026-12-10 verificados Lei nº 9.099/1995 (Juizados Especiais) e Lei nº 8.069/1990 (ECA), ambas `parcialmente-alterada` (em vigor, com alterações); 2026-12-11 verificados Lei nº 8.078/1990 (CDC) e Decreto-Lei nº 3.689/1941 (CPP), ambos `parcialmente-alterada` (em vigor, com alterações). 2026-12-12 verificados Lei nº 11.340/2006 (Maria da Penha) e Lei nº 12.016/2009 (Mandado de Segurança), ambas `parcialmente-alterada` (em vigor, com alterações); 2026-12-13 verificados Lei nº 7.210/1984 (Execução Penal) e Lei nº 9.605/1998 (Crimes Ambientais), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-14 verificados Lei nº 8.072/1990 (Crimes Hediondos) e Lei nº 9.503/1997 (Código de Trânsito Brasileiro), ambas `parcialmente-alterada` (em vigor, com alterações). Próximos por frequência: Lei nº 11.343/2006 (Lei de Drogas) e Lei nº 10.826/2003 (Estatuto do Desarmamento).

Cada verificação concluída actualiza o registo desta lei e sai da
fila. O trabalho é incremental, como a biblioteca fitness: nunca se
afirma o estado de uma lei que ainda está na fila.
