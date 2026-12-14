# Editais — ÍNDICE do ramo

Editais convertidos para MD e **extraídos de forma estruturada**, para a
Meggy gerar planos de estudo sem depender do PDF oficial estar no ar.
Ordem do Elton 2026-12-06: cada edital entra com o **tipo**, os **cargos**
e o **conteúdo programático específico de cada cargo**.

## Estrutura (ramificado pelo que a Meggy precisa)

```
editais/
  INDICE.md                  ← este ficheiro (roteamento + registo)
  <banca>/<concurso>-<ano>/
    edital.md                ← cartão do edital (≤15 linhas)
    <cargo>.md               ← conteúdo programático DESSE cargo
```

- **Cartão (`edital.md`, ≤15 linhas):** tipo (concurso / exame profissional
  / vestibular), órgão, banca, concurso e edição/ano, nº de vagas quando o
  edital o traz, datas-chave (inscrições, prova), fonte oficial (URL) e a
  lista de cargos com link para o ficheiro de cada um.
- **Conteúdo por cargo (`<cargo>.md`):** as disciplinas e os tópicos do
  anexo do edital, **só desse cargo**, tal como o edital os lista — é
  disto que o plano nasce. Ficheiros ≤ ~40 KB; conteúdo maior fatia-se
  (`<cargo>-1.md`, `<cargo>-2.md`…) e o cartão liga as fatias.
- Vestibular: "cargos" lê-se cursos/áreas quando o edital os distingue;
  senão um único ficheiro com a grelha de disciplinas da prova.

## Como a Meggy lê (geração de planos)

1. Identifica o concurso/exame → abre o `edital.md` (tipo, datas, cargos).
2. Abre o ficheiro **do cargo do aluno** → disciplinas + tópicos do plano.
3. Cruza com o perfil da banca (pesos e incidência) — regra do plano que
   já vive no INDICE master da base. Disciplina fora do edital NUNCA entra.

## Registo

| Edital | Tipo | Banca | Ficheiros | Estado |
|---|---|---|---|---|
| 48º Exame de Ordem Unificado | exame profissional | FGV | `fgv/oab-48-2026/edital.md` + `conteudo.md` | semeado 2026-12-06 |
| _(a varredura diária alimenta este ramo)_ | | | | |

## A vigiar — editais iminentes, ainda por publicar (verificado 2026-12-14)

Nenhum destes editais foi publicado até hoje — só entram no ramo quando
o documento oficial sair (nunca por notícia de previsão). Fontes das
previsões: blogue Gran Cursos / Qconcursos Folha / Monster Concursos.
Novidades da verificação de 2026-12-10: contrato ANPD–Cebraspe assinado
em 01/12/2026, provas previstas para 18/04/2027; no Bacen, as 20 vagas de
Procurador terão edital separado do de Auditor/Técnico.
Novidade 2026-12-11: a ANPD mantém 18/12/2026 e as 50 vagas deverão
repartir-se por especialidades, ainda por definir no edital (fala-se em
quatro). Verificação 2026-12-12: nenhum edital novo publicado — ANPD
continua previsto para 18/12/2026 (Cebraspe contratado, 50 vagas,
provas 18/04/2027). Verificação 2026-12-13: sem alteração — edital
da ANPD ainda não publicado, previsão mantida para 18/12/2026.
Verificação 2026-12-14: sem alteração — edital da ANPD ainda não
publicado (fontes de concursos consultadas nesta ronda mantêm a
previsão de 18/12/2026, Cebraspe, 50 vagas).

| Concurso | Banca | Previsão de publicação | Vagas |
|---|---|---|---|
| ANPD — Especialista em Regulação de Proteção de Dados | Cebraspe | **18/12/2026** | 50 imediatas + até 150 CR |
| Bacen — Auditor e Técnico | FGV | até **30/12/2026** | 100 Auditor + 50 Técnico |
| Receita Federal — Auditor-Fiscal e Analista-Tributário | FGV | dez/2026 (limite 03/01/2027) | 30 + 116 |
| SEDF — professores | Quadrix | dez/2026 | 2.650 imediatas + 7.954 CR |
| Ebserh — vários cargos | FGV | dez/2026 | por confirmar no edital |
