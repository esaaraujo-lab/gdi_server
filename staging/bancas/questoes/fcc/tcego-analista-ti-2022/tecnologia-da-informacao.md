# Tecnologia da Informação — TCE-GO Analista TI 2022 (questões reais)

Fonte: prova convertida `tcego-analista-ti-2022.md` + gabarito oficial FCC (Tipo gabarito 1 (caderno D04, Tipo 001)), em `bancas-db/provas/`.

### Q2022-71 — TCE-GO Analista TI 2022 (questão 71)

Em um computador de alta performance um analista necessita de uma interface PCIe para conectar placas gráficas (GPUs) à placa-mãe do computador, cujo desempenho ( _data transfer rate_ ) deve ser de 32 GT/s, ou seja, 32 bilhões de transferências ( _giga-transfers_ ) por segundo. Nesse caso, terá que utilizar PCIe geração

A) 5.0
B) 6.0
C) 4.0
D) 3.0
E) 7.0

**Gabarito: A** · Fonte: tcego-analista-ti-2022.md

### Q2022-72 — TCE-GO Analista TI 2022 (questão 72)

Em um modelo de banco de dados há 2 entidades: Gestor e Gasto. Em um levantamento preliminar um analista identificou para a entidade Gestor os atributos idGestor e nomeGestor e para a entidade Gasto os atributos idGasto, descricaoGasto e valorGasto. Considerando que 1 gestor pode realizar muitos gastos diferentes e que um determinado gasto identificado só pode ter sido realizado por um gestor, a cardinalidade entre as entidades Gestor e Gasto é de 1:n. Nesse caso,

A) se idGasto for chave primária na entidade Gasto, deverá aparecer como chave estrangeira na entidade Gestor.
B) será necessário criar uma entidade associativa entre Gestor e Gasto, que terá como chave primária composta idGasto
C) se idGestor for chave primária na entidade Gestor, deverá aparecer como chave estrangeira na entidade Gasto.
D) idGasto deverá aparecer como chave estrangeira na entidade Gestor e idGestor como chave estrangeira na entidade
E) nomeGestor é o atributo mais apropriado para ser chave primária na entidade Gestor.

**Gabarito: C** · Fonte: tcego-analista-ti-2022.md

### Q2022-73 — TCE-GO Analista TI 2022 (questão 73)

Em um banco de dados Oracle aberto e em condições ideais há um conjunto de _triggers_ que não são mais necessários e o administrador do banco de dado deseja atribuir ao usuário analista - privilégio para que ele possa eliminar _triggers_ em qualquer esquema. Para atribuir tal privilégio, o administrador deve utilizar a instrução

A) GRANT DELETE ALL TRIGGER TO analista.
B) GRANT DELETE ANY TRIGGER TO USER analista.
C) GRANT DROP ALL TRIGGER FOR analista.
D) GRANT KILL ANY TRIGGER TO ROLE analista.
E) GRANT DROP ANY TRIGGER TO analista.

**Gabarito: E** · Fonte: tcego-analista-ti-2022.md

### Q2022-75 — TCE-GO Analista TI 2022 (questão 75)

Uma organização deseja descobrir os pontos fortes e fracos em seus processos com base nas melhores práticas do CMMI 2.0. Dentre os métodos de avaliação disponíveis, se optar por se submeter à avaliação _Sustainment_, deverá saber que

A) é mais lenta que as demais, pois todo o escopo da organização é avaliado.
B) tem validade de 3 anos e segue os mesmos padrões de versões anteriores do CMMI.
C) é um tipo de diagnóstico inicial dos processos, sem validade oficial, que pode ajudar a organização a entender seus pontos
D) só pode ser realizada se a organização tiver passado por uma avaliação _Benchmark_ previamente.
E) tem validade de apenas um ano e o escopo da avaliação engloba todos os processos da organização.

**Gabarito: D** · Fonte: tcego-analista-ti-2022.md

### Q2022-76 — TCE-GO Analista TI 2022 (questão 76)

Um analista deseja mostrar na forma de diagrama: I. A interação dos usuários com o sistema, a partir da observação dos requisitos funcionais. II. O fluxo de execução das ações de uma operação em um programa, de forma semelhante a um fluxograma. Utilizando a UML 2.5, deverá utilizar respectivamente, para I e II, os diagramas de

