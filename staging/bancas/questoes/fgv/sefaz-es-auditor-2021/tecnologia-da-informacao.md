# Tecnologia da Informação — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questões reais)

Fonte: SEFAZ-ES 2021 (FGV), Auditor Fiscal da Receita Estadual, Prova 1 (manhã, 60) e Prova 2 (tarde, 50) Tipo 1 e gabarito definitivo único — `sefaz-es-auditor-2021-manha.md`, `sefaz-es-auditor-2021-tarde.md`, `sefaz-es-auditor-2021-gabarito.md`. Cada caderno mantém a sua numeração.

## Q2021-41 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 41 — Prova 1 (manhã), nº 41 no caderno)

Assinale o _script_ SQL de criação das tabelas **T, R** e **S,** que esteja correto sintaticamente e seja compatível com as respectivas instâncias exibidas anteriormente.

|T|Col2|Col3| |---|---|---| |A|B|C| |10|LPG Participações|S| |20|Serviços & Gerenciamento Remoto|N| |50|Academia Americana|S| |70|Distribuidora São João de Artigos para Festas|S|

|R|Col2|Col3| |---|---|---| |D|E|F|

|S|Col2|Col3| |---|---|---| |G|H|I|

|

(A) create table T(A int not null B varchar(64) ,,| |---|---| ||primary key (A))| ||create table R(D int not null, E datetime,| ||F money,| ||primary key (D))| ||create table S(G int not null, H int, I int,| ||primary key(G,H),| ||foreign key (G) references T(A),| ||foreign key (H) references R(D))| |
(B) create table T(A int not null, B varchar(32),| ||primary key (A))| ||F money,| ||primary key (D))| ||primary key(G),| ||primary key(H),| |
(C) create table T(A int not null, B varchar(64),| ||primary key (A))| ||F money,| ||primary key
(D) | ||primary key(G,H),| ||foreign key (H) references T(A),| ||foreign key (G) references R(D))| |(D)|create table T(A int not null, B varchar(32),| ||primary key (A))| ||F money,| ||primary key (D))| ||primary key(G),| ||primary key(H),| |
(E) create table T(A int not null, B varchar(32),| ||primary key (A))| ||F money,| ||primary key (D))| ||primary key(G,H),| ||foreign key (G) references T(1),| ||foreign key (H) references R(2))|

**Gabarito: ANULADA** (questão anulada no gabarito definitivo — fora da geração) · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-42 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 42 — Prova 1 (manhã), nº 42 no caderno)

Considere a tabela **T** e a execução dos dois comandos SQL a seguir.

SELECT T.* FROM T LEFT JOIN S ON T.A = S.G ORDER BY 2

SELECT T.* FROM T RIGHT JOIN S ON T.A = S.G ORDER BY 2

Sem considerar as linhas de títulos, assinale o número de linhas produzidas por cada comando, na ordem.

(A) Seis/zero.
(B) S eis/seis.
(C) S eis/sete.
(D) S ete/seis.
(E) S ete/sete.

**Gabarito: D** · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-44 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 44 — Prova 1 (manhã), nº 44 no caderno)

Maria está preparando um relatório sobre as empresas de serviços de um município, de modo a identificar e estudar o porte dessas empresas com vistas ao estabelecimento de políticas públicas e previsões de arrecadação. Maria pretende criar nove grupos de empresas, de acordo com os valores de faturamento, e recorreu às técnicas usualmente empregadas em procedimentos de _data mining_ para estabelecer as faixas de valores de cada grupo. Assinale a opção que apresenta a técnica diretamente aplicável a esse tipo de classificação.

(A) A lgoritmos de associação.
(B) Algoritmos de clusterização.
(C) Árvores de decisão.
(D) M odelagem de dados.
(E) R egressão linear.

**Gabarito: B** · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-45 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 45 — Prova 1 (manhã), nº 45 no caderno)

A Lei Geral de Proteção de Dados Pessoais faz distinção entre _dados pessoais_ e _dados pessoais sensíveis_. Assinale um tipo de dado que **_não_** se enquadra na categoria de

(A) C onvicção religiosa.
(B) Dados biométricos.
(C) Data de nascimento.
(D) F iliação a sindicatos.
(E) O rigem étnica.

**Gabarito: C** · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-46 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 46 — Prova 1 (manhã), nº 46 no caderno)

Segundo o Guia Prático EFD-ICMS/IPI, os arquivos digitais devem ser assinados por meio de certificado digital, tipo A1 ou A3. Na tabela de referência a seguir, considere as comparações sobre esses dois tipos.

