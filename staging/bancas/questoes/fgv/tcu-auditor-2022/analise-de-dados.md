# Análise de Dados — TCU — Auditor Federal de Controle Externo 2022 (questões reais)

Fonte: TCU 2022 (FGV), Auditor Federal de Controle Externo, caderno único Tipo 1 e gabarito definitivo — `tcu-auditor-2022.md`, `tcu-auditor-2022-gabarito.md`.

## Q2022-58 — TCU — Auditor Federal de Controle Externo 2022 (questão 58)

Considere que é preciso atualizar os dados da tabela **T** a partir dos dados da tabela **TX**, ambas definidas anteriormente. A consolidação é feita por meio da alteração na tabela **T** a partir de registros de **TX**. O comando SQL utilizado nessa atualização é exibido a seguir.

``` update T set caracteristica = (select max(caracteristica) x from TX tx where tx.sequencia = t.sequencia and not (tx.caracteristica is null)) where ( exists (select * from TX tx and ( t.caracteristica is null or t.caracteristica < (select max(caracteristica) x from TX tx))

O número de registros da tabela **T** afetados pela execução do comando SQL acima é:

(A) z ero;
(B) t rês;
(C) q uatro;
(D) s eis;
(E) n ove.

**Gabarito: C** · Fonte: tcu-auditor-2022.md

## Q2022-59 — TCU — Auditor Federal de Controle Externo 2022 (questão 59)

Supondo que a coluna _sequencia_ da tabela **T**, anteriormente definida, deveria conter números inteiros em sequência contínua, seria preciso descobrir os intervalos de valores faltantes. Um valor é considerado faltante quando a) é um número inteiro _n_ entre o menor e o maior valor da tabela, tal que _n_ não esteja presente na tabela, ou b) é um número presente na tabela **T**, com valor nulo na coluna _caracteristica_.

|inicio|fim|faltantes| |---|---|---| |`3 `|`3 `|`1 `| |`5 `|`5 `|`1 `| |`7 `|`9 `|`3 `| |`11`|`11`|`1 `|

O comando SQL que produz o resultado acima, a partir da instância inicialmente definida para a tabela **T**, é:

(A) `s` `elect t1.sequencia 'inicio', t2.sequencia 'fim',` ``` t2.sequencia - t1.sequencia -1 faltantes from T t1, T t2 where t1.sequencia < t2.sequencia and t1.sequencia <> t2.sequencia -1 and not exists (select * from T t3 where t3.sequencia > t1.sequencia and t3.sequencia < t2.sequencia)
(B) `s` `elect t1.sequencia +1 'inicio',` ``` t2.sequencia -1 'fim', from T t1, T t2 and t1.caracteristica is not null and (not exists (select * from T t3 and t3.caracteristica is not null))
(C) `s` `elect t1.sequencia +1 'inicio',` ``` t2.sequencia -1 'fim', from T t1, T t2 and (not exists (select * from T t3 and t3.caracteristica is not null) or exists (select * from T t3 and t3.caracteristica is null))
(D) `s` `elect t1.sequencia +1 'inicio',` ``` t2.sequencia -1 'fim', from T t1, T t2 and exists (select * from T t3
(E) `s` `elect t1.sequencia +1 'inicio',` ``` t2.sequencia -1 'fim', from T t1, T t2 and not exists (select * from T t3

**Gabarito: B** · Fonte: tcu-auditor-2022.md

## Q2022-60 — TCU — Auditor Federal de Controle Externo 2022 (questão 60)

Analise os cinco comandos SQL exibidos abaixo, utilizando a tabela **DUAL** apresentada anteriormente. (1) select * from dual where x = null (2) select * from dual where x <> null (3) select * from dual where x > 10 (4) select * from dual where not x > 10 union select * from dual where x <= 10 Se os resultados desses comandos fossem separados em grupos homogêneos, de modo que em cada grupo todos sejam idênticos e distintos dos elementos dos demais grupos, haveria:

(A) a penas um grupo;
(B) a penas dois grupos;
(C) a penas três grupos;
(D) a penas quatro grupos;
(E) c inco grupos.

**Gabarito: A** · Fonte: tcu-auditor-2022.md

## Q2022-61 — TCU — Auditor Federal de Controle Externo 2022 (questão 61)

Considere o código Python a seguir.

``` def xpto(S): for k in range(0,len(S)): if k%2 == 0: yield(S[k]);

S=[1,2,3,4,5,6] for x in xpto(S[::-1]): print (x)

```

A execução desse código na IDLE Shell produz, na ordem e exclusivamente, os números:

(A) 6, 1
(B) 5, 3, 1
(C) 6, 4, 2
(D) 1, 3, 5
(E) 2, 4, 6

**Gabarito: C** · Fonte: tcu-auditor-2022.md

## Q2022-62 — TCU — Auditor Federal de Controle Externo 2022 (questão 62)

Natasha, uma cientista de dados, está trabalhando com um conjunto de dados sobre carros para fazer um modelo preditivo para uma companhia de seguros. A primeira versão do modelo utiliza apenas informações básicas sobre os carros: a marca e a cor. Como esses dados são categóricos, Natasha faz um préprocessamento usando a biblioteca _scikit-learn_. Em um ambiente interativo, ela executa os comandos a seguir.

``` >>> from sklearn.preprocessing import OneHotEncoder >>> enc = OneHotEncoder() >>> X = [['Toyota', 'vermelho'], ['Toyota', 'verde'], ['BMW', 'vermelho']]

>>> enc.fit(X) >>> enc.get_feature_names() array(['x0_BMW', 'x0_Toyota', 'x1_verde', 'x1_vermelho'], dtype=object)

>>> X_prime = enc.transform(X).toarray() >>> X_prime array([[0., 1., 0., 1.], [0., 1., 1., 0.], [1., 0., 0., 1.]])

```

Para contar o número de carros da marca Toyota no conjunto de dados, obtendo corretamente o resultado 2, Natasha pode usar a seguinte linha de código:

(A) `l` `en([i for i in X if i == 'Toyota'])`
(B) `l` `en([i for i in X_prime if i[0] == 1])`
(C) `s` `um([i for i in X if 'Toyota' in i])`
(D) `s` `um(X_prime)[1]`
(E) `s` `um(X_prime[:,0])`

ATENÇÃO! Para as duas questões a seguir, considere uma tabela relacional **R**, com atributos W, X, Y, Z, e o conjunto de dependências funcionais identificadas para esses atributos.

X  Y X  Z Z  X Z  W

**Gabarito: D** · Fonte: tcu-auditor-2022.md

## Q2022-63 — TCU — Auditor Federal de Controle Externo 2022 (questão 63)

Analise o conjunto de dependências funcionais inferidas abaixo a partir do conjunto de atributos e dependências funcionais presentes na tabela **R**, como descrita anteriormente.

(1) X  Y Z W

(4) X Y Z W  X Y

À luz dos axiomas da teoria de projeto de bancos de dados aplicáveis nesse caso, é correto concluir que, dentre essas dependências inferidas:

(A) s omente 2 é válida;
(B) s omente 1, 2 e 5 são válidas;
(C) s omente 1, 2, 3 e 4 são válidas;
(D) s omente 2, 3, 4 e 5 são válidas;
(E) t odas são válidas.

**Gabarito: C** · Fonte: tcu-auditor-2022.md

## Q2022-64 — TCU — Auditor Federal de Controle Externo 2022 (questão 64)

Com referência à tabela **R**, definida anteriormente, considere o esboço de um comando SQL para a criação da tabela.

``` create table R ( X int not null, Y int not null, W int not null, Z int not null, constraint … )

De acordo com as dependências funcionais de **R**, e com a Forma Normal de Boyce-Codd, a definição correta das chaves (por meio de _constraints_ ) aplicáveis e necessárias para essa tabela deveria ser:

(A) `c` `onstraint c1 unique (X)` ``` constraint c2 unique (Z) ```
(B) `constraint c1 unique (X, Z)`
(C) `c` `onstraint c1 unique (X, Y, W)`
(D) `c` `onstraint c1 unique (X, Y, Z)`
(E) `c` `onstraint c1 unique (X)` ``` constraint c2 unique (Y) constraint c3 unique (Z)

**Gabarito: A** · Fonte: tcu-auditor-2022.md

## Q2022-65 — TCU — Auditor Federal de Controle Externo 2022 (questão 65)

Um analista do TCU recebe o conjunto de dados com covariáveis e a classe a que cada amostra pertence na tabela a seguir.

|X 1|X 2|Classe| |---|---|---| |0|1|A| |0|2|B| |1|0|A| |1|-1|B| |2|2|B| |1|2|A| |-1|1|B| |2|3|A|

Esse analista gostaria de prever a classe dos pontos (1,1), (0,0) e (-1,2) usando o algoritmo de k-vizinhos mais próximos com k=3 e usando a distância euclidiana usual. Suas classes previstas são, respectivamente:

(A) A, B, A;
(B) B, A, A;
(C) A, B, B;
(D) A, A, B;
(E) A, A, A.

**Gabarito: D** · Fonte: tcu-auditor-2022.md

## Q2022-66 — TCU — Auditor Federal de Controle Externo 2022 (questão 66)

Em um problema de classificação é entregue ao cientista de dados um par de covariáveis, (x1, x2), para cada uma das quatro observações a seguir: (6,4), (2,8), (10,6) e (5,2). A variável resposta observada nessa amostra foi “Sim”, “Não”, “Sim”, “Não”, respectivamente. A partição que apresenta o menor erro de classificação quando feita na raiz (primeiro nível) de uma árvore de decisão é:

(A) x 1 > 2 (“Sim”) e x1 ≤ 2 (“Não”);
(B) x 1 > 5 (“Sim”) e x1 ≤ 5 (“Não”);
(C) x 2 > 3 (“Sim”) e x2 ≤ 3 (“Não”);
(D) x 2 > 6 (“Sim”) e x2 ≤ 6 (“Não”);
(E) x 1 > 1 (“Sim”) e x1 ≤ 1 (“Não”).

**Gabarito: B** · Fonte: tcu-auditor-2022.md

## Q2022-67 — TCU — Auditor Federal de Controle Externo 2022 (questão 67)

Seja uma rede neural com camada de entrada com dimensão dois que recebe dados (x1, x2). Essa rede aplica pesos w1 em x1, w2 em x2 e adiciona um viés w0. A função de ativação é dada pela função sinal s(z) = +1, se z ≥ 0, e s(z) = -1, se z < 0. Essa rede não tem nenhuma camada oculta e será utilizada para classificar observações em y=+1 ou y=-1. Para pesos w1 = 2, w2 = 3 e viés w0 = 1, a região de classificação é uma reta que passa nos pontos:

(A) ( x1 = -1/2, x2 = 0) e (x1 = 0, x2 = -1/3) e classifica como -1 os pontos acima da reta;
(B) ( x1 = 1/2, x2 = 0) e (x1 = 0, x2 = 1/3) e classifica como +1 os pontos acima da reta;
(C) ( x1 = -1/2, x2 = 0) e (x1 = 0, x2 = -1/3) e classifica como +1 os pontos acima da reta;
(D) ( x1 = -1/2, x2 = 0) e (x1 = 0, x2 = 1/3) e classifica como +1 os pontos acima da reta;
(E) ( x1 = 1/2, x2 = 0) e (x1 = 0, x2 = -1/3) e classifica como -1 os pontos acima da reta.

**Gabarito: C** · Fonte: tcu-auditor-2022.md

## Q2022-68 — TCU — Auditor Federal de Controle Externo 2022 (questão 68)

Um analista de dados deseja criar um modelo para classificação de documentos em duas categorias: sigilosos e públicos. À sua disposição, existe um conjunto de dados com N documentos, dos quais uma fração α deles é sigilosa. O analista quer escolher uma fração β dos N documentos para pertencer ao conjunto de teste. O objetivo é garantir que cada uma das classes (documentos sigilosos e públicos) seja responsável, em média, por ao menos 10% do total de documentos. Essa restrição precisa ser válida tanto no conjunto de treino quanto no conjunto de teste. Um par (α,β) que satisfaz as restrições do analista é:

(A) α = 20% e β = 70%;
(B) α = 30% e β = 80%;
(C) α = 40% e β = 60%;
(D) α = 60% e β = 80%;
(E) α = 70% e β = 20%.

**Gabarito: C** · Fonte: tcu-auditor-2022.md

## Q2022-69 — TCU — Auditor Federal de Controle Externo 2022 (questão 69)

Um analista do TCU gostaria de aplicar um modelo de Latent Dirichlet Allocation (LDA) em um conjunto de textos. A alternativa que melhor descreve o resultado do modelo é:

(A) u ma lista de tópicos, cada um com um título diferente;
(B) u ma lista das palavras mais importantes no conjunto de documentos;
(C) c ada documento é classificado em somente um tópico, onde cada tópico é formado por uma lista de palavras;
(D) c ada documento possui uma distribuição de probabilidade de pertencer a algum dos tópicos, onde cada tópico é formado por uma lista de palavras e cada palavra pertence a somente um tópico;
(E) c ada documento possui uma distribuição de probabilidade de por uma distribuição de probabilidade sobre todas as palavras presentes nos documentos.

**Gabarito: E** · Fonte: tcu-auditor-2022.md

## Q2022-70 — TCU — Auditor Federal de Controle Externo 2022 (questão 70)

A tabela presente no código em R abaixo apresenta a quantidade de processos analisados por três analistas (denotados por A1, A2 e A3) em diferentes anos.

dados = tibble::tibble(Analista=c(“A1”, “A1”, “A1”, “A2”, “A2”, “A3”, “A3”, “A3”), Ano=c(2018,2019,2020,2019,2020,2018,2019,2020), Processos=c(10,15,20,25,20,8,7,12))

Um programador roda o código abaixo em R.

tidyr::pivot_wider(data=dados, names_from=”Analista”, values_from=”Processos”)

Os valores esperados na primeira linha do objeto resultante do comando acima são:

(A) 2 018, 10, NA, 8;
(B) A 1, 10, 15, 20;
(C) A 1, 2018, 10;
(D) 2 018, 18;
(E) A 2, 2019, 25.

**Gabarito: A** · Fonte: tcu-auditor-2022.md

## Q2022-71 — TCU — Auditor Federal de Controle Externo 2022 (questão 71)

Considere os documentos A e B a seguir. A = “Há pessoas que choram por saber que as rosas têm espinho” B = “Há outras que sorriem por saber que os espinhos têm rosas” A submatriz da matriz de TF-IDF desses dois documentos correspondente aos termos “Rosas”, “Choram” e “Sorriem”, nessa ordem, é:

(A) [
(B) [
(C) [
(D) [
(E) [

];

**Gabarito: C** · Fonte: tcu-auditor-2022.md

## Q2022-72 — TCU — Auditor Federal de Controle Externo 2022 (questão 72)

A universidade YEDU implantou um sistema ERP ( _Enterprise_ _Resource Planning_ ) no final da década de 1990. Ao longo dos anos, foram feitas diversas customizações para atender novas demandas de negócio. Após um tempo, tornou-se evidente uma disparidade de dados na YEDU. Um mesmo aluno era visto em até seis sistemas. Para agravar ainda mais essa disparidade, os nomes e os atributos dos alunos foram preenchidos com diversos erros de digitação em cada sistema. Os sistemas de BI não possuíam recursos para mostrar uma visão única de cada aluno. A alta administração da YEDU decidiu então implementar um programa de Gestão e Governança de Dados. Para resolver o problema de repetições de dados de alunos na YEDU, o CDO ( _Chief Data Officer_ ) definiu corretamente a seguinte abordagem:

(A) i mplantar uma plataforma de gestão de dados mestre, possibilitando a elaboração de uma base única de alunos a partir das informações mais representativas disponíveis em cada sistema, base única que servirá como uma nova fonte de dados aos sistemas de BI;
(B) i mplantar uma plataforma de gestão de dados de referência,
(C) i mplantar uma plataforma de gestão de dados mestre, cada sistema, base única que será usada para atualizar informações com falhas de digitação nos sistemas de origem;
(D) i mplantar uma plataforma de pareamento de dados estruturados, possibilitando a elaboração de uma base única de alunos a partir das informações mais representativas disponíveis em cada sistema, base única que será usada para atualizar informações com falhas de digitação nos sistemas de origem;
(E) i mplantar uma plataforma de pareamento de dados não de origem.

**Gabarito: ANULADA** (questão anulada no gabarito definitivo — fora da geração) · Fonte: tcu-auditor-2022.md

## Q2022-73 — TCU — Auditor Federal de Controle Externo 2022 (questão 73)

Conjuntos de dados identificados de pessoas são úteis em pesquisas, ao mesmo tempo que são motivo de preocupação em relação à privacidade das pessoas naturais envolvidas. A classificação de atributos identificadores ajuda a priorizar atividades de desidentificação para alavancar a pesquisa sob a observância da LGPD. São exemplos: a) de identificadores explícitos, b) de identificadores sensíveis e c) de _quasi_ identificadores:

(A) a ) CNH – Carteira Nacional de Habilitação, b) número do telefone celular e c) endereço;
(B) a ) CPF – Cadastro de Pessoas Físicas, b) quadro clínico e c) gênero;
(C) a ) RG – Registro Geral, b) escolha política e c) registro de doença rara;
(D) a ) data de nascimento, b) endereço de e-mail e c) endereço;
(E) a ) CPF – Cadastro de Pessoas Físicas, b) município de residência e c) time de futebol preferido.