A) Classe e de Sequência.
B) Caso de Uso e de Atividades.
C) Componentes e de Atividades.
D) Implantação e de Colaboração.
E) Caso de Uso e de Sequência.

**Gabarito: B** · Fonte: tcego-analista-ti-2022.md

### Q2022-77 — TCE-GO Analista TI 2022 (questão 77)

Considere a estrutura de repetição abaixo, escrita na linguagem de programação Java. String[] estados = {"Goiás", "Paraná", "Rio de Janeiro", "São Paulo"}; - <sup>**I**</sup>  <sup>{</sup> System.out.println(i); } Para que sejam exibidos os nomes dos estados contidos na _array_ estados, a lacuna **I** deve se corretamente preenchida com a instrução

A) for (String[] i : estados)
B) for (int i = 0; i<= estados.length; i++)
C) for (Object i; estados )
D) for (String i : estados)
E) for (int i = 1; i<= estados.length; i++)

**Gabarito: D** · Fonte: tcego-analista-ti-2022.md

### Q2022-78 — TCE-GO Analista TI 2022 (questão 78)

Considere o formulário HTML e a função JavaScript abaixo. <form method="post"> <label for="n">Usuário:</label> <input type="text" name="user" size="30" id="n"> <label for="s">Senha:</label> <input type="password" name="senha" size="30" id="s"> <input type="button" value="Entrar"  <sup>**I**</sup>  </form> <script> function verificar(u, s) { } </script> Para que ao clicar no botão a função verificar seja chamada, passando o conteúdo dos campos user e senha como parâmetros, a lacuna **I** deverá ser preenchida corretamente com

A) onclick="verificar(user.value, senha.value)"
B) onEvent("click")="verificar(user, senha)"
C) onclick="verificar(this.user, this.senha)"
D) onclick="verificar(user, senha)"
E) onEvent("click")="call verificar(user.value, senha.value)"

**Gabarito: A** · Fonte: tcego-analista-ti-2022.md

### Q2022-79 — TCE-GO Analista TI 2022 (questão 79)

Considere o bloco de código PHP abaixo. <?php $a = 122; $b = "TCE-GO"; echo "Concurso ". $a + 3; ?> Ao executar o código em um ambiente PHP em condições ideais será exibido na página somente:

A) uma mensagem de erro
B) 3
C) Concurso 125
D) 125
E) Concurso 1223

**Gabarito: B** · Fonte: tcego-analista-ti-2022.md

### Q2022-80 — TCE-GO Analista TI 2022 (questão 80)

Para otimizar o carregamento de imagens em uma página _web,_ um analista converteu todas as imagens dos formatos PNG e JPEG para um formato criado pelo Google que reduz a imagem ao menor tamanho possível, usando uma taxa de compressão mais alta, mas mantendo a qualidade. Trata-se, portanto, do formato

A) BMP
B) WebP
C) WGIF
D) WebM
E) RAW

**Gabarito: B** · Fonte: tcego-analista-ti-2022.md

### Q2022-81 — TCE-GO Analista TI 2022 (questão 81)

Um analista de segurança da informação está avaliando a melhor opção de certificado digital para o TCE-GO, que ateste quando um documento eletrônico foi emitido, a data e a hora que o documento passou a existir. Com base nessa característica, o certificado que o analista deve adquirir é o

A) A1
B) A3
C) S1
D) S3
E) T3

**Gabarito: E** · Fonte: tcego-analista-ti-2022.md

### Q2022-82 — TCE-GO Analista TI 2022 (questão 82)

Ao verificar a configuração do _firewall_ no Windows Server 2019, um analista verificou que as portas TCP 445 e 139 estavam bloqueadas. O bloqueio dessas portas fará com que

A) - servidor não tenha o horário sincronizado com o servidor NTP de referência, impactando no horário dos computadores da rede local.
B) os clientes da rede não possam acessar pastas compartilhadas no servidor e outros serviços de rede com base no protocolo SMB.
C) os clientes da rede não consigam acessar _sites_ baseados em https e realizar chamadas de procedimento (RPC) para o
D) os clientes da rede não consigam adquirir endereços IPs IPv4 e IPv6 por meio do protocolo DHCP do servidor.
E) - servidor não possa autenticar os clientes da rede por meio dos protocolos RADIUS e TACACs.

**Gabarito: B** · Fonte: tcego-analista-ti-2022.md

