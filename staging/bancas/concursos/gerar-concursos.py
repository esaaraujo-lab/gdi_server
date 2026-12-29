#!/usr/bin/env python3
"""Slugs por concurso/órgão (ordem Elton 2026-12-28). Idempotente.
Gera bancas-db/concursos/{policias,tribunais,legislativas}/<slug>.md,
INDICE.md, indice-concursos.json, ganchos-concursos.json.
Regimento/leis internas: só fonte oficial apontada; não recolhido = declarado."""
import json, os, re, unicodedata
BASE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(BASE, '..', '..')
DATA = '2026-12-28'
UFS = [('ac','Acre','Rio Branco'),('al','Alagoas','Maceió'),('ap','Amapá','Macapá'),
('am','Amazonas','Manaus'),('ba','Bahia','Salvador'),('ce','Ceará','Fortaleza'),
('df','Distrito Federal','Brasília'),('es','Espírito Santo','Vitória'),('go','Goiás','Goiânia'),
('ma','Maranhão','São Luís'),('mt','Mato Grosso','Cuiabá'),('ms','Mato Grosso do Sul','Campo Grande'),
('mg','Minas Gerais','Belo Horizonte'),('pa','Pará','Belém'),('pb','Paraíba','João Pessoa'),
('pr','Paraná','Curitiba'),('pe','Pernambuco','Recife'),('pi','Piauí','Teresina'),
('rj','Rio de Janeiro','Rio de Janeiro'),('rn','Rio Grande do Norte','Natal'),
('rs','Rio Grande do Sul','Porto Alegre'),('ro','Rondônia','Porto Velho'),('rr','Roraima','Boa Vista'),
('sc','Santa Catarina','Florianópolis'),('sp','São Paulo','São Paulo'),('se','Sergipe','Aracaju'),
('to','Tocantins','Palmas')]
def norm(s): return unicodedata.normalize('NFKD', s.lower()).encode('ascii','ignore').decode()
leis = json.load(open(os.path.join(ROOT,'leis-db/relevantes/indice-relevantes.json')))
for l in leis: l['_n'] = norm(l.get('ementa',''))
disc = {f[:-3] for f in os.listdir(os.path.join(ROOT,'bancas-db/disciplinas')) if f.endswith('.md')}
dout = {d for d in os.listdir(os.path.join(ROOT,'doutrinas-db')) if os.path.isdir(os.path.join(ROOT,'doutrinas-db',d))}
jur = {d for d in os.listdir(os.path.join(ROOT,'jurisprudencia-db/ramificada')) if os.path.isdir(os.path.join(ROOT,'jurisprudencia-db/ramificada',d))}
julg = {d for d in os.listdir(os.path.join(ROOT,'jurisprudencia-db/julgados'))}

def leis_ligadas(areas, termos):
    sel = [l for l in leis if l.get('area') in areas or any(t in l['_n'] for t in termos)]
    sel.sort(key=lambda l: (not l.get('edital'), l.get('vigencia')!='verificada', -int(l['ano'] or 0)))
    return sel

