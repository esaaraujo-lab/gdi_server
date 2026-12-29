#!/usr/bin/env python3
"""Ramifica legislação federal primária (Licitei/leis) por área jurídica.
Iterações: 1 título/ementa forte · 2 palavras-chave amplas · 3 texto inicial/órgão.
Vigência só de VIGENCIA.md; resto nao-verificada. Sem texto integral duplicado."""
import os,re,json,unicodedata,collections,glob
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(ROOT,'.licitei-sparse','federal')
OUT=os.path.join(ROOT,'leis-db','relevantes')
def norm(s):
    s=unicodedata.normalize('NFKD',s.lower()); return ''.join(c for c in s if not unicodedata.combining(c))
# slug, nome, disciplina questoes, doutrina, kw forte, kw ampla
AREAS=[
('constitucional','Direito Constitucional','direito-constitucional','constitucional',
 'emenda constitucional|constituicao federal de 1988|constituicao da republica|direitos fundamentais|habeas corpus|mandado de injuncao|acao direta de inconstitucionalidade|arguicao de descumprimento',
 'constituinte|poder constituinte|estado democratico'),
('processo-civil','Processo Civil','direito-processual-civil','processo-civil',
 'codigo de processo civil|processo civil|juizados especiais civeis|execucao fiscal|mandado de seguranca|acao civil publica|arbitragem|mediacao|conciliacao',
 'processual civil|cumprimento de sentenca|tutela provisoria|recurso especial|agravo de instrumento'),
('civil','Direito Civil','direito-civil','direito-civil',
 'codigo civil|direito civil|responsabilidade civil|contratos|obrigacoes|direitos reais|usucapiao|condominio|locacao|locacoes|fiança|fianca|hipoteca|penhor|registro civil|pessoas juridicas|fundacoes|associacoes|prescricao|decadencia',
 'bem de familia|direito de vizinhanca|posse|propriedade|servidao|superficie|enfiteuse|comodato|mutuo|deposito|mandato|gestao de negocios|enriquecimento sem causa|atos ilicitos|personalidade|capacidade civil|domicilio|bens moveis|bens imoveis'),
('familia-sucessoes','Família e Sucessões','direito-civil','direito-civil',
 'familia|casamento|divorcio|uniao estavel|alimentos|guarda|adocao|filiacao|paternidade|sucessao|heranca|inventario|testamento|regime de bens|estatuto da crianca|crianca e do adolescente|estatuto do idoso|pessoa com deficiencia|inclusao da pessoa',
 'conjuge|companheiro|herdeiro|espolio|partilha|curatela|tutela|interdicao|nome civil|violencia domestica|maria da penha|feminicidio'),
('processo-penal','Processo Penal','direito-processual-penal','processo-penal',
 'codigo de processo penal|processo penal|inquerito|prisao|fianca criminal|habeas|execucao penal|juizados especiais criminais|tribunal do juri|interceptacao telefonica|colaboracao premiada|acordo de nao persecucao',
 'processual penal|denuncia|queixa-crime|sentenca penal|recurso em sentido estrito|apelacao criminal|revisao criminal|custodia|medidas cautelares penais|investigacao criminal|policia judiciaria'),
('penal','Direito Penal','direito-penal','direito-penal',
 'codigo penal|direito penal|crime|crimes|contravencao|contravencoes penais|pena|penas|hediondo|trafico|drogas|lavagem de dinheiro|organizacao criminosa|terrorismo|tortura|abuso de autoridade|improbidade|corrupcao|peculato|concussao|prevaricacao|estelionato|furto|roubo|homicidio|lesao corporal|estupro|porte de arma|armas de fogo|desarmamento',
 'penal|delito|ilicito penal|sancao penal|multa penal|reclusao|detencao|regime fechado|livramento condicional|sursis|prescricao penal|anistia|indulto|graca'),
('tributario','Direito Tributário e Fiscal','direito-tributario','direito-tributario',
 'codigo tributario|tributo|tributario|imposto|taxa|contribuicao de melhoria|icms|ipi|iss|iptu|ipva|irpf|imposto de renda|pis|cofins|csll|simples nacional|reforma tributaria|ibs|cbs|fazenda publica|divida ativa|refis|parcelamento tributario|execucao fiscal',
 'arrecadacao|fisco|contribuinte|obrigacao tributaria|credito tributario|lancamento tributario|isencao fiscal|incentivo fiscal|beneficio fiscal|zona franca|suframa|alfandega|aduaneiro|importacao|exportacao'),
('financeiro-orcamentario','Direito Financeiro e Orçamentário','direito-financeiro',None,
 'direito financeiro|orcamento|lei orcamentaria|plano plurianual|diretrizes orcamentarias|responsabilidade fiscal|financas publicas|tesouro nacional|divida publica|credito suplementar|credito especial|credito extraordinario',
 'orcamentario|despesa publica|receita publica|empenho|dotacao|subvencao|fundo de participacao|transferencias constitucionais'),
('trabalhista','Direito do Trabalho','direito-do-trabalho','direito-do-trabalho',
 'consolidacao das leis do trabalho|clt|trabalhista|trabalho|empregado|empregador|salario|ferias|fgts|fundo de garantia|jornada|hora extra|aviso previo|seguro-desemprego|aprendiz|estagio|terceirizacao|sindicato|greve|negociacao coletiva|acordo coletivo|convencao coletiva',
 'laboral|relacao de emprego|contrato de trabalho|rescisao|verbas rescisorias|adicional noturno|insalubridade|periculosidade|trabalho domestico|trabalho rural|trabalho temporario|teletrabalho|home office'),
('processo-trabalho','Processo do Trabalho','direito-processual-do-trabalho','direito-processual-do-trabalho',
 'processo do trabalho|justica do trabalho|tribunal regional do trabalho|tribunal superior do trabalho|reclamacao trabalhista|dissidio',
 'processual do trabalho|vara do trabalho|execucao trabalhista'),
('previdenciario','Direito Previdenciário e Seguridade','direito-previdenciario','direito-previdenciario',
 'previdencia|previdenciario|seguridade social|aposentadoria|pensao por morte|auxilio-doenca|auxilio por incapacidade|beneficio de prestacao continuada|bpc|loas|inss|regime geral de previdencia|regime proprio|contribuicao previdenciaria|salario-maternidade|salario-familia',
 'segurado|beneficio previdenciario|tempo de contribuicao|carencia|fator previdenciario|assistencia social|bolsa familia|auxilio brasil|suas'),
('administrativo','Direito Administrativo','direito-administrativo','administrativo',
 'administracao publica|servidor publico|servidores publicos|licitacao|licitacoes|contrato administrativo|concessao|permissao|autarquia|fundacao publica|empresa publica|sociedade de economia mista|processo administrativo|ato administrativo|poder de policia|desapropriacao|bens publicos|agencia reguladora|agencias reguladoras|estatuto dos servidores|regime juridico unico|concurso publico|cargo publico|funcao publica|emprego publico',
 'administrativo|administracao federal|ministerio|secretaria|orgao publico|entidade publica|patrimonio publico|servico publico|tarifa|pregao|dispensa de licitacao|inexigibilidade|pregao eletronico|registro de precos|convenio|termo de fomento|organizacao social|oscip|parceria publico-privada|ppp'),
('eleitoral','Direito Eleitoral','direito-eleitoral',None,
 'eleitoral|eleicao|eleicoes|partido politico|partidos politicos|codigo eleitoral|justica eleitoral|tribunal superior eleitoral|fundo partidario|propaganda eleitoral|inelegibilidade|ficha limpa',
 'voto|votacao|urna|candidato|candidatura|coligacao|federacao partidaria|diplomacao|mandato eletivo'),
('empresarial','Direito Empresarial e Societário','direito-empresarial','direito-comercial-e-empresarial',
 'sociedade anonima|sociedades anonimas|sociedade limitada|empresario|empresa|empresarial|comercial|codigo comercial|falencia|recuperacao judicial|recuperacao extrajudicial|titulo de credito|letra de cambio|nota promissoria|cheque|duplicata|registro de empresas|junta comercial|microempresa|empresa de pequeno porte|mei|microempreendedor|cooperativa|franquia|propriedade industrial|patente|marca|registro de marca|direito autoral|software',
 'societario|acionista|capital social|assembleia geral|conselho de administracao|debenture|valores mobiliarios|mercado de capitais|bolsa de valores|cvm|comissao de valores|investimento|fundo de investimento|consorcio|arrendamento mercantil|leasing|factoring|representacao comercial'),
('consumidor','Direito do Consumidor','direito-do-consumidor','direito-do-consumidor',
 'consumidor|codigo de defesa do consumidor|defesa do consumidor|relacao de consumo|fornecedor|produto defeituoso|vicio do produto|publicidade enganosa|clausula abusiva|superendividamento',
 'consumo|procon|preco|rotulagem|informacao ao consumidor|sac|atendimento ao consumidor'),
('imobiliario-registral','Imobiliário, Registral e Urbanístico','direito-civil','direito-civil',
 'registro de imoveis|registros publicos|cartorio|tabelionato|notarial|notario|registrador|incorporacao imobiliaria|loteamento|parcelamento do solo|estatuto da cidade|plano diretor|zoneamento|regularizacao fundiaria|reurb|usucapiao extrajudicial|alienacao fiduciaria|financiamento imobiliario|sistema financeiro da habitacao|sfh|minha casa minha vida|casa verde e amarela',
 'imovel|imobiliario|terreno|lote|edificacao|construcao civil|habitacao|moradia|reforma agraria|assentamento|terra indigena|quilombola|dominio da uniao|terrenos de marinha|enfiteuse|aforamento'),
('ambiental','Direito Ambiental','direito-ambiental','direito-ambiental',
 'meio ambiente|ambiental|florestal|codigo florestal|unidade de conservacao|licenciamento ambiental|impacto ambiental|poluicao|residuos solidos|saneamento|recursos hidricos|bacia hidrografica|fauna|flora|biodiversidade|clima|mudanca climatica|carbono|credito de carbono|mineracao|mineral|petroleo|gas natural|energia eletrica|energia renovavel|biocombustivel',
 'ambiente|ecossistema|preservacao|conservacao ambiental|desmatamento|queimada|aguas|outorga|aneel|anp|ibama|icmbio|ana |agencia nacional de aguas|agencia nacional de energia|agencia nacional do petroleo'),
('financeiro-bancario','Financeiro, Bancário e Seguros','direito-empresarial','direito-comercial-e-empresarial',
 'banco|bancario|sistema financeiro|banco central|instituicao financeira|instituicoes financeiras|credito rural|emprestimo|financiamento|juros|usura|seguro|seguros|previdencia privada|capitalizacao|consorcio|pix|pagamento|arranjo de pagamento|fintech|moeda|real|cambio|divisa',
 'financeiro|monetario|politica monetaria|reserva|deposito|conta corrente|poupanca|caderneta|titulo publico|letra financeira|debenture|fundo garantidor|fgc|susep|superintendencia de seguros'),
('saude','Direito da Saúde','direito-administrativo',None,
 'saude|sus|sistema unico de saude|vigilancia sanitaria|anvisa|medicamento|medicamentos|farmacia|hospital|plano de saude|planos de saude|operadora de plano|saude suplementar|transplante|doacao de orgaos|sangue|hemoderivado|vacina|vacinacao|epidemia|pandemia|doenca|deficiencia|autismo|transtorno do espectro',
 'sanitario|sanitaria|medico|enfermagem|odontologia|psicologia|fisioterapia|nutricao|alimento|alimentos industrializados|rotulagem nutricional|tabaco|cigarro|bebida alcoolica|droga licita'),
('educacao','Direito da Educação','direito-administrativo',None,
 'educacao|ensino|escola|universidade|faculdade|diretrizes e bases da educacao|ldb|fundeb|fundef|merenda escolar|transporte escolar|bolsa de estudo|prouni|fies|enem|vestibular|professor|magisterio|docente|estudante|aluno',
 'educacional|pedagogico|curriculo|alfabetizacao|creche|pre-escola|ensino fundamental|ensino medio|ensino superior|pos-graduacao|pesquisa cientifica|ciencia e tecnologia|inovacao'),
('transito-transporte','Trânsito e Transportes','direito-administrativo',None,
 'transito|codigo de transito|veiculo|habilitacao|carteira nacional de habilitacao|cnh|multa de transito|transporte|rodovia|ferrovia|porto|aeroporto|aviacao|navegacao|marinha mercante|transporte publico|mobilidade urbana',
 'rodoviario|ferroviario|portuario|aeroportuario|aeronautico|maritimo|fluvial|condutor|motorista|motocicleta|onibus|caminhao|pedagio|concessao rodoviaria|antt|antaq|anac|denatran|senatran|contran'),
('militar','Direito Militar e Segurança Pública','direito-penal',None,
 'militar|militares|forcas armadas|exercito|marinha|aeronautica|codigo penal militar|codigo de processo penal militar|estatuto dos militares|policia militar|bombeiro militar|seguranca publica|policia federal|policia civil|guarda municipal|sistema prisional|penitenciaria|presidio',
 'defesa nacional|servico militar|alistamento|reserva militar|pensionista militar|arma|armamento|municao|explosivo|inteligencia|abin|fronteira'),
('internacional','Direito Internacional','direito-internacional',None,
 'internacional|tratado|convencao internacional|acordo internacional|estrangeiro|migracao|imigracao|refugiado|asilo|extradicao|expulsao|deportacao|nacionalidade|naturalizacao|diplomatico|consular|mercosul|onu|organizacao das nacoes unidas|comercio exterior|aduana',
 'externo|exterior|relacoes exteriores|itamaraty|embaixada|consulado|passaporte|visto|fronteirico|cooperacao internacional'),
('agrario','Direito Agrário','direito-civil',None,
 'agrario|estatuto da terra|reforma agraria|assentamento rural|credito rural|agricultura|agropecuaria|produtor rural|trabalhador rural|incra|imovel rural|arrendamento rural|parceria rural|seguro rural|politica agricola',
 'agricola|agro|pecuaria|lavoura|plantacao|colheita|safra|fertilizante|defensivo agricola|agrotoxico|pesticida|semente|muda|irrigacao|cooperativa rural|sindicato rural'),
('digital-dados','Digital, Dados e Telecomunicações','direito-civil',None,
 'internet|marco civil da internet|protecao de dados|dados pessoais|lgpd|privacidade|telecomunicacao|telecomunicacoes|radiodifusao|radio|televisao|imprensa|jornalismo|publicidade|propaganda|comercio eletronico|assinatura eletronica|certificacao digital|inteligencia artificial|crime cibernetico|delito informatico',
 'digital|eletronico|informatica|computador|software|tecnologia da informacao|anatel|espectro|frequencia|telefonia|banda larga|5g|streaming|plataforma digital|rede social'),
]
def ementa(path):
    try: txt=open(path,encoding='utf-8',errors='ignore').read(4000)
    except: return '',''
    lines=[l.strip() for l in txt.splitlines() if l.strip()]
    body=[]
    for l in lines[1:]:
        if re.match(r'^(O PRESIDENTE|Faço saber|O Congresso|Art\. 1)',l): break
        if l.startswith('#') or l.startswith('---'): continue
        body.append(l)
        if len(' '.join(body))>300: break
    return ' '.join(body)[:400], norm(txt[:3000])