**Gabarito: B** · Fonte: tcu-auditor-2022.md

## Q2022-74 — TCU — Auditor Federal de Controle Externo 2022 (questão 74)

Uma organização está implementando um sistema de busca de informações interno, e a equipe de desenvolvimento resolveu avaliar diferentes modelos de linguagem vetoriais que ajudariam a conectar melhor documentos e consultas em departamentos que usam terminologias distintas em áreas de negócio que se sobrepõem. Um dos analistas ressaltou que seria interessante guardar os vetores de todo o vocabulário do modelo em um cache, de forma a aumentar a eficiência de acesso e reduzir certos custos de implantação. Das alternativas abaixo, aquela que lista apenas os modelos compatíveis com essa estratégia de caching é:

(A) T F-IDF, BERT;
(B) W ord2Vec, BERT, GPT-2;
(C) G loVe, GPT-2;
(D) W ord2Vec, GloVe;
(E) G PT-2, BERT.

**Gabarito: D** · Fonte: tcu-auditor-2022.md

## Q2022-75 — TCU — Auditor Federal de Controle Externo 2022 (questão 75)

Durante o treinamento de uma rede neural artificial para classificação de imagens, foi observado o comportamento descrito pelo gráfico abaixo, que mostra a evolução do erro conforme o número de iterações.

O classificador em questão foi treinado em um conjunto de dados particionado ( _holdout_ ) em 60%/30%/10% (treinamento/validação/ teste). Entretanto, os especialistas envolvidos consideraram modelo obtido insatisfatório após analisarem o gráfico. Considerando essas informações, duas técnicas que poderiam ser utilizadas para contornar o problema encontrado são:

(A) P arada precoce, Minimização de Entropia Cruzada;
(B) V alidação cruzada, _Dropout_;
(C) S obreamostragem, Gradiente Descendente Estocástico;
(D) _D_ _ropout_, Parada em convergência;
(E) M inimização de Entropia Cruzada, Validação cruzada.

**Gabarito: B** · Fonte: tcu-auditor-2022.md
