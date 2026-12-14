#!/usr/bin/env python3
"""Gera ALIASES.json: slug-base (139) -> slug-colecção (241) + pasta doutrina (12).
Idempotente. Ambíguos/composite sem resolução segura vão para ALIASES-AMBIGUOS.md
(revisão manual), nunca adivinhados. Ordem Elton 2026-12-13 (pré-requisito P0)."""
import json, os, re, unicodedata

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
BASE_INDICE = os.path.join(ROOT, 'bancas-db/disciplinas/INDICE.md')
COL_DIR = os.path.join(ROOT, 'bancas-db/colecao-500k/questoes')
DOUT_DIR = os.path.join(ROOT, 'doutrinas-db')
OUT = os.path.join(os.path.dirname(__file__), 'ALIASES.json')
OUT_AMB = os.path.join(os.path.dirname(__file__), 'ALIASES-AMBIGUOS.md')

# Mapa manual revisto (base -> colecção); None = sem equivalente na colecção.
MANUAL = {
 'lingua-portuguesa': 'portugues', 'lingua-portuguesa-i': 'portugues',
 'lingua-portuguesa-conhecimentos-basicos': 'portugues',
 'lingua-portuguesa-e-interpretacao-de-texto': 'portugues',
 'lingua-inglesa': 'ingles', 'lingua-inglesa-i': 'ingles',
 'lingua-estrangeira-ingles': 'ingles',
 'processo-civil': 'direito-processual-civil',
 'processo-penal': 'direito-processual-penal',
 'processo-do-trabalho': 'direito-processual-do-trabalho',
 'direito-empresarial': 'direito-comercial-empresarial',
 'direito-internacional': None,  # colecção só tem privado/público separados
 'direito-financeiro': 'direito-economico-financeiro',
 'comercio-internacional': 'comercio-internacional-exterior',
 'banco-de-dados': 'banco-de-dados-ti',
 'contabilidade': 'contabilidade-geral',
 'contabilidade-do-setor-publico': 'contabilidade-publica',
 'analise-das-demonstracoes-contabeis': 'analise-de-balancos',
 'orcamento-publico': 'administracao-financeira-e-orcamentaria',
 'tecnologia-da-informacao': 'informatica',
 'conhecimentos-de-informatica': 'informatica',
 'nocoes-de-informatica': 'informatica',
 'nocoes-basicas-de-informatica': 'informatica',
 'informatica-e-dados': 'informatica',
 'conhecimentos-de-tecnologia-da-informacao-e-comunicacao': 'informatica',
 'raciocinio-logico-matematico': 'raciocinio-logico',
 'raciocinio-logico-quantitativo': 'raciocinio-logico',
 'nocoes-de-logica': 'raciocinio-logico',
 'nocoes-de-probabilidade-e-estatistica': 'estatistica',
 'etica-profissional': 'etica',
 'etica-no-servico-publico': 'etica',
 'etica-e-cidadania': 'etica',
 'etica-e-filosofia': 'filosofia-e-etica',
 'filosofia-do-direito': 'filosofia-e-sociologia-do-direito',
 'nocoes-de-criminologia': 'criminologia',
 'fisica-aplicada': 'fisica',
 'atualidades': None,  # removida da colecção pelo filtro (lei ultrapassada/temporal)
 'legislacao-especial': None, 'legislacao': None,
 'bancos-de-dados-ce-tecnologia-da-informacao': 'banco-de-dados-ti',
 'engenharia-de-software-ce-tecnologia-da-informacao': 'engenharia-de-software-ti',
 'redes-de-computadores-e-seguranca-da-informacao': 'redes-de-computadores-ti',
 'seguranca-da-informacao-ce-tecnologia-da-informacao': 'seguranca-da-informacao-ti',
 'nocoes-de-administracao': 'administracao-geral',
 'qualidade-do-atendimento-e-diversidade': 'atendimento-ao-publico',
 'conhecimentos-especificos-administracao-e-afo': 'administracao-financeira-e-orcamentaria',
}
# Prefixos/sufixos de exame que não mudam a disciplina.
STRIP_PRE = ['nocoes-de-', 'nocoes-sobre-', 'conhecimentos-de-', 'conhecimentos-especificos-']
STRIP_SUF = ['-conhecimentos-basicos', '-i']
CE_RE = re.compile(r'-ce-[a-z-]+$')  # sufixo de área do exame (ex.: -ce-tecnologia-da-informacao)

