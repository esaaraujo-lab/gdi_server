#!/usr/bin/env python3
"""Conversor PDF/EPUB -> Markdown no padrao doutrinas (repo gdi_server).

Padrao por livro (pasta ddp/livros-md/<slug-do-livro>/):
  INDICE.md
  cap-01-<slug>.md  (cartao <!-- CARTAO --> + Trata de/Conceitos-chave + ## titulo + texto)
  cap-02-<slug>.md
  ...
Livros digitalizados sem texto -> PENDENTES-OCR.md (nao entram como MD vazio).
Arquivos alvo: ~40-48 KB por capitulo (mesma ordem de grandeza da base doutrinas).
"""
import html as html_mod
import io
import os
import re
import unicodedata
import zipfile
from datetime import datetime, timezone

AQUI = os.path.dirname(os.path.abspath(__file__))
LIVROS_DIR = os.path.join(AQUI, "livros-md")
LIMITE_KB = 48000  # tamanho alvo por ficheiro de capitulo


def log(msg):
    print(msg, flush=True)


def slugify(texto, max_len=58):
    t = unicodedata.normalize("NFKD", str(texto or ""))
    t = "".join(c for c in t if not unicodedata.combining(c))
    t = re.sub(r"[^a-zA-Z0-9]+", "-", t).strip("-").lower()
    return (t[:max_len].rstrip("-").strip("-")) or "sem-titulo"


# ------------------------------------------------------------------ texto
def html_para_texto(html):
    html = re.sub(r"(?is)<(script|style|head)[^>]*>.*?</\1>", "", html)
    html = re.sub(r"(?i)<br\s*/?>", "\n", html)
    html = re.sub(r"(?i)</(p|div|h[1-6]|li|tr|section|article|blockquote)>", "\n\n", html)
    texto = re.sub(r"(?s)<[^>]+>", "", html)
    texto = html_mod.unescape(texto)
    texto = re.sub(r"[ \t\xa0]+", " ", texto)
    texto = re.sub(r" ?\n ?", "\n", texto)
    texto = re.sub(r"\n{3,}", "\n\n", texto)
    return texto.strip()


def titulo_de_html(html):
    for padrao in (r"(?is)<h1[^>]*>(.*?)</h1>", r"(?is)<title>(.*?)</title>",
                   r"(?is)<h2[^>]*>(.*?)</h2>"):
        m = re.search(padrao, html)
        if m:
            t = html_para_texto(m.group(1))
            t = re.sub(r"\s+", " ", t).strip()
            if 2 < len(t) < 120:
                return t
    return None


def partir_grande(conteudo, limite=LIMITE_KB):
    """Devolve lista de blocos <= limite cortados em fronteiras de paragrafo.

    Fallbacks: linha simples ('\\n') e, em ultimo caso, corte seco no limite
    (textos de PDF unidos por '\\n' raramente tem '\\n\\n')."""
    if len(conteudo) <= limite:
        return [conteudo]

    def por_sep(blocos, sep):
        partes, atual, tam = [], [], 0
        for b in blocos:
            if tam + len(b) > limite and atual:
                partes.append(sep.join(atual).strip())
                atual, tam = [], 0
            atual.append(b)
            tam += len(b) + len(sep)
        if atual:
            partes.append(sep.join(atual).strip())
        return [p for p in partes if p]

    partes = por_sep([conteudo], "\n\n")            # 1o: paragrafos duplos
    if len(partes) == 1:                             # 2o: linhas
        partes = por_sep(conteudo.split("\n"), "\n")
    saida = []
    for p in partes:                                 # 3o: corte seco no resto
        while len(p) > limite:
            saida.append(p[:limite].rstrip())
            p = p[limite:].lstrip()
        if p:
            saida.append(p)
    return [p for p in saida if p]


def conceitos_chave(conteudo, n=3):
    """Extrai 1-3 candidatos a conceito-chave do inicio do capitulo."""
    chaves = []
    for ln in conteudo.split("\n"):
        ln = ln.strip().lstrip("#*_> -")
        if 4 < len(ln) < 90 and not re.match(r"^[\d.\-–—)]+$", ln):
            chaves.append(ln)
        if len(chaves) >= n:
            break
    return "; ".join(chaves[:n]) or "Conteudo do capitulo"


# ------------------------------------------------------------------ PDF
def converter_pdf(dados, meta):
    """PDF -> [(titulo_capitulo, conteudo)] via TOC; fallback por marcadores."""
    import fitz  # pymupdf
    doc = fitz.open(stream=dados, filetype="pdf")
    paginas = [doc[i].get_text() for i in range(doc.page_count)]
    texto_total = "\n".join(paginas)
    chars = len(re.sub(r"\s", "", texto_total))
    meta["paginas"] = doc.page_count
    meta["autor"] = (doc.metadata or {}).get("author") or ""
    if chars < max(200, doc.page_count * 30):
        doc.close()
        return None  # digitalizado sem texto -> pendente de OCR

    caps = []
    toc = [t for t in (doc.get_toc() or []) if t[0] >= 1 and t[2] <= doc.page_count]
    if len(toc) >= 3:
        nivel = min(t[0] for t in toc)
        topo = [t for t in toc if t[0] == nivel]
        for i, (nv, titulo, pg) in enumerate(topo):
            fim = topo[i + 1][2] - 1 if i + 1 < len(topo) else doc.page_count
            ini = max(0, pg - 1)
            if fim < ini:
                fim = ini
            corpo = "\n".join(paginas[ini:fim]).strip()
            if corpo:
                caps.append((re.sub(r"\s+", " ", titulo).strip(), corpo))
    if not caps:
        caps = dividir_por_marcadores(texto_total)
    if not caps:
        caps = [(meta.get("livro") or "Livro", texto_total)]
    doc.close()
    return caps


