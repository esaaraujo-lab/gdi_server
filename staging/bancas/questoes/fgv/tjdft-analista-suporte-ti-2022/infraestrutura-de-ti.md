# Infraestrutura de TI — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questões reais)

Fonte: TJDFT 2022 (FGV), Analista Judiciário — Suporte em Tecnologia da Informação, prova Tipo 1 e gabarito definitivo — `tjdft-analista-suporte-ti-2022.md`, `tjdft-analista-suporte-ti-2022-gabarito.md`.

## Q2022-46 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 46)

Os analistas de Tecnologia da Informação de uma instituição estão planejando modernizar o Centro de Dados da organização. Para isso, estão avaliando os indicadores de disponibilidade de sistemas e componentes, pois os indicadores são importantes para cálculos de desempenho e planejamento da manutenção. Um dos componentes em avaliação possui o tempo médio de operação sem falhas de 500 horas e o tempo médio de reparo é Com base nessas informações, é correto afirmar que:

(A) o MTTF é de 5 horas;
(B) o MTBF é de 100 horas;
(C) o MTBF é de 500 horas;
(D) a disponibilidade do componente é de 90%;
(E) a disponibilidade do componente é de 95%.

**Gabarito: C** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-47 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 47)

O órgão XPTO do Poder Judiciário está implementando tecnologia em nuvem para prover serviços para outros órgãos. Os serviços ofertados consistirão em um ambiente no qual os clientes receberão máquinas virtuais, com suas áreas de armazenamento definidas ( _storage_ ) e as interfaces de rede de acordo com os ambientes (produtivos ou não produtivos), nas quais poderão instalar os sistemas operacionais e suas aplicações para disponibilizarem serviços para seus clientes. De acordo com a NIST SP 800-145, o modelo de serviço de nuvem implementado pelo órgão XPTO é o:

(A) _i_ _nfrastructure as a service;_
(B) _o_ _n-demand self-service;_
(C) _s_ _oftware as a service;_
(D) _p_ _latform as a service;_
(E) _m_ _easured service._

**Gabarito: A** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-48 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 48)

O Centro de Dados (CD) de um órgão público passou por algumas reformas e recebeu o acréscimo de alguns itens à sua infraestrutura para aumentar sua resiliência. Atualmente o CD possui geradores com tanques de combustível externos para reabastecimento, nobreaks e aparelhos de refrigeração redundantes. Apesar dessas redundâncias, os serviços do CD ficam indisponíveis quando há interrupções não planejadas ou falhas graves em seu único sistema de distribuição elétrica. De acordo com os níveis de classificação Tier do Uptime Institute, o CD do órgão público está classificado no tier:

(A) 0;
(B) I;
(C) I I;
(D) I II;
(E) I V.

**Gabarito: C** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-49 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 49)

A equipe de virtualização de um órgão público administra um cluster VMware composto por 6 hosts esx. Nesse cluster há um sistema de missão crítica que requer alto índice de disponibilidade. Para assegurar a disponibilidade desse sistema, a equipe de virtualização criou 2 máquinas virtuais idênticas e configurou-as para estarem sempre hospedadas em hosts esx diferentes. O recurso que assegura a configuração aplicada nas máquinas virtuais é o:

(A) _vCenter high availability;_
(B) _f_ _ault tolerance;_
(C) _cluster DRS;_
(D) _distributed power management;_
(E) _v_ _Motion._

**Gabarito: B** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-50 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 50)

A equipe de banco de dados (BD) necessita implementar em sua infraestrutura própria um _cluster_ de BD com 3 nós (3 servidores físicos), os quais irão compartilhar os mesmos discos, que deverão ser apresentados para os 3 nós como _raw devices_ para criação da base de dados. O protocolo utilizado deverá ser o _Fibre_ _Channel_ (FC) e será utilizado um switch com suporte ao FC para permitir que os nós acessem os discos a eles apresentados. A arquitetura de armazenamento que deve ser utilizada para atender os requisitos de armazenamento para o _cluster_ de BD é o:

(A) R AID 1;
(B) D AS;
(C) N AS;
(D) R AID 6;
(E) S AN.

**Gabarito: E** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-53 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 53)

O analista José gerencia o servidor LServer que executa RHEL ( _Red Hat Enterprise Linux_ ). O servidor LServer possui o sistema de controle de acesso nativo do RHEL, o SELinux ( _Security-Enhanced_ _Linux_ ), habilitado no modo Enforcing. José precisa mapear o usuário local user10 do LServer para um dos usuários SELinux nativos do RHEL de forma que o SELinux restrinja os direitos de acesso do user10 ao mínimo necessário. O user10 prescinde de qualquer acesso como superusuário, mas necessita efetuar login no ambiente gráfico. O acesso à rede do user10 se dá apenas com

- uso de navegadores web. Portanto, José deve mapear user10 para o usuário SELinux _:_

(A) u ser_u;
(B) s taff_u;
(C) s ysadm_u;
(D) s ystem_u;
(E) x guest_u.

**Gabarito: E** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-54 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 54)

A analista Ana precisa implantar o _pod_ LogPod no cluster de Kubernetes KCluster do TJDFT de forma que todos os nós elegíveis do KCluster executem uma cópia do LogPod. Para que o KCluster apresente uma cópia do LogPod em cada nó elegível, de forma automática, Ana deve implantar o LogPod utilizando o recurso do Kubernetes:

(A) R eplicationController;
(B) R eplicaSet;
(C) S tatefulSet;
(D) D aemonSet;
(E) E ndpointSlice.

**Gabarito: D** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-55 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 55)

O analista João administra o domínio Active Directory ad.tj.dft e precisa atribuir novas permissões ao usuário administrador _RaizSD_u_. O usuário _RaizSD_u_ é membro de um grupo protegido do Active Directory. Sendo assim, para que esta alteração de permissões persista ao longo do tempo, João deve adicionar as novas permissões no objeto de ad.tj.dft:

(A) A dminSDHolder;
(B) I IS_IUSRS;
(C) r ootDSE;
(D) K rbtgt;
(E) R eplicator.

**Gabarito: A** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-56 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 56)

A analista Sara modificou alguns arquivos do container _Docker_ TJSiteContainer que se encontra em execução. Para criar uma imagem _Docker_ a partir do estado atual de TJSiteContainer, a fim de persistirem as modificações efetuadas em seus arquivos, Sara deve utilizar o comando:

(A) `d` `ocker create`
(B) `d` `ocker diff`
(C) `d` `ocker export`
(D) `d` `ocker image save`
(E) `d` `ocker commit`

**Gabarito: E** · Fonte: tjdft-analista-suporte-ti-2022.md

## Q2022-57 — TJDFT 2022 — Analista Judiciário (Suporte em Tecnologia da Informação) (questão 57)

O analista Pedro definiu no _Logstash_ do TJDFT um novo pipeline de processamento de dados de nome SPipeline. A saída definida em SPipeline exige que os dados sejam estruturados. No entanto, a entrada definida em SPipeline consiste em um arquivo de texto arbitrário e não estruturado. A fim de estruturar a entrada do SPipeline com o uso de expressões regulares, Pedro deve adicionar ao SPipeline o filtro do _Logstash_ :

(A) d rop;
(B) m utate;
(C) g rok;
(D) c lone;
(E) a ggregate.

**Gabarito: C** · Fonte: tjdft-analista-suporte-ti-2022.md
