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

## Fila de verificação (prioridade — pares antigo/novo primeiro)

Verificar primeiro os pares em que uma lei nova regula a mesma matéria
que uma antiga do catálogo (é onde o risco de material desactualizado é
maior), e depois as restantes por ordem de procura em concursos:

1. Lei nº 8.666/1993 ↔ Lei nº 14.133/2021 (licitações).
2. Lei nº 5.869/1973 (CPC/1973) ↔ Lei nº 13.105/2015 (CPC).
3. Lei nº 8.429/1992 ↔ Lei nº 14.230/2021 (improbidade).
4. Lei nº 10.520/2002 (pregão) frente à Lei nº 14.133/2021.
5. Restantes do catálogo do INDICE, por frequência em provas.

Cada verificação concluída actualiza o registo desta lei e sai da
fila. O trabalho é incremental, como a biblioteca fitness: nunca se
afirma o estado de uma lei que ainda está na fila.