# vigência verificada
vig={}
for line in open(os.path.join(ROOT,'leis-db','VIGENCIA.md'),encoding='utf-8'):
    m=re.match(r'\| ((?:Lei|Decreto-Lei|Lei Complementar|LC) nº [\d.]+/\d{4}) \| `([\w-]+)`',line)
    if m: vig[norm(m.group(1)).replace('lc ','lei complementar ').replace('.','')]=m.group(2)
# editais citados
cit=set()
for f in glob.glob(os.path.join(ROOT,'bancas-db','editais','**','*.md'),recursive=True):
    for m in re.finditer(r'(Lei|Decreto-Lei|Lei Complementar) (?:nº )?([\d.]+)/(\d{4})',open(f,encoding='utf-8',errors='ignore').read()):
        cit.add((m.group(2).replace('.',''),m.group(3)))
files=sorted(glob.glob(os.path.join(SRC,'*.md')))
rows=[]; stats=collections.Counter()
for path in files:
    base=os.path.basename(path)[:-3]
    m=re.match(r'br-federal-(.+?)-(\d{4})-(\d{2})-(\d{2})-(.+)$',base)
    if not m: continue
    tipo,ano,_,_,num=m.groups()
    em,txt=ementa(path)
    alvo=norm(em)
    area=None; rodada=0
    for rnd,idx in [(1,4),(2,5)]:
        best=None
        for a in AREAS:
            hits=len(re.findall(a[idx],alvo))
            if hits and (best is None or hits>best[1]): best=(a,hits)
        if best: area,rodada=best[0],rnd; break
    if not area:  # rodada 3: texto inicial
        best=None
        for a in AREAS:
            hits=len(re.findall(a[4],txt))
            if hits and (best is None or hits>best[1]): best=(a,hits)
        if best and best[1]>=2: area,rodada=best[0],3
    if tipo in ('constituicao','emenda-constitucional') or 'constituicao' in base:
        area=[a for a in AREAS if a[0]=='constitucional'][0]; rodada=rodada or 1
    stats[f'rodada{rodada}']+=1
    nome={'lei':'Lei','lei-complementar':'Lei Complementar','decreto-lei':'Decreto-Lei','emenda-constitucional':'Emenda Constitucional','constituicao':'Constituição','lei-delegada':'Lei Delegada','lei-constitucional':'Lei Constitucional'}.get(tipo,tipo)
    chave=norm(f'{nome} nº {num}/{ano}').replace('.','')
    rows.append(dict(slug=base,tipo=tipo,numero=num,ano=ano,ementa=em[:280],
        area=area[0] if area else None,rodada=rodada,
        vigencia=vig.get(chave,'nao-verificada'),
        edital=(num.replace('.','').lstrip('0') or '0',ano) in {(n.lstrip('0') or '0',a) for n,a in cit} or (num,ano) in cit,
        fonte=f'https://github.com/Licitei/leis/blob/main/federal/{base}.md'))