### Q2022-85 — TCE-GO Analista TI 2022 (questão 85)

Durante o processo de solução de problema em um determinado serviço Linux, o administrador da rede executou o comando _systemctl reload cups.service._ Acerca do comando executado e do _daemon_ de inicialização invocado, avalie as seguintes afirmativas e a relação proposta entre elas. I. O _daemon_ de inicialização que está sendo invocado é o _Sysvinit_. II. O comando executado tem como objetivo reinicializar o serviço do servidor de impressão. A respeito dessas afirmativas, é correto afirmar que

A) a primeira proposição está incorreta e a segunda, correta.
B) a primeira proposição está correta e a segunda, incorreta.
C) as duas proposições estão incorretas.
D) as duas proposições são corretas e a segunda é uma justificativa correta da primeira.
E) as duas proposições são corretas, mas a segunda não é uma justificativa correta da primeira.

**Gabarito: C** · Fonte: tcego-analista-ti-2022.md

### Q2022-86 — TCE-GO Analista TI 2022 (questão 86)

Um usuário criou um arquivo nomeado texto1.txt contendo um script. Ao tentar executá-lo no terminal do GNU/Linux, ele percebeu que o arquivo não tinha permissão de execução. Para que seja possível a leitura, gravação e execução do script apenas pelo proprietário do arquivo, o usuário deve executar o comando chmod

A) 050 texto1.txt
B) 400 texto1.txt
C) 230 texto1.txt
D) 700 texto1.txt
E) 073 texto1.txt

**Gabarito: D** · Fonte: tcego-analista-ti-2022.md

### Q2022-87 — TCE-GO Analista TI 2022 (questão 87)

Para uma determinada rede wireless foram especificados os seguintes requisitos de segurança: 1. A implantação do padrão 802.1x com servidor RADIUS para controlar o acesso de usuários. 2. O mecanismo de autenticação EAP com base em certificado digital do cliente e da rede. Considerando esses requisitos, a alternativa que descreve, correta e respectivamente, o padrão de segurança e autenticação wireless capaz de atender às especificações da implantação é

A) WEP e EAP-MD-5.
B) WPA-Personal e EAP-LEAP.
C) WPA2-Enterprise e EAP-TLS.
D) WPA3-Personal e EAP-SIM.
E) WPA4- Enterprise e EAP-FAST.

**Gabarito: C** · Fonte: tcego-analista-ti-2022.md

### Q2022-88 — TCE-GO Analista TI 2022 (questão 88)

A arquitetura IPv6 introduz a técnica conhecida como SLAAC. A esse respeito, considere as seguintes afirmativas e a relação proposta entre elas: I. NÃO existe atribuição de endereços do tipo _stateful_ na arquitetura IPv6. II. A técnica SLAAC permite a autoconfiguração do endereço IPv6 global. A respeito dessas afirmativas,

A) as duas proposições estão incorretas.
B) a primeira proposição está correta e a segunda, incorreta.
C) a primeira proposição está incorreta e a segunda, correta.
D) as duas proposições estão corretas e a segunda é uma justificativa correta da primeira.
E) as duas proposições estão corretas, mas a segunda não é uma justificativa correta da primeira.

**Gabarito: C** · Fonte: tcego-analista-ti-2022.md

### Q2022-89 — TCE-GO Analista TI 2022 (questão 89)

A transmissão de dados em redes de longa distância (WAN) pode ser subdividida em duas grandes técnicas: a comutação por circuito e a comutação por pacote. Com relação a essas técnicas, considere: I. Na comutação por circuito, o cliente inicia o processo de _handshake_ triplo ativando as _flags_ SYN e ACK. II. Na comutação por circuito, os pacotes são transportados através de um único caminho entre a origem e o destino. III. Na comutação por pacote, ocorre a reserva de largura de banda entre a origem e o destino durante o processo de estabelecimento de conexão. IV. Na comutação por pacote, os dispositivos intermediários como os roteadores utilizam as informações contidas nos cabeçalhos para determinar o caminho entre a origem e o destino. Está correto o que se afirma APENAS em

A) I e II.
B) II e IV.
C) II e III.
D) I, II e III.
E) II, III e IV.

**Gabarito: B** · Fonte: tcego-analista-ti-2022.md

### Q2022-90 — TCE-GO Analista TI 2022 (questão 90)

