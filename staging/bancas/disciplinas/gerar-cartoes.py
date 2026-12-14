#!/usr/bin/env python3
"""Gera os cartões de disciplina (fatia P0 .142) a partir dos índices.

Offline, idempotente. Só números com fonte:
- questões curadas: bancas-db/questoes/catalogo.json (139 slugs base)
- colecção: bancas-db/colecao-500k/catalogo.json via ALIASES.json
- doutrinadores: doutrinas-db/INDICE-DOUTRINADORES.md (secção da pasta)
- julgados: jurisprudencia-db/INDICE.md (secções por disciplina)
Slug sem dados = cartão a dizer isso. Página escrita à mão (sem o
marcador GERADO) nunca é sobrescrita.
Destino: bancas-db/disciplinas/<slug>.md (commit p/
staging/bancas/disciplinas/ pelo agente principal).
"""
import json, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DISC = ROOT / 'bancas-db' / 'disciplinas'
MARCA = '<!-- GERADO por gerar-cartoes.py (.142) — nao editar a mao -->'


def norm(s):
    s = unicodedata.normalize('NFD', str(s).lower())
    return re.sub(r'[^a-z0-9]+', '-', ''.join(
        c for c in s if unicodedata.category(c) != 'Mn')).strip('-')


def top(d, n=5):
    return ', '.join(f'{k} {v}' for k, v in
                     sorted(d.items(), key=lambda x: -x[1])[:n])


def main():
    aliases = json.loads((DISC / 'ALIASES.json').read_text())['aliases']
    curado = {d['slug']: d for d in json.loads(
        (ROOT / 'bancas-db/questoes/catalogo.json').read_text())['disciplinas']}
    colecao = {d['slug']: d for d in json.loads(
        (ROOT / 'bancas-db/colecao-500k/catalogo.json').read_text())['disciplinas']}

    # doutrinadores por pasta de doutrina
    dout = {}
    sec = None
    for l in (ROOT / 'doutrinas-db/INDICE-DOUTRINADORES.md').read_text().splitlines():
        m = re.match(r'###\s+([a-z0-9-]+)\s+—\s+(\d+)\s+livros?', l)
        if m:
            sec = m.group(1); dout[sec] = {'livros': int(m.group(2)), 'autores': []}
            continue
        if re.match(r'##\s', l):
            sec = None
        if sec:
            a = re.match(r'\s*-\s+\*\*(.+?)\*\*', l)
            if a:
                dout[sec]['autores'].append(a.group(1).strip())

    # julgados por slug (nome da secção -> slug base)
    julg = {}
    for l in (ROOT / 'jurisprudencia-db/INDICE.md').read_text().splitlines():
        m = re.match(r'##\s+(.+?)\s+\((\d+)\)\s*$', l)
        if m:
            julg[norm(m.group(1))] = int(m.group(2))

    gerados = preservados = sem_dados = 0
    for slug in sorted(set(aliases) | set(curado)):
        al = aliases.get(slug) or {'colecao': None, 'doutrina': None, 'via': 'ambiguo'}
        cur = curado.get(slug)
        col = colecao.get(al['colecao']) if al['colecao'] else None
        dtr = dout.get(al['doutrina']) if al['doutrina'] else None
        jn = julg.get(slug)
        nome = (col or {}).get('disciplina') or slug.replace('-', ' ').title()
        linhas = [f'# {nome} — cartão da disciplina', MARCA, '',
                  f'- Slug base: `{slug}`'
                  + (f' · colecção: `{al["colecao"]}`' if al['colecao'] else ' · colecção: ' + ('alias ambíguo (revisão manual)' if al.get('via') == 'ambiguo' else 'sem equivalente'))
                  + (f' · doutrina: `{al["doutrina"]}`' if al['doutrina'] else '')]
        dados = False
        if cur and cur['total']:
            dados = True
            linhas.append(f'- Questões curadas (gabarito confirmado): {cur["total"]}'
                          f' — bancas: {top(cur["bancas"])}')
        if col and col['total']:
            dados = True
            anos = ', '.join(f'{a} {n}' for a, n in sorted(col['anos'].items()))
            linhas.append(f'- Questões da colecção (reais, 2014–2017): {col["total"]}'
                          f' — bancas: {top(col["bancas"])}; anos: {anos}')
        if dtr:
            dados = True
            linhas.append(f'- Doutrina na base: {dtr["livros"]} livro(s) — '
                          + '; '.join(dtr['autores'][:8])
                          + ' (sem contagem de evocação)')
        if jn:
            dados = True
            linhas.append(f'- Julgados catalogados (STJ/STF): {jn}'
                          ' — ver staging/jurisprudencia/INDICE.md')
        if not dados:
            sem_dados += 1
            linhas.append('- Sem dados na base ainda: sem questões, doutrina ou '
                          'julgados ligados a este slug. Não inventar contagens.')
        linhas.append('- Fontes: catálogos de questões curadas/colecção, '
                      'INDICE-DOUTRINADORES, índice de jurisprudência (gerado .142).')
        texto = '\n'.join(linhas) + '\n'
        assert len(linhas) <= 15, (slug, len(linhas))
        destino = DISC / f'{slug}.md'
        if destino.exists() and MARCA not in destino.read_text():
            preservados += 1
            print(f'preservado (escrito a mao): {slug}.md')
            continue
        if not destino.exists() or destino.read_text() != texto:
            destino.write_text(texto)
        gerados += 1
    print(f'cartoes gerados: {gerados} | preservados: {preservados} | '
          f'sem dados: {sem_dados} | total slugs: 139')


if __name__ == '__main__':
    main()