PADRAO_CAP = re.compile(r"^\s*(cap[íi]tulo|capitulo|cap\.?)\s+([0-9]+|[ivxlcdm]+)\b[\s:–—-]*(.*)$", re.I)


def dividir_por_marcadores(texto):
    """Divide por linhas 'CAPITULO X ...' curtas. Devolve [(titulo, corpo)]."""
    caps, titulo, corpo = [], None, []
    for ln in texto.split("\n"):
        m = PADRAO_CAP.match(ln)
        limpo = ln.strip()
        if m and len(limpo) < 100:
            if corpo or titulo:
                caps.append((titulo or "Inicio", "\n".join(corpo).strip()))
            titulo = limpo
            corpo = []
        else:
            corpo.append(ln)
    if corpo or titulo:
        caps.append((titulo or "Inicio", "\n".join(corpo).strip()))
    return [(t, c) for t, c in caps if c]


# ------------------------------------------------------------------ EPUB
def converter_epub(dados, meta):
    """EPUB -> [(titulo, conteudo)] usando a ordem do spine."""
    z = zipfile.ZipFile(io.BytesIO(dados))
    nomes = z.namelist()
    opf = None
    try:
        cont = z.read("META-INF/container.xml").decode("utf-8", "replace")
        m = re.search(r"full-path=\"([^\"]+)\"", cont)
        if m:
            opf = m.group(1)
    except KeyError:
        pass
    ordem = []
    if opf and opf in nomes:
        opf_txt = z.read(opf).decode("utf-8", "replace")
        base = os.path.dirname(opf)
        for m in re.finditer(r"(?i)<itemref[^>]*idref=\"([^\"]+)\"", opf_txt):
            idref = m.group(1)
            mm = re.search(r'(?i)<item[^>]*id=\"%s\"[^>]*href=\"([^\"]+)\"' % re.escape(idref), opf_txt)
            if mm:
                href = mm.group(1)
                cam = os.path.normpath(os.path.join(base, href)) if base else href
                ordem.append(cam)
    if not ordem:
        ordem = sorted(n for n in nomes if re.search(r"\.(x?html?)$", n, re.I))
    caps = []
    for cam in ordem:
        if cam not in nomes:
            continue
        try:
            html = z.read(cam).decode("utf-8", "replace")
        except Exception:
            continue
        texto = html_para_texto(html)
        if len(texto) < 400:
            continue
        titulo = titulo_de_html(html) or os.path.splitext(os.path.basename(cam))[0]
        caps.append((re.sub(r"\s+", " ", titulo).strip(), texto))
    if not caps:
        raise ValueError("EPUB sem documentos de texto")
    return caps


# ------------------------------------------------------------------ escrita
def cartao(titulo, livro, conceitos):
    return ("<!-- CARTAO -->\n"
            "**Trata de:** %s — capítulo de %s.\n"
            "**Conceitos-chave:** %s.\n"
            "<!-- /CARTAO -->\n" % (titulo, livro, conceitos))


def escrever_livro(livro_slug, livro_nome, caps, meta):
    """Escreve a pasta do livro no padrao. Devolve (n_caps, n_kb, indice_md)."""
    pasta = os.path.join(LIVROS_DIR, livro_slug)
    os.makedirs(pasta, exist_ok=True)
    linhas_indice = []
    total_kb = 0
    n = 0
    for titulo, corpo in caps:
        for i, bloco in enumerate(partir_grande(corpo)):
            n += 1
            tit = titulo if i == 0 else "%s (parte %d)" % (titulo, i + 1)
            slug = slugify(tit)
            nome = "cap-%02d-%s.md" % (n, slug)
            md = cartao(tit, livro_nome, conceitos_chave(bloco))
            md += "\n## %s\n\n%s\n" % (tit, bloco)
            with open(os.path.join(pasta, nome), "w", encoding="utf-8") as f:
                f.write(md)
            total_kb += len(md)
            linhas_indice.append("- [%s](%s) (%d KB)" % (tit, nome, len(md) // 1024))
    fonte = meta.get("fonte") or ""
    autor = (meta.get("autor") or "").strip()
    cab = ["# %s" % livro_nome, ""]
    if autor:
        cab += ["Autor: %s" % autor, ""]
    cab += ["Fonte: %s" % fonte,
            "Convertido em %s · %d capítulos · %.1f MB em MD" % (
                datetime.now(timezone.utc).strftime("%Y-%m-%d"), n, total_kb / 1048576),
            ""]
    indice = "\n".join(cab + linhas_indice) + "\n"
    with open(os.path.join(pasta, "INDICE.md"), "w", encoding="utf-8") as f:
        f.write(indice)
    return n, total_kb // 1024, indice


def ja_convertido(livro_slug):
    return os.path.exists(os.path.join(LIVROS_DIR, livro_slug, "INDICE.md"))


def registar(nome_arquivo, linha):
    """Anexa linha a um registo na raiz livros-md (PENDENTES-OCR.md / FALHAS.md / RESUMO.md)."""
    os.makedirs(LIVROS_DIR, exist_ok=True)
    cam = os.path.join(LIVROS_DIR, nome_arquivo)
    with open(cam, "a", encoding="utf-8") as f:
        f.write(linha + "\n")
