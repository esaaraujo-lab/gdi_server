# Tecnologia da Informação — SEFAZ-PE Auditor 2022 (questões reais)

Fonte: provas convertidas `sefazpe-auditor-2022-p1.md` (Conhecimentos Gerais) e `sefazpe-auditor-2022-p2.md` (Conhecimentos Específicos) + gabaritos oficiais FCC Tipo gabarito 1 (liteparse, chave completa 80/80 em cada parte), em `bancas-db/provas/fcc-concursos/`.

### Q2022-61 — SEFAZ-PE Auditor 2022 (questão 61)

O Registro C170 da EFD-ICMS/IPI (Sped-Fiscal) tem por objetivo

A) registrar a entrada ou saída de produtos ou outras situações que envolvam a emissão dos documentos fiscais e deve ser gerado para cada documento fiscal código 01, 1B, 04, 55 e 65 (saída).
B) identificar os dados contidos no campo Informações Complementares da Nota Fiscal, como informações relacionadas com documentos fiscais, processos, cupons fiscais, documentos de arrecadação e locais de entrega ou coleta.
C) informar detalhes das operações de importação que estejam sendo documentadas pela Nota Fiscal escriturada no registro C100, quando o campo IND_OPER for igual a "0" (zero), indicando a operação de entrada.
D) discriminar os itens da Nota Fiscal (mercadorias e/ou serviços constantes em notas conjugadas), inclusive em operações de entrada de mercadorias acompanhadas de Nota Fiscal Eletrônica (NF-e) de emissão de terceiros.
E) prestar informações complementares constantes da Nota Fiscal Eletrônica (NF-e) quando das operações interestaduais destinadas a consumidor final não contribuinte do ICMS.

**Gabarito: D** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-63 — SEFAZ-PE Auditor 2022 (questão 63)

O _layout_ do Registro E210 da EFD-ICMS/IPI (Sped-Fiscal) tem por objetivo

A) informar valores relativos à apuração do ICMS de substituição tributária, mesmo nos casos de períodos sem movimento.
B) identificar todos os transportadores e seus documentos fiscais emitidos durante o transporte multimodal.
C) representar a escrituração dos documentos fiscais totalizados por Código da Situação Tributária (CST), Código Fiscal de Operação e Prestação (CFOP) e Alíquota de ICMS.
D) informar detalhes das operações de importação, que estejam sendo documentadas de forma consolidada no registro
E) informar alterações ocorridas na descrição do produto ou quando ocorrer alteração na codificação do produto, desde que não o descaracterize ou haja modificação que o identifique como sendo novo produto.

**Gabarito: A** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-64 — SEFAZ-PE Auditor 2022 (questão 64)

O bloco E do arquivo da EFD-ICMS/IPI, segundo o Guia Prático EFD-ICMS/IPI, versão 3.1.0, trata de dados relativos

A) ao inventário físico.
B) à escrituração e à apuração do ISS.
C) à apuração do ICMS e do IPI.
D) ao controle do Crédito de ICMS do Ativo Permanente (CIAP).
E) ao controle da Produção e do Estoque.

**Gabarito: C** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-65 — SEFAZ-PE Auditor 2022 (questão 65)

De acordo com o Manual de Orientação do Contribuinte referente à NF-e, versão 7.0, os seguintes campos compõem a Chave Natural da NF-e: UF, CNPJ ou CPF do emitente,

A) nome do emitente, data da emissão e número da NF-e.
B) nome e endereço do emitente, CNPJ ou CPF do destinatário e nome do destinatário.
C) data da emissão, série da NF-e, forma de emissão, chave de acesso e tipo da emissão.
D) nome e endereço do emitente, data e tipo da emissão.
E) série e número da NF-e, modelo do documento fiscal eletrônico e ambiente de autorização. Instruções: Para responder às questões 66 e 67, considere a tabela abaixo, criada em um banco de dados relacional aberto e em condições ideais. CREATE TABLE nfe ( Numero_NFe VARCHAR(9) NOT NULL, Modelo_NFe VARCHAR(2) NULL, Serie_NFe VARCHAR(3) NULL, codigo_UF VARCHAR(2) NULL, ano_Emissao VARCHAR(2) NULL, mes_Emissao VARCHAR(2) NULL, CNPJ_Emitente VARCHAR(14) NULL, Codigo_Chave VARCHAR(8) NULL, Digito_Chave VARCHAR(1) NULL, PRIMARY KEY (Numero_NFe));