# rodada 4: herda área da lei alterada citada na ementa (iterar até estabilizar)
bykey={(r['numero'].lstrip('0'),r['ano']):r for r in rows}
for _ in range(5):
    mudou=0
    for r in rows:
        if r['area']: continue
        for m in re.finditer(r'[Ll]ei (?:nº |n\. )?([\d.]+)(?:,? de \d{1,2} de \w+ de |/)(\d{4})',r['ementa']):
            alvo=bykey.get((m.group(1).replace('.','').lstrip('0'),m.group(2)))
            if alvo and alvo['area']:
                r['area']=alvo['area']; r['rodada']=4; mudou+=1; break
    stats['rodada4']+=mudou
    if not mudou: break
stats['rodada0']=sum(1 for r in rows if not r['area'])

os.makedirs(OUT,exist_ok=True)
by=collections.defaultdict(list)
for r in rows: by[r['area'] or 'por-classificar'].append(r)
def esc(s): return s.replace('|','\\|')
counts={}
for a in AREAS:
    slug,nome,disc,dout=a[0],a[1],a[2],a[3]
    lst=sorted(by.get(slug,[]),key=lambda r:(r['ano'],r['numero']))
    ganchos=[f'questões: `bancas-db/disciplinas/{disc}.md`']
    ganchos.append(f'doutrinas: `doutrinas-db/{dout}/`' if dout and os.path.isdir(os.path.join(ROOT,'doutrinas-db',dout)) else 'doutrinas: ausência declarada (sem pasta da área)')
    ganchos.append('julgados: `jurisprudencia-db/julgados/` (cruzamento por disciplina/tema, sem slug directo de lei)')
    # fatias <=40KB
    chunks=[[]]; size=0
    for r in lst:
        line=f"| {r['tipo']} {r['numero']}/{r['ano']} | {esc(r['ementa'])} | {r['vigencia']} | {'edital' if r['edital'] else ''} | [fonte]({r['fonte']}) |\n"
        if size+len(line)>36000 and chunks[-1]: chunks.append([]); size=0
        chunks[-1].append(line); size+=len(line)
    for i,ch in enumerate(chunks,1):
        fn=f'{slug}.md' if len(chunks)==1 else f'{slug}-{i:02d}.md'
        with open(os.path.join(OUT,fn),'w',encoding='utf-8') as f:
            f.write(f'# {nome} — legislação federal relevante ({len(lst)} normas, fatia {i}/{len(chunks)})\n\n')
            f.write('Fonte: Licitei/leis (MIT), texto integral lá — aqui só índice curado. Vigência só onde verificada no Planalto (`../VIGENCIA.md`); resto `nao-verificada`, nunca presumir em vigor.\n\n')
            f.write('Ganchos: '+' · '.join(ganchos)+'\n\n')
            f.write('| Norma | Ementa | Vigência | Edital | Fonte |\n|---|---|---|---|---|\n')
            f.writelines(ch)
    counts[slug]=(len(lst),len(chunks))
