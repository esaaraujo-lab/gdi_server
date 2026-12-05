# Skills de Questões — questões reais de prova, por disciplina e assunto

Alimentadas pelas provas convertidas em `../provas/`. Estrutura:

    questoes/<banca>/<exame-ou-concurso>/<disciplina>.md

Cada ficheiro de disciplina tem secções por **assunto** e, dentro de
cada assunto, as questões reais no formato:

    ### Q<edição>-<nº> — <exame> <edição> (questão <nº>)
    <enunciado>
    A) ...  B) ...  C) ...  D) ...  E) ...
    **Gabarito: X** · Fonte: <ficheiro da prova convertida>

Regras:
- Só entram questões com **gabarito confirmado** no gabarito oficial
  convertido; sem gabarito, a questão fica de fora (nunca se inventa).
- A Meggy, ao gerar questões, mistura estas reais com as extraídas do
  material da aula; as reais levam a marca de proveniência no banco.
- Questões anuladas no gabarito definitivo são marcadas ANULADA e não
  entram na geração.

## Explicações completas (ordem do Elton 2026-12-05)

Toda a questão da base (real ou gerada) carrega, além do gabarito:

- **Porque a certa está certa** — a explicação do acerto.
- **Porque cada errada está errada** — uma linha por alternativa errada,
  dizendo o erro concreto (conceito trocado, excepção ignorada, prazo
  errado, pegadinha da banca). O aluno tem de saber porque acertou E
  porque errou.

Formato por questão:

    **Gabarito: X**
    **Porque a X está certa:** …
    **Porque as outras estão erradas:** A — … · B — … · C — … · D — …

## Alimentação cruzada (ordem do Elton 2026-12-05)

As questões alimentam os outros materiais da mesma aula/assunto:
- os **resumos** ganham os pontos que as questões mais cobram;
- as **pílulas** nascem dos erros mais frequentes (as alternativas
  erradas mais escolhidas viram pílulas de correção);
- os **mapas mentais** ganham ramos dos assuntos que as questões
  revelam fracos.
E o inverso: resumos, pílulas e mapas alimentam a geração de questões
novas. É um circuito único, não produtos isolados.