|Comparação|Característica|A1|A3| |---|---|---|---| |I|Permite a cópia em outros dispositivos|Sim|Não| |II|Validade|12 meses ou mais|12 meses| |III|Senha obrigatória|Não|Sim| |IV|Requer mídias|Não|Sim|

Dessas comparações, estão corretas

(A) I e II, somente.
(B) I, III e IV, somente.
(C) I I, III e IV, somente.
(D) III e IV, somente.
(E) I, II, III e IV.

|(A)|10|12040|12| |---|---|---|---| ||10|12041|12| |(B)|10|12040|12| ||10|12041|12| ||50|1497|12| |(C)|50|215|12| ||70|214|20| |(D)|10|12040|12| ||10|12041|12| ||50|1497|12| ||50|1498|10| |(E)|50|1497|12| ||50|1498|10|

**Gabarito: B** · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-47 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 47 — Prova 1 (manhã), nº 47 no caderno)

No contexto do arquivo XML de uma NF-e, o esquema que rege a estrutura do arquivo estabelece, dentre outras coisas, o conjunto de _tags_ válidas. Assinale a _tag_ XML que pode ser repetida até 990 vezes em uma nota fiscal.

(A) < compra>
(B) < det>
(C) < emit>
(D) < ide>
(E) < Signature>

**Gabarito: B** · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-48 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 48 — Prova 1 (manhã), nº 48 no caderno)

Com referência ao arquivo digital associado à Escrituração Fiscal Digital – EFD ICMS IPI, assinale a lista que expressa corretamente a estrutura de apresentação dos registros.

(A) R egistro 0001 - cabeçalho do arquivo

Blocos A, B, C, D, E, G, H, K - Informações fiscais (dados) Bloco 0 - Outras Informações (dados) Bloco 3 - Controle e encerramento do arquivo (dados) Registro 9000 - encerramento do arquivo
(B) Registro 0000 - abertura do arquivo

Bloco 0 - Identificação e referências (registros de tabelas) Blocos 1, 2, 3, 4, 5, 6, 7, 8 - Informações fiscais (dados)
(C) Registro 0001 - abertura do arquivo

Bloco A - Identificação e referências (registros de tabelas) Blocos B, C, D, E, G, H, K - Informações fiscais (dados) Blocos 1, 2, 3, 4, 5, 6, 7, 8, - Outras Informações (dados)
(D) Registro 0000 - abertura do arquivo
(E) Registro 0000 - abertura do arquivo

Blocos 1, 2, 3, 4, 5, 6, 7 - Informações fiscais (dados)

**Gabarito: D** · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-49 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 49 — Prova 1 (manhã), nº 49 no caderno)

Com relação às validações efetuadas pelos Web Services na transmissão e submissão de arquivos de NF-e, considere o conjunto de regras de validação verificadas quando do recebimento de uma mensagem. Assinale a opção que apresenta o tipo de validação que **_não_** faz parte dessas regras.

(A) Estrutura XML malformada no arquivo.
(B) Número sequencial do item no XML fora de ordem incremental.
(C) Presença de _tags_ inválidas em relação ao Schema XML.
(D) P resença de um valor na _tag_ _cEAN_ preenchido e repetido em diferentes itens no mesmo documento fiscal.
(E) Tamanho de mensagem XML que excede limite estabelecido.

**Gabarito: D** · Fonte: sefaz-es-auditor-2021-manha.md

## Q2021-50 — SEFAZ-ES 2021 — Auditor Fiscal da Receita Estadual (questão 50 — Prova 1 (manhã), nº 50 no caderno)

Sobre as regras do _layout_ de preenchimento de um arquivo de Escrituração Fiscal Digital – EFD ICMS IPI, analise as afirmativas a seguir. I. O caractere "|" (pipe) deve ser utilizado como delimitador de campos. II. Uma data como _12 de Junho de 2021_, por exemplo, deve ser codificada como 12062021. III. Um valor decimal como mil e duzentos reais e cinquenta centavos, por exemplo, deve ser codificado como 1,200.50. IV. Valores que expressam percentuais devem ser seguidos pelo caractere “%”. Está correto o que se afirma em

(A) I e II, somente.
(B) I I e III, somente.
(C) I, II e IV, somente.
(D) II, III e IV, somente.
(E) I, II, III e IV.

**Gabarito: A** · Fonte: sefaz-es-auditor-2021-manha.md