# slug, orgao, grupo, carreiras, banca, fonte_oficial, estado_fonte, areas, termos, disciplinas, doutrinas, jur_materias, edital
S = []
def add(*a): S.append(a)
POL_DISC=['direito-penal','direito-processual-penal','direito-constitucional','direito-administrativo','legislacao-especial','lingua-portuguesa','informatica']
add('policia-federal','Polícia Federal','policias','Delegado, Agente, Escrivão, Papiloscopista, Perito Criminal, cargos administrativos','por confirmar no edital vigente','https://www.gov.br/pf','verificada 200 em '+DATA,['penal','processo-penal','administrativo'],['policia federal','departamento de policia federal'],POL_DISC,['direito-penal','processo-penal','administrativo'],['direito-penal','direito-administrativo'],None)
add('policia-rodoviaria-federal','Polícia Rodoviária Federal','policias','Policial Rodoviário Federal, cargos administrativos','por confirmar no edital vigente','https://www.gov.br/prf','verificada 200 em '+DATA,['transito-transporte','penal','administrativo'],['policia rodoviaria','rodovias federais'],POL_DISC+['legislacao-de-transito'],['direito-penal','administrativo'],['direito-penal','direito-administrativo'],None)
add('policias-civis','Polícias Civis (todas as UFs)','policias','Delegado, Agente/Investigador, Escrivão, Perito, Papiloscopista (varia por UF)','varia por UF — confirmar no edital','site oficial de cada PC (sub-slugs pc-<uf>)','por recolher por UF',['penal','processo-penal'],['policia civil'],POL_DISC,['direito-penal','processo-penal'],['direito-penal'],None)
add('delegado','Delegado de Polícia (carreira — PC e PF)','policias','Delegado de Polícia Civil, Delegado de Polícia Federal','varia por órgão/UF — confirmar no edital','editais PC/PF (sub-slugs)','por recolher por órgão',['penal','processo-penal','constitucional'],['delegado de policia'],POL_DISC+['direito-civil'],['direito-penal','processo-penal','constitucional'],['direito-penal','direito-constitucional'],'editais/cebraspe/pc-to-2026')
add('policia-df','Polícia do Distrito Federal (PCDF + PMDF)','policias','Delegado, Agente, Escrivão, Papiloscopista (PCDF); Oficial e Praças (PMDF)','por confirmar no edital vigente','https://www.pcdf.df.gov.br','por confirmar (não verificado nesta ronda)',['penal','processo-penal','militar'],['policia civil do distrito federal','policia militar do distrito federal'],POL_DISC,['direito-penal','processo-penal'],['direito-penal'],None)
for uf,nome,cap in UFS:
    ed = 'editais/cebraspe/pc-to-2026' if uf=='to' else None
    banca = 'Cebraspe (edital PC-TO 2026 na base)' if uf=='to' else 'por confirmar no edital vigente'
    fonte = 'https://www.policiacivil.sp.gov.br' if uf=='sp' else ('https://www.pcdf.df.gov.br' if uf=='df' else 'site oficial da PC-'+uf.upper())
    add('pc-'+uf, f'Polícia Civil do Estado de {nome}' if uf not in('df',) else 'Polícia Civil do Distrito Federal (PCDF)','policias',
        'Delegado, Agente/Investigador, Escrivão, Perito (varia)','' or banca,fonte,'por recolher' if uf not in('sp','df') else 'por confirmar (não verificado nesta ronda)',
        ['penal','processo-penal'],['policia civil'],POL_DISC,['direito-penal','processo-penal'],['direito-penal'],ed)

TRIB_DISC=['direito-constitucional','direito-administrativo','direito-civil','direito-processual-civil','lingua-portuguesa','informatica','arquivologia']
sup=[('stf','Supremo Tribunal Federal',['constitucional','processo-civil'],['supremo tribunal federal'],['constitucional'],['direito-constitucional'],'https://www.stf.jus.br','403 da VM em '+DATA+' (bloqueado, declarado)'),
('stj','Superior Tribunal de Justiça',['civil','processo-civil','penal'],['superior tribunal de justica'],['direito-civil','processo-civil'],['direito-civil','direito-penal'],'https://www.stj.jus.br','verificada 200 em '+DATA),
('tst','Tribunal Superior do Trabalho',['trabalhista'],['tribunal superior do trabalho','justica do trabalho'],['direito-do-trabalho','direito-processual-do-trabalho'],['direito-do-trabalho'],'https://www.tst.jus.br','202 da VM em '+DATA+' (desafio, declarado)'),
('tse','Tribunal Superior Eleitoral',['eleitoral'],['tribunal superior eleitoral','justica eleitoral'],['constitucional'],['direito-eleitoral'],'https://www.tse.jus.br','403 da VM em '+DATA+' (bloqueado, declarado)'),
('stm','Superior Tribunal Militar',['militar','penal'],['superior tribunal militar','justica militar'],['direito-penal'],['direito-penal'],'https://www.stm.jus.br','verificada 200 em '+DATA)]
for slug,nome,areas,termos,dts,jms,fonte,estado in sup:
    add(slug,nome,'tribunais','Ministro/Juiz (magistratura), Analista Judiciário, Técnico Judiciário', 'por confirmar no edital vigente',fonte,estado,areas,termos,TRIB_DISC+(['direito-eleitoral'] if slug=='tse' else []),dts,jms,None)
for i in range(1,7):
    add(f'trf-{i}',f'Tribunal Regional Federal da {i}ª Região','tribunais','Juiz Federal, Analista Judiciário, Técnico Judiciário','por confirmar no edital vigente',f'https://www.trf{i}.jus.br','padrão oficial por confirmar',['administrativo','tributario','previdenciario','civil'],['justica federal','tribunal regional federal'],TRIB_DISC+['direito-tributario','direito-previdenciario'],['administrativo','direito-tributario'],['direito-administrativo'],None)