Um analista do TCE-GO precisa adicionar mais um segmento de rede para acomodar o novo setor de segurança da informação. Hipoteticamente, a rede do TCE-GO foi criada com base no endereço de rede 172.20.0.0 /16. A partir desse endereço, o analista decidiu alocar o endereço de sub-rede 172.20.10.128 /26 para o novo setor. Com base no endereço da sub-rede, o número de _hosts_ válidos e o _broadcast_ serão, respectivamente,

A) 254 e 172.20.10.255
B) 30 e 172.20.10.168
C) 126 e 172.20.10.255
D) 14 e 172.20.10.159
E) 62 e 172.20.10.191

**Gabarito: E** · Fonte: tcego-analista-ti-2022.md

### Q2022-91 — TCE-GO Analista TI 2022 (questão 91)

Na Estrutura Analítica dos Riscos (EAR), o PMBOK 6 <sup>a</sup> Edição define, na EAR Nível 1, categorias de riscos tais como: risco técnico, risco de gerenciamento, risco comercial e risco externo. São, correta e respectivamente, pertinentes a essas categorias na EAR Nível 2,

A) a definição do escopo, a estabilidade do cliente, a comunicação e as parcerias.
B) a definição dos requisitos, os recursos, a aquisição interna e a regulamentação.
C) a comunicação, as estimativas, a organização e - meio ambiente.
D) a subcontratação, - gerenciamento de portfólio, a concorrência e a legislação.
E) - gerenciamento de projetos, o gerenciamento de operações, os recursos e as instalações.

**Gabarito: B** · Fonte: tcego-analista-ti-2022.md

### Q2022-92 — TCE-GO Analista TI 2022 (questão 92)

No PMBOK 6 <sup>a</sup> Edição, a realização do controle integrado de mudanças, o gerenciamento da qualidade e a aquisição de recursos são, correta e respectivamente, processos de

A) gestão de mudanças; execução; gerenciamento de aquisições.
B) planejamento; monitoramento e controle; execução.
C) iniciação; monitoramento e controle; gerenciamento de recursos.
D) monitoramento e controle; execução; execução.
E) planejamento; execução; gerenciamento.

**Gabarito: D** · Fonte: tcego-analista-ti-2022.md

### Q2022-93 — TCE-GO Analista TI 2022 (questão 93)

Os objetivos de gestão do COBIT 2019 estão agrupados em domínios. O domínio que tem foco no monitoramento do desempenho e na conformidade da TI com objetivos de controles internos e requisitos externos é o

A) _Monitor, Plan and Organize_ (MPO).
B) _Plan, Do and Act_ (PDC).
C) _Align, Plan and Organize_ (APO).
D) _Performance, Evaluation and Analyze_ (PEA).
E) _Monitor, Evaluate and Assess_ (MEA).

**Gabarito: E** · Fonte: tcego-analista-ti-2022.md

### Q2022-94 — TCE-GO Analista TI 2022 (questão 94)

Na métrica de análise de pontos por função, a identificação das funções de dados ALI e AIE

A) representam funcionalidades fornecidas ao usuário a fim de atender às suas necessidades de persistência de dados internos e externos à aplicação.
B) são classificadas como entradas externas, saídas externas e consultas de interesse do usuário.
C) representam os requisitos funcionais e não funcionais da aplicação, sejam ou não de interesse direto do usuário.
D) são classificadas como entradas externas, saídas externas e consultas de interesse ou não do usuário.
E) são as funcionalidades somente de entrada, de interesse do usuário ou quaisquer requisitos não funcionais que não necessitem ser persistidos.

**Gabarito: A** · Fonte: tcego-analista-ti-2022.md

### Q2022-95 — TCE-GO Analista TI 2022 (questão 95)

Na ITIL v4, as quatro dimensões especificadas são: Informação e tecnologia; Organizações e pessoas;

A) Infraestrutura e suporte; Gestão de clientes.
B) Fluxos de valor e processos; Suporte técnico e serviços.
C) Infraestrutura e suporte; Atendimento a clientes.
D) Fluxos de valor e processos; Parceiros e fornecedores.
E) Suporte técnico e serviços; Parceiros e fornecedores.

**Gabarito: D** · Fonte: tcego-analista-ti-2022.md