# Pasta de doutrina por palavra-chave do slug-base (12 pastas reais).
# ORDEM IMPORTA: processual/processo ANTES de civil/penal ('civil' casava
# direito-processual-civil -> direito-civil, errado). Sem catch-all
# 'direito' -> direito-geral: a pasta só tem Mascaro (filosofia/teoria);
# apontar eleitoral/trabalho/etc. para lá injectava autor errado (.139).
DOUTRINA = [
 ('processual-do-trabalho', 'direito-processual-do-trabalho'),
 ('processo-do-trabalho', 'direito-processual-do-trabalho'),
 ('processual-civil', 'processo-civil'), ('processo-civil', 'processo-civil'),
 ('processual-penal', 'processo-penal'), ('processo-penal', 'processo-penal'),
 ('administrativo', 'administrativo'), ('constitucional', 'constitucional'),
 ('ambiental', 'direito-ambiental'), ('civil', 'direito-civil'),
 ('consumidor', 'direito-do-consumidor'), ('previdenciario', 'direito-previdenciario'),
 ('penal', 'direito-penal'),
 ('filosofia', 'direito-geral'), ('teoria-geral-do-direito', 'direito-geral'),
]

def candidatos(slug, col):
    """Candidatos da colecção contidos no slug (p/ composites ambíguos)."""
    return sorted(c for c in col if c != slug and (slug.startswith(c + '-') or ('-' + c + '-') in slug or slug.endswith('-' + c)))

def resolve(slug, col):
    if slug in MANUAL:
        v = MANUAL[slug]
        return (v, 'manual') if v else (None, 'sem-equivalente')
    if slug in col:
        return slug, 'exacto'
    s = slug
    for p in STRIP_PRE:
        if s.startswith(p): s = s[len(p):]
    s = CE_RE.sub('', s)
    for suf in STRIP_SUF:
        if s.endswith(suf): s = s[:-len(suf)]
    if s in MANUAL and MANUAL[s]:
        return MANUAL[s], 'normalizado+manual'
    if s in col:
        return s, 'normalizado'
    # compostos "X-e-Y" / "X-geral-e-publica": só resolve se 1 candidato
    cand = candidatos(slug, col)
    if len(cand) == 1:
        return cand[0], 'composto-unico'
    return None, ('ambiguo:' + ','.join(cand)) if cand else 'sem-candidato'

def main():
    base = re.findall(r'^\| ([a-z0-9-]+) \|', open(BASE_INDICE, encoding='utf-8').read(), re.M)
    col = sorted(f[:-6] for f in os.listdir(COL_DIR) if f.endswith('.jsonl'))
    dout = sorted(d for d in os.listdir(DOUT_DIR)
                  if os.path.isdir(os.path.join(DOUT_DIR, d)))
    aliases, ambiguos = {}, []
    for slug in base:
        destino, via = resolve(slug, set(col))
        pasta = next((p for k, p in DOUTRINA if k in slug), None)
        if destino:
            aliases[slug] = {'colecao': destino, 'doutrina': pasta, 'via': via}
        elif via == 'sem-equivalente':
            aliases[slug] = {'colecao': None, 'doutrina': pasta, 'via': via}
        else:
            ambiguos.append((slug, via, pasta))
    doc = {
        'gerado_por': 'bancas-db/disciplinas/gerar-aliases.py (idempotente)',
        'ordem': 'Elton 2026-12-13 — pré-requisito P0 (PLANO-INTEGRACAO-P0.md)',
        'totais': {'base': len(base), 'colecao': len(col), 'pastas_doutrina': len(dout),
                   'resolvidos': sum(1 for v in aliases.values() if v['colecao']),
                   'sem_equivalente': sum(1 for v in aliases.values() if not v['colecao']),
                   'ambiguos': len(ambiguos)},
        'aliases': dict(sorted(aliases.items())),
        'colecao_sem_base': sorted(set(col) - {v['colecao'] for v in aliases.values() if v['colecao']}),
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, indent=1, sort_keys=False)
        f.write('\n')
    with open(OUT_AMB, 'w', encoding='utf-8') as f:
        f.write('# ALIASES — ambíguos por rever (gerado por gerar-aliases.py)\n\n')
        f.write('Slugs-base sem resolução segura automática. Revisão manual: '
                'acrescentar ao MANUAL do gerador e regenerar. Nunca adivinhar no worker.\n\n')
        for slug, via, pasta in ambiguos:
            f.write(f'- `{slug}` — {via}' + (f' · doutrina: {pasta}' if pasta else '') + '\n')
    print(json.dumps(doc['totais'], ensure_ascii=False))

if __name__ == '__main__':
    main()