rest=sorted(by.get('por-classificar',[]),key=lambda r:(r['ano'],r['numero']))
with open(os.path.join(OUT,'por-classificar.md'),'w',encoding='utf-8') as f:
    f.write(f'# Por classificar — {len(rest)} normas\n\nIterações 1–3 (ementa forte, palavras amplas, texto inicial) sem área jurídica provada. Motivos típicos: ementa genérica ("altera a Lei nº…", "abre crédito", homenagens, denominações, autorizações pontuais) sem matéria identificável sem ler o texto integral. Não excluídas: fila para iteração seguinte por cruzamento com a lei alterada.\n\n')
    for r in rest[:2000]:
        f.write(f"- {r['tipo']} {r['numero']}/{r['ano']} — {r['ementa'][:160]} ([fonte]({r['fonte']}))\n")
    if len(rest)>2000: f.write(f'\n… e mais {len(rest)-2000} no índice JSON.\n')
# índice máquina fatiado em 4 (ficheiro único 8,5 MiB excede limite de publicação)
import math as _math
_per=_math.ceil(len(rows)/4)
for _i in range(4):
    json.dump(rows[_i*_per:(_i+1)*_per],open(os.path.join(OUT,f'indice-relevantes-{_i+1:02d}.json'),'w'),ensure_ascii=False)