### Q2022-96 — TCE-GO Analista TI 2022 (questão 96)

Ferramentas generalistas de auditoria são _softwares_ que podem processar, simular, analisar amostras, gerar dados estatísticos, sumarizar, apontar duplicidade, entre outras. Algumas características do uso desse tipo de ferramenta são: I. Processamento de diversos arquivos ao mesmo tempo. II. Processamento de vários tipos de arquivos desde que no mesmo formato. III. Possibilidade de integração sistêmica com vários tipos de _softwares_ e _hardwares_. IV. Processamento das aplicações envolvendo a gravação de dados em separado para serem analisados em ambientes distintos, fazendo com que todas as aplicações possam ser executadas em ambiente _online_. São corretas as características indicadas APENAS nos itens

A) I e II.
B) II e III.
C) I e III.
D) II, III e IV.
E) III e IV.

**Gabarito: C** · Fonte: tcego-analista-ti-2022.md

### Q2022-97 — TCE-GO Analista TI 2022 (questão 97)

A auditoria de conformidade conduzida no setor público envolve três partes distintas, que são:

A) a parte responsável, o auditor e o usuário previsto.
B) - auditor, o sistema e o programa de auditoria.
C) - planejamento do teste, a definição da amostragem e o usuário previsto.
D) - plano de testes, o chefe do departamento auditado e o auditor chefe.
E) a programação, a execução da auditoria e o relatório aprovado.

**Gabarito: A** · Fonte: tcego-analista-ti-2022.md

### Q2022-98 — TCE-GO Analista TI 2022 (questão 98)

Considere os tipos de amostragem de auditoria. I. Usada quando se pretende tirar conclusões sobre a população inteira, testando uma amostra dos itens selecionados a partir dela. Nessa amostragem, o risco deve ser reduzido a um nível aceitavelmente baixo o que pode exigir aplicação de técnicas estatísticas. II. É um procedimento seletivo realizado como um processo deliberado e sistemático, para identificar os fatores de variação no objeto. O auditor pode selecionar a amostra com base nas características de indivíduos, grupos, atividades, processos ou na entidade auditada como um todo. Os itens I e II são, correta e respectivamente, correspondentes aos tipos de amostragem

A) especializada e técnica.
B) quantitativa e qualitativa.
C) qualitativa e quantitativa.
D) cooperativa e especializada.
E) cooperativa e qualitativa.

**Gabarito: B** · Fonte: tcego-analista-ti-2022.md

### Q2022-99 — TCE-GO Analista TI 2022 (questão 99)

A Lei ~~n~~ <sup>o</sup> 8.666/1993, em seu Art. 22, define que são modalidades de licitação: concorrência, tomada de preços,

A) leilão, pregão e compra direta.
B) pregão, pregão reverso e chamada de fornecedores.
C) leilão, concurso e convite.
D) carta-convite, compra direta e pregão.
E) compra-reversa, carta-convite e concurso.

**Gabarito: C** · Fonte: tcego-analista-ti-2022.md

### Q2022-100 — TCE-GO Analista TI 2022 (questão 100)

Na seção que trata da alteração dos contratos, a Lei n <sup>o</sup> 8.666/1993, em seu Art. 65, define, entre outras, que os contratos por ela regidos poderão ser alterados, com as devidas justificativas, em diversos casos, seja pela Administração ou por acordo das partes, visando reestabelecer o equilíbrio econômico-financeiro inicialmente pactuado no contrato. A Lei diz ainda, nesse artigo, que o contratado fica obrigado a aceitar, nas mesmas condições contratuais, os acréscimos ou supressões que se fizerem nas obras, serviços ou compras, até

A) 15% do valor inicial atualizado do contrato, e, no caso particular de reforma de edifício ou de equipamento, até o limite de 25% para os seus acréscimos.
B) 20% do valor inicial atualizado do contrato, e, no caso particular de reforma de edifício ou de equipamento, até o limite de
C) 25% do valor inicial atualizado do contrato, e, no caso particular de reforma de edifício ou de equipamento, até o limite de
D) 25% do valor inicial atualizado do contrato, e, no caso particular de reforma de edifício ou de equipamento, até o limite de
E) 50% do valor inicial atualizado do contrato, e, no caso particular de reforma de edifício ou de equipamento, até o limite de

**Gabarito: C** · Fonte: tcego-analista-ti-2022.md