for i in range(1,25):
    ed='editais/fcc/trt-23-2026' if i==23 else None
    add(f'trt-{i}',f'Tribunal Regional do Trabalho da {i}ª Região','tribunais','Juiz do Trabalho, Analista Judiciário, Técnico Judiciário',
        'FCC (edital TRT-23 2026 na base)' if i==23 else 'por confirmar no edital vigente',f'https://www.trt{i}.jus.br',
        'verificada 200 em '+DATA if i==23 else 'padrão oficial por confirmar',['trabalhista'],['justica do trabalho','tribunal regional do trabalho'],
        TRIB_DISC+['direito-do-trabalho','direito-processual-do-trabalho'],['direito-do-trabalho','direito-processual-do-trabalho'],['direito-do-trabalho'],ed)
for uf,nome,cap in UFS:
    add('tre-'+uf,f'Tribunal Regional Eleitoral de {nome}','tribunais','Juiz Eleitoral, Analista Judiciário, Técnico Judiciário','por confirmar no edital vigente',f'https://www.tre-{uf}.jus.br','padrão oficial por confirmar',['eleitoral'],['justica eleitoral','tribunal regional eleitoral'],TRIB_DISC+['direito-eleitoral'],['constitucional'],['direito-eleitoral'],None)
    add('tj-'+uf,f'Tribunal de Justiça de {nome}' if uf!='df' else 'Tribunal de Justiça do Distrito Federal e Territórios (TJDFT)','tribunais','Juiz de Direito, Analista Judiciário, Técnico Judiciário, Oficial de Justiça','por confirmar no edital vigente','site oficial do TJ-'+uf.upper(),'por recolher',['civil','penal','processo-civil','familia-sucessoes'],['tribunal de justica','magistratura estadual'],TRIB_DISC+['direito-penal','direito-processual-penal'],['direito-civil','processo-civil','direito-penal'],['direito-civil','direito-penal'],None)
add('tcu','Tribunal de Contas da União','tribunais','Ministro, Auditor Federal de Controle Externo, Técnico Federal de Controle Externo','por confirmar no edital vigente','https://portal.tcu.gov.br','verificada 200 em '+DATA,['financeiro-orcamentario','administrativo'],['tribunal de contas da uniao','controle externo'],TRIB_DISC+['administracao-financeira-e-orcamentaria','direito-financeiro'],['administrativo'],['direito-administrativo'],None)
for uf,nome,cap in UFS:
    add('tce-'+uf,f'Tribunal de Contas do Estado de {nome}' if uf!='df' else 'Tribunal de Contas do Distrito Federal (TCDF)','tribunais','Conselheiro, Auditor de Controle Externo, Analista/Técnico','por confirmar no edital vigente','site oficial do TCE-'+uf.upper(),'por recolher',['financeiro-orcamentario','administrativo'],['tribunal de contas'],TRIB_DISC+['administracao-financeira-e-orcamentaria'],['administrativo'],['direito-administrativo'],None)

LEG_DISC=['direito-constitucional','direito-administrativo','conhecimentos-especificos-processo-legislativo','lingua-portuguesa','informatica','arquivologia']
add('senado-federal','Senado Federal','legislativas','Consultor Legislativo, Analista Legislativo, Técnico Legislativo, Policial Legislativo','por confirmar no edital vigente','https://www.senado.leg.br','inacessível da VM (000) em '+DATA+', declarado',['constitucional','administrativo'],['senado federal'],LEG_DISC,['constitucional','administrativo'],['direito-constitucional'],None)
add('camara-dos-deputados','Câmara dos Deputados','legislativas','Consultor Legislativo, Analista Legislativo, Técnico Legislativo, Policial Legislativo','por confirmar no edital vigente','https://www.camara.leg.br','inacessível da VM (000) em '+DATA+', declarado',['constitucional','administrativo'],['camara dos deputados'],LEG_DISC+['direito-constitucional-e-regimento-interno-da-camara-dos-deputados'],['constitucional','administrativo'],['direito-constitucional'],None)
for uf,nome,cap in UFS:
    if uf=='df':
        add('cl-df','Câmara Legislativa do Distrito Federal','legislativas','Consultor Legislativo, Analista/Técnico Legislativo','por confirmar no edital vigente','site oficial da CLDF','por recolher',['constitucional','administrativo'],['camara legislativa'],LEG_DISC,['constitucional'],['direito-constitucional'],None)
    else:
        add('al-'+uf,f'Assembleia Legislativa de {nome}','legislativas','Consultor/Analista Legislativo, Técnico Legislativo, Procurador','por confirmar no edital vigente','site oficial da AL-'+uf.upper(),'por recolher',['constitucional','administrativo'],['assembleia legislativa'],LEG_DISC,['constitucional'],['direito-constitucional'],None)
    add('camara-'+uf,f'Câmara Municipal de {cap} (capital)','legislativas','Analista/Técnico Legislativo, Procurador, Consultor','por confirmar no edital vigente','site oficial da Câmara de '+cap,'por recolher',['constitucional','administrativo'],['camara municipal'],LEG_DISC,['constitucional'],['direito-constitucional'],None)