total=len(rows); mapped=total-len(rest)
with open(os.path.join(OUT,'INDICE.md'),'w',encoding='utf-8') as f:
    f.write('# Legislação relevante — advogada e juiz (ramificação)\n\n')
    f.write(f'Fonte: [Licitei/leis](https://github.com/Licitei/leis) (MIT; 232.863 normas: 100.050 federais, 119.964 estaduais, 12.849 municipais — COBERTURA.md da fonte, 2026-12-28). Presença na fonte **não certifica vigência**.\n\n')
    f.write(f'**Âmbito desta fatia:** normas federais primárias com texto local — lei, lei complementar, decreto-lei, emenda constitucional, constituição, lei delegada/constitucional: **{total}**. Fora, declarado: decretos regulamentares federais (76.448), medidas provisórias (5.073, maioria reedições pré-2001), estaduais/municipais — fila seguinte.\n\n')
    f.write(f'**Classificação iterada:** rodada 1 (ementa, termos fortes) {stats["rodada1"]} · rodada 2 (palavras amplas) {stats["rodada2"]} · rodada 3 (texto inicial) {stats['rodada3']} · rodada 4 (herda área da lei alterada citada) {stats['rodada4']} · por classificar {len(rest)} (motivo em `por-classificar.md`). Mapeadas: **{mapped}**.\n\n')
    f.write('| Área | Normas | Ficheiros | Disciplina (questões) |\n|---|---:|---|---|\n')
    for a in AREAS:
        f.write(f"| {a[1]} | {counts[a[0]][0]} | `{a[0]}.md`{f' (+{counts[a[0]][1]-1} fatias)' if counts[a[0]][1]>1 else ''} | `{a[2]}` |\n")
    f.write(f"| Por classificar | {len(rest)} | `por-classificar.md` | — |\n")
    f.write('\nÍndice máquina: `indice-relevantes-01.json` … `indice-relevantes-04.json` (4 fatias) (slug, tipo, número, ano, ementa, área, rodada, vigência, edital, fonte) para a tutora/personas cruzarem com julgados, doutrinas e questões por disciplina. Gerador: `../gerar-relevantes.py`.\n')
print('total',total,'mapeadas',mapped,'resto',len(rest),dict(stats))
print([(a[0],counts[a[0]][0]) for a in AREAS])
print('vigencia verificada nas mapeadas',sum(1 for r in rows if r['vigencia']!='nao-verificada'),'edital',sum(1 for r in rows if r['edital']))
