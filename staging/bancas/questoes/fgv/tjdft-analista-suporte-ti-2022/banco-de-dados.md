# Banco de Dados — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questões reais)

Fonte: TJDFT 2022 (FGV), Analista Judiciário — Suporte em Tecnologia da Informação, prova Tipo 1 e gabarito definitivo — `tjdft-analista-suporte-ti-2022.md`, `tjdft-analista-suporte-ti-2022-gabarito.md`.

## Q2022-26 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 26)

Considere uma tabela relacional com uma coluna, intitulada _Cidade_, que contém as strings “São Paulo”, “Rio de Janeiro”, “Manaus”, “Sao Paulo”, “Manaus”, dispostas uma em cada linha.

A execução dos comandos SQL

``` SELECT Cidade FROM Locations where Cidade COLLATE Latin1_General_CI_AI in ('São Paulo','Rio de Janeiro', 'MANAUS') where Cidade COLLATE Latin1_General_CI_AS where Cidade COLLATE Latin1_General_CS_AI

``` no MS SQL Server produz resultados que, além da linha de títulos, contêm, respectivamente:

(A) 3, 4 e 5 linhas;
(B) 4, 3 e 5 linhas;
(C) 4, 5 e 3 linhas;
(D) 5, 3 e 4 linhas;
(E) 5, 4 e 3 linhas.

**Gabarito: E** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-27 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 27)

No contexto do aplicativo _pg_dump_ no PostgreSQL, analise as afirmativas a seguir. I. O acionamento do _pg_dump_ deve ser feito no servidor onde o PostgreSQL está instalado. II. Na recuperação do backup, o banco de dados não pode existir, uma vez que é totalmente recriado. III. As informações a respeito de _roles_ e _tablespaces_ do banco de dados não são incluídas no backup. Está correto somente o que se afirma em:

(A) I I;
(B) I II;
(C) I e II;
(D) I e III;
(E) I I e III.

**Gabarito: B** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-28 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 28)

No contexto do MySQL, analise as afirmativas a seguir a respeito da carga de dados ( _Bulk Data Loading_ ) para tabelas InnoDB. I. No caso da existência de restrições ( _constraints_ ) do tipo UNIQUE, é possível suspender temporariamente a verificação com o comando _SET unique_checks=1_. II. Tabelas InnoDB utilizam índices clusterizados, o que normalmente torna mais rápida a carga de dados dispostos na mesma ordem da chave primária ( _primary key_ ). III. Na carga de arquivos muito grandes, a _shell_ do MySQL oferece serviços de importação rápida por meio do utilitário util.importTable().

(A) I I;
(B) I II;
(C) I e II;
(D) I e III;
(E) I I e III.

**Gabarito: E** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-29 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 29)

No processamento de transações distribuídas em gerenciadores de bancos de dados, o algoritmo frequentemente empregado para garantir que todos os participantes de uma transação distribuída tenham conhecimento do seu desfecho é conhecido como:

(A) D -commit;
(B) D ynamic Data Exchange;
(C) L iveness;
(D) M ulti-commit;
(E) T wo-phase commit.

**Gabarito: E** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-30 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 30)

No contexto do MySQL 8.x, analise as afirmativas a seguir a respeito da utilização de índices do tipo _FULLTEXT_. I. Índices FULLTEXT podem ser aplicados somente para tabelas InnoDB e MyISAM. II. Consultas baseadas em índices FULLTEXT devem usar a sintaxe _SEARCH(col1, col2,...) FOR(expressão [modificador])_. III. O comando ALTER TABLE não pode ser utilizado para a criação de índices FULLTEXT.

(A) I;
(B) I I;
(C) I e II;
(D) I e III;
(E) I I e III.

**Gabarito: A** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-31 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 31)

No contexto do Oracle, considere o comando a seguir e analise as afirmativas a respeito das consequências desse mesmo comando.

``` create global temporary table temp ( a int not null primary key, b varchar(20) not null );

I. Dados inseridos numa sessão (em inglês, _session_ ) são removidos no fim da sessão. II. Dados inseridos numa sessão podem ser acessados somente pela própria sessão. III. Ao término de uma transação por meio de um comando

_commit_, os dados são automaticamente removidos da tabela. Está correto somente o que se afirma em:

(A) I;
(B) I I;
(C) I e II;
(D) I e III;
(E) I I e III.

**Gabarito: C** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-32 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 32)

No contexto do uso de cursores por meio do Oracle PL/SQL, analise o script a seguir.

``` DECLARE v_CPF pessoa.CPF%type; v_nome pessoa.nome%type; ----------BEGIN OPEN teste; LOOP ----------EXIT WHEN teste %notfound; EXEC sp_inclui_beneficio(v_CPF); END LOOP; CLOSE teste; END;

As linhas que substituem corretamente os trechos tracejados na quarta e na oitava linhas do script acima são, respectivamente:

(A) `C` `URSOR teste is SELECT CPF, nome FROM pessoa;` ``` FETCH teste into v_CPF, v_nome; ```
(B) `DECLARE teste as SELECT CPF, nome FROM pessoa;` ``` READ teste into v_CPF, v_nome; ```
(C) `SET CURSOR teste as SELECT CPF, nome FROM pessoa;` ``` RETRIEVE teste into v_CPF, v_nome; ```
(D) `teste = INPUT (SELECT CPF, nome FROM pessoa);` ``` NEXT teste INTO v_CPF, v_nome; ```
(E) `WITH teste as SELECT CPF, nome FROM pessoa;` ``` GET v_CPF=CPF, v_nome=nome FROM teste;

**Gabarito: A** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-33 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 33)

Lucas é um trader profissional que trabalha em uma corretora de valores. Ele efetua muitas operações durante o período em que a bolsa negocia seus ativos. Após fazer uma revisão em suas operações do dia, não validou, como sendo efetuadas por ele, algumas das operações que obtiveram prejuízo. Lucas, então, entrou em contato com a corretora e esta demonstrou, a partir de registros de auditoria e garantia de identidade, que as operações em questão realmente foram executadas por ele. Para que a corretora prove que foi Lucas quem realmente executou as operações, ela deve fazer uso do conceito de segurança chamado:

(A) c onfidencialidade;
(B) a utenticidade;
(C) i ntegridade;
(D) d isponibilidade;
(E) i rretratabilidade.

**Gabarito: E** · Fonte: tjdft-analista-suporte-ti-2022.md