indice=[]; ganchos={}
for slug,orgao,grupo,carreiras,banca,fonte,estado,areas,termos,discs,dts,jms,edital in S:
    sel=leis_ligadas(areas,termos)
    d_ok=[d for d in discs if d in disc]; d_no=[d for d in discs if d not in disc]
    dt_ok=[d for d in dts if d in dout]; jm_ok=[j for j in jms if j in jur]
    julgados = slug if slug in julg else None
    os.makedirs(os.path.join(BASE,grupo),exist_ok=True)
    ex='\n'.join(f"- `{l['slug']}` — {l.get('area') or 'por-classificar'}, vigência {l.get('vigencia')}" for l in sel[:8]) or '- ausência declarada'
    md=f"""# {orgao} — slug `{slug}`

- **Grupo:** {grupo} · **Gerado:** {DATA} (gerar-concursos.py)
- **Carreiras/cargos típicos:** {carreiras} — confirmar no edital vigente.
- **Banca:** {banca}.
- **Fonte oficial:** {fonte} ({estado}).
- **Regimento interno / leis internas do órgão:** por recolher da fonte oficial acima — nenhum artigo inventado; recolha com URL+data na próxima fatia.
- **Leis relevantes ligadas:** {len(sel)} (áreas {', '.join(areas)} + termos; índice `leis-db/relevantes/indice-relevantes.json`; vigência só nos 49 verificados no Planalto).
{ex}
- **Disciplinas/questões:** {', '.join('`bancas-db/disciplinas/'+d+'.md`' for d in d_ok) or 'ausência declarada'}{(' · sem cartão: '+', '.join(d_no)) if d_no else ''}
- **Doutrinas:** {', '.join('`doutrinas-db/'+d+'/`' for d in dt_ok) or 'ausência declarada'}
- **Julgados/jurisprudência:** {('`jurisprudencia-db/julgados/'+julgados+'/` + ' if julgados else '')}{', '.join('`jurisprudencia-db/ramificada/'+j+'/`' for j in jm_ok) or 'ausência declarada'}
- **Edital na base:** {('`bancas-db/'+edital+'/`') if edital else 'nenhum — ausência declarada'}
"""
    open(os.path.join(BASE,grupo,slug+'.md'),'w').write(md)
    indice.append(dict(slug=slug,orgao=orgao,grupo=grupo,carreiras=carreiras,banca=banca,fonte_oficial=fonte,estado_fonte=estado,areas=areas,leis_ligadas=len(sel),regimento='por-recolher',edital=edital))
    ganchos[slug]=dict(disciplinas=d_ok,disciplinas_sem_cartao=d_no,doutrinas=dt_ok,jurisprudencia=jm_ok,julgados=julgados,edital=edital,leis=len(sel))
json.dump(indice,open(os.path.join(BASE,'indice-concursos.json'),'w'),ensure_ascii=False,indent=1)
json.dump(ganchos,open(os.path.join(BASE,'ganchos-concursos.json'),'w'),ensure_ascii=False,indent=1)
from collections import Counter
c=Counter(x['grupo'] for x in indice)
lines=[f"# Concursos/órgãos — ÍNDICE (slugs por concurso, {DATA})\n",
"Ordem do Elton 2026-12-28: slugs por concurso/órgão ligados a leis relevantes, disciplinas/questões, doutrinas, julgados e editais. Regimento interno/leis internas: por recolher da fonte oficial de cada cartão — nada inventado.\n",
f"**Total: {len(indice)} slugs** — polícias {c['policias']}, tribunais {c['tribunais']}, casas legislativas {c['legislativas']}. Índice máquina: `indice-concursos.json`; ganchos: `ganchos-concursos.json`; gerador: `gerar-concursos.py`.\n"]
for g in ('policias','tribunais','legislativas'):
    lines.append(f"\n## {g}\n")
    lines += [f"- [{x['orgao']}]({g}/{x['slug']}.md) — `{x['slug']}`, {x['leis_ligadas']} leis ligadas" for x in indice if x['grupo']==g]
open(os.path.join(BASE,'INDICE.md'),'w').write('\n'.join(lines)+'\n')
print(c, 'total', len(indice))
print('com edital:', [x['slug'] for x in indice if x['edital']])
print('disciplinas sem cartão (únicas):', sorted({d for g in ganchos.values() for d in g['disciplinas_sem_cartao']}))
