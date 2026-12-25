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

## Registos verificados (2026-12-05 a 2026-12-17 — rondas da varredura diária)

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

Alcance dos cinco registos: `total`. Alcance dos dois registos de 2026-12-07: `dispositivos` (Lei nº 8.429/1992) e `total` (Lei nº 14.230/2021). Alcance dos dois registos de 2026-12-08: `dispositivos` (Lei nº 10.406/2002 e Decreto-Lei nº 2.848/1940 — leis em vigor com dispositivos revogados/alterados ao longo do texto consolidado). Alcance dos dois registos de 2026-12-09: `dispositivos` (Lei nº 8.112/1990 — lei em vigor com dispositivos revogados/alterados no texto consolidado) e `total` (Lei nº 9.784/1999). Alcance dos dois registos de 2026-12-10: `dispositivos` (Lei nº 9.099/1995 e Lei nº 8.069/1990 — leis em vigor com dispositivos revogados/alterados no texto consolidado). Alcance dos dois registos de 2026-12-11: `dispositivos` (Lei nº 8.078/1990 e Decreto-Lei nº 3.689/1941 — leis em vigor com dispositivos revogados/alterados no texto consolidado).

| Lei nº 7.210/1984 | `parcialmente-alterada` | **Em vigor**: art. 204 — entra em vigor concomitantemente com a lei de reforma da Parte Geral do Código Penal, revogadas as disposições em contrário, especialmente a Lei nº 3.274/1957; sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 6º com redacção da Lei nº 10.792/2003; art. 16 com redacção da Lei nº 12.313/2010; art. 9º-A com redacção da Lei nº 15.295/2025. | 2026-12-13 | https://www.planalto.gov.br/ccivil_03/leis/l7210.htm (arts. 6º, 9º-A, 16, 204) |
| Lei nº 9.605/1998 | `parcialmente-alterada` | **Em vigor**: sem anotação de revogação na página oficial; art. 82 revoga as disposições em contrário (DOU 13/02/1998, retificado em 17/02/1998). Alterações posteriores vistas no texto consolidado, ex.: art. 25 com redacção da Lei nº 13.052/2014; art. 60 com pena em redacção da Lei nº 15.190/2025. | 2026-12-13 | https://www.planalto.gov.br/ccivil_03/leis/l9605.htm (arts. 25, 60, 80–82) |
| Lei nº 8.072/1990 | `parcialmente-alterada` | **Em vigor**: art. 12 — entra em vigor na data da publicação (DOU 26/07/1990); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 1º com redacções das Leis nº 13.964/2019, 14.994/2024 e 15.159/2025; inciso I-C (vicaricídio) incluído pela Lei nº 15.384/2026; § 2º do art. 2º revogado pela Lei nº 13.964/2019. O art. 13 revoga as disposições em contrário. | 2026-12-14 | https://www.planalto.gov.br/ccivil_03/leis/l8072.htm (arts. 1º, 2º, 12–13) |
| Lei nº 9.503/1997 | `parcialmente-alterada` | **Em vigor** (Código de Trânsito Brasileiro): art. 340 — entra em vigor 120 dias após a publicação (DOU 24/09/1997 → em vigor desde **22/01/1998**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 2º, parágrafo único, com redacção da Lei nº 13.146/2015; art. 10 com redacção da Lei nº 14.599/2023; Anexo I com redacção da Lei nº 14.599/2023. O art. 341 revoga, entre outras, a Lei nº 5.108/1966. | 2026-12-14 | https://www.planalto.gov.br/ccivil_03/leis/l9503.htm (arts. 2º, 10, 340–341) |
| Lei nº 11.343/2006 | `parcialmente-alterada` | **Em vigor** (Lei de Drogas): art. 74 — entra em vigor 45 dias após a publicação (DOU 24/08/2006 → em vigor desde **08/10/2006**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: arts. 3º, 8º-A e 72 com redacção/inclusão da Lei nº 13.840/2019; art. 73 com redacção da Lei nº 12.219/2010. O art. 75 revoga as Leis nº 6.368/1976 e 10.409/2002. | 2026-12-15 | https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11343.htm (arts. 3º, 8º-A, 72–75) |
| Lei nº 10.826/2003 | `parcialmente-alterada` | **Em vigor** (Estatuto do Desarmamento): art. 37 — entra em vigor na data da publicação (DOU 23/12/2003); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 4º, I, com redacção da Lei nº 11.706/2008; § 5º do art. 5º incluído pela Lei nº 13.870/2019; art. 6º, VI, com redacção da Lei nº 15.306/2025. O art. 36 revoga a Lei nº 9.437/1997. | 2026-12-15 | https://www.planalto.gov.br/ccivil_03/leis/2003/l10.826.htm (arts. 4º–6º, 36–37) |

Alcance dos dois registos de 2026-12-12: `dispositivos` (Lei nº 11.340/2006 e Lei nº 12.016/2009 — leis em vigor com dispositivos alterados/incluídos no texto consolidado). Alcance dos dois registos de 2026-12-13: `dispositivos` (Lei nº 7.210/1984 e Lei nº 9.605/1998 — leis em vigor com dispositivos alterados no texto consolidado). Alcance dos dois registos de 2026-12-14: `dispositivos` (Lei nº 8.072/1990 e Lei nº 9.503/1997 — leis em vigor com dispositivos alterados/revogados no texto consolidado). Alcance dos dois registos de 2026-12-15: `dispositivos` (Lei nº 11.343/2006 e Lei nº 10.826/2003 — leis em vigor com dispositivos alterados/incluídos no texto consolidado).

| Decreto-Lei nº 5.452/1943 | `parcialmente-alterada` | **Em vigor** (CLT): art. 2º do decreto-lei — entra em vigor em **10/11/1943** (DOU 09/08/1943); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 2º, §§ 2º–3º, art. 8º, §§ 1º–3º, art. 10-A e art. 11 com redacção/inclusão da Lei nº 13.467/2017 (Reforma Trabalhista); art. 6º com redacção da Lei nº 12.551/2011. | 2026-12-16 | https://portaldalegislacao.presidencia.gov.br/ccivil_03/decreto-lei/del5452.htm (arts. 2º, 6º, 8º, 10-A, 11 do texto consolidado) |
| Lei nº 5.172/1966 | `parcialmente-alterada` | **Em vigor** (CTN): art. 218 — entra em vigor em **01/01/1967**, revogadas as disposições em contrário, especialmente a Lei nº 854/1949 (DOU 27/10/1966); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 9º, IV, com redacção da Lei Complementar nº 214/2025; art. 14, I, com redacção da Lei Complementar nº 104/2001; art. 18-A incluído pela Lei Complementar nº 194/2022. | 2026-12-16 | http://www.planalto.gov.br/ccivil_03/leis/l5172.htm (arts. 9º, 14, 18-A, 218) |

Alcance dos dois registos de 2026-12-16: `dispositivos` (Decreto-Lei nº 5.452/1943 e Lei nº 5.172/1966 — leis em vigor com dispositivos alterados/incluídos no texto consolidado).

| Lei Complementar nº 101/2000 | `parcialmente-alterada` | **Em vigor** (LRF — Responsabilidade Fiscal): art. 74 — entra em vigor na data da publicação (DOU 05/05/2000); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 2º, IV, a, com redacção da Lei Complementar nº 214/2025; art. 4º, §§ 5º–7º incluídos pela Lei Complementar nº 200/2023; art. 5º, IV–V e § 8º incluídos pela Lei Complementar nº 224/2025. O art. 75 revoga a Lei Complementar nº 96/1999. | 2026-12-17 | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp101.htm (arts. 2º, 4º–5º, 74–75) |
| Lei nº 13.709/2018 | `parcialmente-alterada` | **Em vigor** (LGPD): art. 65 (redacção da Lei nº 13.853/2019) — vigência escalonada: arts. 55-A a 55-L, 58-A e 58-B desde 28/12/2018; arts. 52–54 desde 01/08/2021 (inciso I-A incluído pela Lei nº 14.010/2020); demais artigos 24 meses após a publicação (DOU 15/08/2018); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 1º, parágrafo único, incluído pela Lei nº 13.853/2019; art. 5º, VIII e XIX, com redacção da Lei nº 15.352/2026 (Agência Nacional de Proteção de Dados – ANPD). | 2026-12-17 | https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm (arts. 1º, 5º, 65) |

Alcance dos dois registos de 2026-12-17: `dispositivos` (Lei Complementar nº 101/2000 e Lei nº 13.709/2018 — leis em vigor com dispositivos alterados/incluídos no texto consolidado).

| Lei nº 13.869/2019 | `parcialmente-alterada` | **Em vigor** (Abuso de Autoridade): art. 45 — entra em vigor após 120 dias da publicação oficial (DOU 05/09/2019, Edição extra-A, retificado em 18/09/2019 → em vigor desde **03/01/2020**); sem anotação de revogação na página oficial. Alteração posterior vista no texto consolidado: art. 15-A (violência institucional) incluído pela Lei nº 14.321/2022. O art. 44 revoga a Lei nº 4.898/1965 e dispositivos do Código Penal. | 2026-12-18 | http://www.planalto.gov.br/ccivil_03/_ato2019-2022/2019/lei/L13869.htm (arts. 15-A, 44–45) |
| Lei nº 12.527/2011 | `parcialmente-alterada` | **Em vigor** (LAI — Lei de Acesso à Informação): art. 47 — entra em vigor 180 dias após a publicação (DOU 18/11/2011, Edição extra → em vigor desde **16/05/2012**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 7º, VIII incluído pela Lei nº 14.345/2022; arts. 8º-A e 8º-B incluídos pela Lei nº 15.141/2025. O art. 46 revoga a Lei nº 11.111/2005 e os arts. 22–24 da Lei nº 8.159/1991. | 2026-12-18 | http://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12527.htm (arts. 7º–8º-B, 46–47) |

Alcance dos dois registos de 2026-12-18: `dispositivos` (Lei nº 13.869/2019 e Lei nº 12.527/2011 — leis em vigor com dispositivos incluídos no texto consolidado).

| Lei nº 12.846/2013 | `em-vigor` | **Em vigor** (Lei Anticorrupção): art. 31 — entra em vigor 180 dias após a publicação (DOU 02/08/2013 → em vigor desde **29/01/2014**); sem anotação de revogação na página oficial. As alterações da MP nº 703/2015 constam com vigência encerrada e o texto original restaurado (ex.: arts. 15, 16, 25, 30); nenhuma alteração vigente vista no texto consolidado. | 2026-12-19 | https://portaldalegislacao.presidencia.gov.br/ccivil_03/_ato2011-2014/2013/lei/l12846.htm (arts. 15–16, 25, 30–31) |
| Lei nº 12.965/2014 | `parcialmente-alterada` | **Em vigor** (Marco Civil da Internet): art. 32 — entra em vigor após 60 dias da publicação oficial (DOU 24/04/2014 → em vigor desde **23/06/2014**); sem anotação de revogação na página oficial. Alteração vigente vista: art. 7º, X, com redacção da Lei nº 13.709/2018 (LGPD); as alterações da MP nº 1.068/2021 constam rejeitadas (ex.: art. 1º, parágrafo único; arts. 8º-A a 8º-C). | 2026-12-19 | https://portaldalegislacao.presidencia.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm (arts. 1º, 7º, 32) |

Alcance dos dois registos de 2026-12-19: `total` (Lei nº 12.846/2013 — sem alteração vigente no texto consolidado) e `dispositivos` (Lei nº 12.965/2014 — lei em vigor com dispositivo alterado no texto consolidado).

| Lei Complementar nº 123/2006 | `parcialmente-alterada` | **Em vigor** (Simples Nacional — Estatuto da ME/EPP): art. 88 — entra em vigor na publicação (DOU 15/12/2006), ressalvado o regime de tributação, em vigor desde **01/07/2007**; sem anotação de revogação na página oficial (cabeçalho só com "Vigência" e vides). Alterações posteriores vistas no texto consolidado, ex.: arts. 1º, IV, 2º, I e III com redacção da Lei Complementar nº 214/2025 (produção de efeitos); art. 87-A incluído pela Lei Complementar nº 147/2014. O art. 89 revoga, a partir de 01/07/2007, as Leis nº 9.317/1996 e 9.841/1999. | 2026-12-20 | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm (arts. 1º–2º, 87-A–89) |
| Lei nº 8.213/1991 | `parcialmente-alterada` | **Em vigor** (Benefícios da Previdência Social): art. 155 — entra em vigor na publicação (DOU 25/07/1991); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: dispositivos incluídos/alterados pelas Leis nº 15.327/2026, 15.363/2026 e 15.415/2026; arts. 7º e 8º revogados pela MP nº 2.216-37/2001 e art. 148 revogado pela Lei nº 9.528/1997. O art. 156 revoga as disposições em contrário. | 2026-12-20 | https://portaldalegislacao.presidencia.gov.br/ccivil_03/leis/l8213compilado.htm (arts. 3º, 7º–8º, 148, 155–156) |

Alcance dos dois registos de 2026-12-20: `dispositivos` (Lei Complementar nº 123/2006 e Lei nº 8.213/1991 — leis em vigor com dispositivos alterados/incluídos/revogados no texto consolidado).

| Lei nº 8.742/1993 | `parcialmente-alterada` | **Em vigor** (LOAS — Assistência Social): art. 41 — entra em vigor na data da publicação (DOU 08/12/1993); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: arts. 2º, 3º e 6º com redacção da Lei nº 12.435/2011 (Suas); art. 40-A incluído pela Lei nº 13.014/2014; art. 40-B com redacção da Lei nº 15.077/2024. O art. 42 revoga as disposições em contrário. | 2026-12-21 | https://www.planalto.gov.br/ccivil_03/leis/l8742compilado.htm (arts. 2º–3º, 6º, 40-A–42) |
| Lei nº 9.394/1996 | `parcialmente-alterada` | **Em vigor** (LDB — Diretrizes e Bases da Educação): art. 91 — entra em vigor na data da publicação (DOU 23/12/1996); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: art. 3º, VIII com redacção da Lei nº 14.644/2023; art. 4º, I com redacção da Lei nº 12.796/2013 e inciso XIII incluído pela Lei nº 15.276/2025; art. 90-A incluído pela Lei nº 14.644/2023. O art. 92 revoga disposições das Leis nº 4.024/1961, 5.540/1968, 5.692/1971 e 7.044/1982, entre outras. | 2026-12-21 | https://www.planalto.gov.br/ccivil_03/leis/l9394compilado.htm (arts. 3º–4º, 90-A–92) |

Alcance dos dois registos de 2026-12-21: `dispositivos` (Lei nº 8.742/1993 e Lei nº 9.394/1996 — leis em vigor com dispositivos alterados/incluídos no texto compilado).

| Lei nº 10.741/2003 | `parcialmente-alterada` | **Em vigor** (Estatuto da Pessoa Idosa): art. 118 — entra em vigor decorridos 90 dias da publicação (DOU 03/10/2003 → em vigor desde **01/01/2004**; caput do art. 36 desde 01/01/2004); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: arts. 1º–4º, 7º, 10–15 com redacção da Lei nº 14.423/2022 (Estatuto do Idoso → Estatuto da Pessoa Idosa); art. 3º, § 1º, IX incluído pela Lei nº 11.765/2008; § 2º incluído pela Lei nº 13.466/2017. | 2026-12-22 | https://www.planalto.gov.br/ccivil_03/leis/2003/l10.741.htm (arts. 1º–4º, 7º, 118) |
| Lei nº 7.347/1985 | `parcialmente-alterada` | **Em vigor** (Ação Civil Pública): art. 22 (renumerado pela Lei nº 8.078/1990) — entra em vigor na data da publicação (DOU 25/07/1985); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: art. 1º com redacção da Lei nº 12.529/2011 e incisos VII/VIII incluídos pelas Leis nº 12.966/2014 e 13.004/2014; art. 5º com redacção da Lei nº 11.448/2007; art. 16 com redacção da Lei nº 9.494/1997. O art. 23 revoga as disposições em contrário. | 2026-12-22 | https://www.planalto.gov.br/ccivil_03/leis/l7347compilada.htm (arts. 1º, 5º, 16, 22–23) |

Alcance dos dois registos de 2026-12-22: `dispositivos` (Lei nº 10.741/2003 e Lei nº 7.347/1985 — leis em vigor com dispositivos alterados/incluídos no texto consolidado/compilado).

| Lei nº 13.146/2015 | `parcialmente-alterada` | **Em vigor** (LBI — Lei Brasileira de Inclusão da Pessoa com Deficiência): art. 127 — entra em vigor após decorridos 180 dias da publicação oficial (DOU 07/07/2015 → em vigor desde **03/01/2016**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 2º, § 3º incluído pela Lei nº 14.724/2023; art. 2º-A incluído pela Lei nº 14.624/2023; art. 3º, XV incluído pela Lei nº 15.249/2025. | 2026-12-23 | http://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm (arts. 2º–3º, 124–127) |
| Lei nº 12.850/2013 | `parcialmente-alterada` | **Em vigor** (Organizações Criminosas): art. 27 — entra em vigor após decorridos 45 dias da publicação oficial (DOU 05/08/2013, Edição extra → em vigor desde **19/09/2013**); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto consolidado, ex.: art. 1º, § 2º, II com redacção da Lei nº 13.260/2016; arts. 2º, §§ 8º–9º e 3º-A a 3º-C incluídos pela Lei nº 13.964/2019; art. 2º, § 1º com redacção da Lei nº 15.245/2025. O art. 26 revoga a Lei nº 9.034/1995. | 2026-12-23 | https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/lei/l12850.htm (arts. 1º–3º-C, 26–27) |

Alcance dos dois registos de 2026-12-23: `dispositivos` (Lei nº 13.146/2015 e Lei nº 12.850/2013 — leis em vigor com dispositivos alterados/incluídos no texto consolidado).

| Lei nº 8.987/1995 | `parcialmente-alterada` | **Em vigor** (Concessões e permissões de serviços públicos): art. 46 — entra em vigor na data da publicação (texto republicado no DOU de 14/02/1995); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: art. 2º, II–III com redacção da Lei nº 14.133/2021; art. 6º, § 4º incluído pela Lei nº 14.015/2020; art. 7º-A incluído pela Lei nº 9.791/1999. O art. 47 revoga as disposições em contrário. | 2026-12-24 | https://www.planalto.gov.br/ccivil_03/leis/l8987compilada.htm (arts. 2º, 6º–7º-A, 46–47) |
| Lei nº 13.303/2016 | `parcialmente-alterada` | **Em vigor** (Estatuto das Estatais — empresa pública e sociedade de economia mista): art. 97 — entra em vigor na data da publicação (DOU 01/07/2016); sem anotação de revogação na página oficial. Alteração posterior vista no texto consolidado, ex.: art. 8º, X incluído pela Lei nº 15.177/2025. O art. 96 revoga o § 2º do art. 15 da Lei nº 3.890-A/1961 e os arts. 67–68 da Lei nº 9.478/1997. | 2026-12-24 | https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13303.htm (arts. 1º, 8º, 96–97) |

Alcance dos dois registos de 2026-12-24: `dispositivos` (Lei nº 8.987/1995 e Lei nº 13.303/2016 — leis em vigor com dispositivos alterados/incluídos no texto compilado/consolidado).

| Lei nº 11.079/2004 | `parcialmente-alterada` | **Em vigor** (PPP — Parcerias Público-Privadas): art. 30 — entra em vigor na data da publicação (lei de 30/12/2004); sem anotação de revogação na página oficial. Alterações posteriores vistas no texto compilado, ex.: parágrafo único do art. 1º com redacção da Lei nº 13.137/2015; art. 2º, § 4º, I com redacção da Lei nº 13.529/2017 (valor mínimo R$ 10 milhões); art. 5º-A incluído pela Lei nº 13.097/2015; art. 28 com redacção da Lei nº 12.766/2012. | 2026-12-25 | https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11079compilado.htm (arts. 1º–2º, 5º-A, 28, 30) |
| Lei nº 13.964/2019 | `em-vigor` | **Em vigor** (Pacote Anticrime — aperfeiçoa a legislação penal e processual penal, lei alteradora): art. 20 — entra em vigor após decorridos 30 dias da publicação oficial (DOU 24/12/2019, Edição extra → em vigor desde **23/01/2020**); sem anotação de revogação na página oficial. Partes vetadas promulgadas em 29/04/2021 (arts. 2º, 3º, 4º, 7º e 18), constando do texto oficial. | 2026-12-25 | https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2019/lei/l13964.htm (arts. 1º, 20 e promulgação das partes vetadas) |

Alcance dos dois registos de 2026-12-25: `dispositivos` (Lei nº 11.079/2004 — lei em vigor com dispositivos alterados/incluídos no texto compilado) e `total` (Lei nº 13.964/2019 — lei alteradora em vigor, sem alteração posterior vista no texto oficial).

## Fila de verificação (prioridade — pares antigo/novo primeiro)

Verificar primeiro os pares em que uma lei nova regula a mesma matéria
que uma antiga do catálogo (é onde o risco de material desactualizado é
maior), e depois as restantes por ordem de procura em concursos:

1. ~~Lei nº 8.666/1993 ↔ Lei nº 14.133/2021 (licitações)~~ — **verificado 2026-12-05** (ver registos acima).
2. ~~Lei nº 5.869/1973 (CPC/1973) ↔ Lei nº 13.105/2015 (CPC)~~ — **verificado 2026-12-06** (ver registos acima).
3. ~~Lei nº 8.429/1992 ↔ Lei nº 14.230/2021 (improbidade)~~ — **verificado 2026-12-07** (8.429 em vigor, parcialmente alterada; 14.230 em vigor).
4. ~~Lei nº 10.520/2002 (pregão) frente à Lei nº 14.133/2021~~ — **verificado 2026-12-05** (revogada 30/12/2023, mesmo fundamento).
5. Restantes do catálogo do INDICE, por frequência em provas. — **em curso**: 2026-12-08 verificados Lei nº 10.406/2002 (Código Civil) e Decreto-Lei nº 2.848/1940 (Código Penal), ambos `parcialmente-alterada` (em vigor, com alterações); 2026-12-09 verificados Lei nº 8.112/1990 (`parcialmente-alterada`, em vigor) e Lei nº 9.784/1999 (`em-vigor`); 2026-12-10 verificados Lei nº 9.099/1995 (Juizados Especiais) e Lei nº 8.069/1990 (ECA), ambas `parcialmente-alterada` (em vigor, com alterações); 2026-12-11 verificados Lei nº 8.078/1990 (CDC) e Decreto-Lei nº 3.689/1941 (CPP), ambos `parcialmente-alterada` (em vigor, com alterações). 2026-12-12 verificados Lei nº 11.340/2006 (Maria da Penha) e Lei nº 12.016/2009 (Mandado de Segurança), ambas `parcialmente-alterada` (em vigor, com alterações); 2026-12-13 verificados Lei nº 7.210/1984 (Execução Penal) e Lei nº 9.605/1998 (Crimes Ambientais), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-14 verificados Lei nº 8.072/1990 (Crimes Hediondos) e Lei nº 9.503/1997 (Código de Trânsito Brasileiro), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-15 verificados Lei nº 11.343/2006 (Lei de Drogas) e Lei nº 10.826/2003 (Estatuto do Desarmamento), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-16 verificados Decreto-Lei nº 5.452/1943 (CLT) e Lei nº 5.172/1966 (CTN), ambos `parcialmente-alterada` (em vigor, com alterações). 2026-12-17 verificados Lei Complementar nº 101/2000 (LRF) e Lei nº 13.709/2018 (LGPD), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-18 verificados Lei nº 13.869/2019 (Abuso de Autoridade) e Lei nº 12.527/2011 (LAI), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-19 verificados Lei nº 12.846/2013 (Anticorrupção, `em-vigor`) e Lei nº 12.965/2014 (Marco Civil da Internet, `parcialmente-alterada`); 2026-12-20 verificados Lei Complementar nº 123/2006 (Simples Nacional) e Lei nº 8.213/1991 (Benefícios da Previdência Social), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-21 verificados Lei nº 8.742/1993 (LOAS) e Lei nº 9.394/1996 (LDB), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-22 verificados Lei nº 10.741/2003 (Estatuto da Pessoa Idosa) e Lei nº 7.347/1985 (Ação Civil Pública), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-23 verificados Lei nº 13.146/2015 (LBI) e Lei nº 12.850/2013 (Organizações Criminosas), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-24 verificados Lei nº 8.987/1995 (Concessões e permissões de serviços públicos) e Lei nº 13.303/2016 (Estatuto das Estatais), ambas `parcialmente-alterada` (em vigor, com alterações). 2026-12-25 verificados Lei nº 11.079/2004 (PPP — Parcerias Público-Privadas, `parcialmente-alterada`) e Lei nº 13.964/2019 (Pacote Anticrime, `em-vigor`). Próximos por frequência: Lei nº 9.613/1998 (Lavagem de Dinheiro) e Lei nº 10.257/2001 (Estatuto da Cidade).

Cada verificação concluída actualiza o registo desta lei e sai da
fila. O trabalho é incremental, como a biblioteca fitness: nunca se
afirma o estado de uma lei que ainda está na fila.