**Gabarito: E** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-66 — SEFAZ-PE Auditor 2022 (questão 66)

Para inserir um registro com valores de teste na tabela nfe, utiliza-se a instrução SQL:

A) INSERT INTO nfe VALUES('123456789','55','1','RJ','22','10','15145076000106','87654321','6');
B) APPEND TO nfe VALUES('123456789','55','1','RJ','22','10','15145076000106','87654321','6');
C) INSERT INTO nfe('123456789','55','1','RJ','22','10','15145076000106','87654321','6');
D) INSERT TO nfe VALUES('123456789','55','1','RJ','22','10','15145076000106','87654321','6');
E) ADD INTO nfe('123456789','55','1','RJ','22','10','15145076000106','87654321','6');

**Gabarito: A** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-67 — SEFAZ-PE Auditor 2022 (questão 67)

Para selecionar na tabela nfe todas as notas fiscais eletrônicas cujo conteúdo do campo codigo_UF inicie pela letra S e tenha qualquer letra na sequência, utiliza-se a instrução SQL: SELECT * FROM nfe WHERE

A) codigo_UF CONTAINS 'S*';
B) codigo_UF LIKE 'S%';
C) codigo_UF LIKE 'S*';
D) codigo_UF = 'S%';
E) codigo_UF LIKE '%S';

**Gabarito: B** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-68 — SEFAZ-PE Auditor 2022 (questão 68)

O Manual de Orientação do Contribuinte referente à NF-e, versão 7.0, informa que a especificação do documento XML da NF-e é a recomendação W3C para XML 1.0, disponível em www.w3.org/TR/REC-xml, e que a codificação dos caracteres utilizada deve ser

A) ISO-8859-1.
B) UTF-8.
C) PT-BR.
D) EN-Default.
E) ACS-II.

**Gabarito: B** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-69 — SEFAZ-PE Auditor 2022 (questão 69)

Segundo o Manual de Orientação do Contribuinte referente à NF-e, versão 7.0, o certificado digital utilizado no Sistema Nota Fiscal eletrônica deverá ser do tipo A1 ou A3. O certificado do tipo A3

A) é armazenado no computador ou no smartphone.
B) tem validade máxima de até 1 ano.
C) é armazenado em cartão, token criptográfico ou diretamente na nuvem.
D) é conhecido como carimbo de tempo, por atestar a data e a hora em que um documento digital foi emitido.
E) é utilizado para criptografar documentos, mas não pode ser utilizado para assinatura digital.

**Gabarito: C** · Fonte: sefazpe-auditor-2022-p1.md

### Q2022-70 — SEFAZ-PE Auditor 2022 (questão 70)

De acordo com o _framework_ de gerenciamento de serviços ITIL V4, as quatro dimensões que devem ser consideradas para garantir uma abordagem holística ao gerenciamento de serviços são:

A) gestão de pessoas, gestão da tecnologia, gestão financeira e gestão de conhecimento.
B) planejamento, execução, controle e melhoria contínua.
C) análise de negócio, gestão de pessoas, gestão de conhecimento e melhoria contínua.
D) gerenciamento de estratégia, gerenciamento de portfólio, gerenciamento de arquitetura e gerenciamento financeiro de
E) organizações e pessoas, informação e tecnologia, parceiros e fornecedores e fluxos de valor e processos.

**Gabarito: E** · Fonte: sefazpe-auditor-2022-p1.md

