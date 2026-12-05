#!/usr/bin/env python3
"""
scraper_damasio.py — cataloga julgados do Damásio Juris em Markdown.

Fonte: https://juris.damasio.com.br/jurisprudencia (páginas HTML públicas).
O site publica uma skill oficial para agentes (/.well-known/agent-skills/)
e serve as páginas em Markdown com o header `Accept: text/markdown` — é
esse modo que usamos: sem /api/, sem /admin, sem /busca (robots.txt).

Uso permitido (robots + licença das páginas): busca e respostas em tempo
real / material de estudo consultado, com atribuição (Damásio Juris +
URL canônica). NÃO é treino de modelos. Ritmo moderado: >= 1,5 s entre
pedidos, retries com backoff, e retoma sem duplicar (salta o que já está
no CATALOGO.md).

Uso:
  python3 scraper_damasio.py --termo licitações --max-paginas 2 --max-julgados 10
  python3 scraper_damasio.py --tribunal STJ --disciplina direito-penal --max-paginas 3
  python3 scraper_damasio.py --termo "dano moral" --ano 2025

Saída: um MD por julgado em julgados/<tribunal>/ + linha no CATALOGO.md.
"""

import argparse
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

BASE = "https://juris.damasio.com.br"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0 Safari/537.36")
ROOT = Path(__file__).resolve().parent
CATALOGO = ROOT / "CATALOGO.md"


class Blocked(Exception):
    """403/captcha — não contornar; parar e reportar."""


def fetch(url: str, delay: float) -> str:
    """GET com Accept: text/markdown, retries com backoff."""
    backoff = [2, 5, 10, 20]
    last = None
    for attempt in range(len(backoff) + 1):
        req = urllib.request.Request(
            url, headers={"User-Agent": UA, "Accept": "text/markdown"})
        try:
            with urllib.request.urlopen(req, timeout=40) as resp:
                body = resp.read().decode("utf-8", "replace")
            time.sleep(delay)
            return body
        except urllib.error.HTTPError as e:
            last = e
            if e.code == 403:
                raise Blocked(f"HTTP 403 em {url}")
            if e.code in (429, 500, 502, 503, 504) and attempt < len(backoff):
                time.sleep(backoff[attempt])
                continue
            raise
        except urllib.error.URLError as e:
            last = e
            if attempt < len(backoff):
                time.sleep(backoff[attempt])
                continue
            raise
    raise last  # pragma: no cover


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return text or "julgado"


def parse_frontmatter(md: str) -> dict:
    """Lê o bloco --- ... --- inicial (YAML simples chave: valor)."""
    m = re.match(r"^---\n(.*?)\n---\n", md, re.S)
    if not m:
        return {}
    out = {}
    for line in m.group(1).splitlines():
        if ":" not in line:
            continue
        key, _, val = line.partition(":")
        val = val.strip().strip('"')
        if val.startswith("[") and val.endswith("]"):
            items = re.findall(r'"([^"]*)"', val)
            out[key.strip()] = items
        else:
            out[key.strip()] = val
    return out


def section(md: str, title: str) -> str:
    """Extrai o corpo de uma secção '## <title>' até à próxima '## '."""
    m = re.search(rf"^## {re.escape(title)}\s*\n(.*?)(?=^## |\Z)", md, re.S | re.M)
    return m.group(1).strip() if m else ""


def listing_urls(md: str) -> list:
    """URLs de julgados de uma página de listagem (por ordem, sem repetir)."""
    urls = re.findall(
        r"### \[[^\]]+\]\((https://juris\.damasio\.com\.br/jurisprudencia/julgado/[^)]+)\)",
        md)
    seen, out = set(), []
    for u in urls:
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out


def build_listing_url(args, page: int) -> str:
    params = {}
    if args.termo:
        params["q"] = args.termo
    if args.disciplina:
        params["disciplina"] = args.disciplina
    for trib in args.tribunal or []:
        params.setdefault("tribunal", []).append(trib)
    if args.ano:
        params["ano"] = str(args.ano)
    if page > 1:
        params["page"] = str(page)
    qs = urllib.parse.urlencode(params, doseq=True)
    return f"{BASE}/jurisprudencia" + (f"?{qs}" if qs else "")


def catalogued_urls() -> set:
    if not CATALOGO.exists():
        return set()
    return set(re.findall(
        r"https://juris\.damasio\.com\.br/jurisprudencia/julgado/[^\s)|]+",
        CATALOGO.read_text(encoding="utf-8")))


def ensure_catalogo_header():
    if CATALOGO.exists():
        return
    CATALOGO.write_text(
        "# Catálogo de Jurisprudência — Damásio Juris (STF/STJ)\n\n"
        "Julgados catalogados pelo `scraper_damasio.py`. Um MD por julgado "
        "em `julgados/<tribunal>/`.\n"
        "Fonte: Damásio Juris — citação permitida com atribuição; uso como "
        "material de estudo/consulta (sem treino de modelos).\n\n"
        "| Data julgam. | Tribunal | Processo | Relator | Disciplina | Título | Ficheiro | Fonte |\n"
        "|---|---|---|---|---|---|---|---|\n",
        encoding="utf-8")


def yaml_quote(v) -> str:
    if isinstance(v, list):
        return "[" + ", ".join(f'"{x}"' for x in v) + "]"
    return f'"{v}"' if any(c in str(v) for c in ':#"') or str(v) == "" else str(v)


def save_julgado(fm: dict, body_md: str, url: str) -> Path:
    tribunal = (fm.get("tribunal") or "stj").lower()
    processo = fm.get("processo") or "sem-numero"
    fname = slugify(processo) + ".md"
    folder = ROOT / "julgados" / tribunal
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / fname
    if path.exists():  # mesmo processo, outro informativo: sufixo
        path = folder / (slugify(processo) + f"-inf{fm.get('informativo', '')}.md")

    tese = section(body_md, "Tese")
    fundamentos = section(body_md, "Fundamentos")
    comentario = section(body_md, "Comentário Damásio")
    titulo = fm.get("title", processo)

    lines = ["---"]
    for key in ("tribunal", "processo", "classe", "relator", "orgao_julgador",
                "disciplina"):
        if fm.get(key):
            lines.append(f"{key}: {yaml_quote(fm[key])}")
    if fm.get("data_julgamento"):
        lines.append(f"data: {fm['data_julgamento']}")
    if fm.get("informativo"):
        lines.append(f"informativo: {fm['informativo']}")
    if fm.get("assuntos"):
        lines.append(f"assuntos: {yaml_quote(fm['assuntos'])}")
    lines.append(f"url_fonte: {url}")
    lines.append('fonte: "Damásio Juris (julgado comentado)"')
    lines.append("---\n")
    lines.append(f"# {titulo}\n")
    if tese:
        lines.append("## Ementa (tese do julgado)\n")
        lines.append(tese + "\n")
    if fundamentos:
        lines.append("## Fundamentos\n")
        lines.append(fundamentos + "\n")
    if comentario:
        lines.append("## Comentário Damásio\n")
        lines.append(comentario + "\n")
    lines.append("---")
    lines.append(f"Fonte: Damásio Juris — {url} "
                 "(citação permitida com atribuição; material de estudo/consulta).")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path


def append_catalogo(fm: dict, path: Path, url: str):
    titulo = (fm.get("title") or "").replace("|", "\\|")
    row = (f"| {fm.get('data_julgamento', '')} | {fm.get('tribunal', '')} "
           f"| {fm.get('processo', '')} | {fm.get('relator', '')} "
           f"| {fm.get('disciplina', '')} | {titulo} "
           f"| julgados/{path.parent.name}/{path.name} | {url} |\n")
    with CATALOGO.open("a", encoding="utf-8") as f:
        f.write(row)


def main() -> int:
    ap = argparse.ArgumentParser(description="Cataloga julgados do Damásio Juris em MD.")
    ap.add_argument("--termo", default="", help="termo de busca full-text (q)")
    ap.add_argument("--tribunal", action="append", choices=["STF", "STJ"],
                    help="pode repetir (STF/STJ)")
    ap.add_argument("--disciplina", default="", help="slug, ex.: direito-penal")
    ap.add_argument("--ano", type=int, default=0)
    ap.add_argument("--max-paginas", type=int, default=2)
    ap.add_argument("--max-julgados", type=int, default=0,
                    help="0 = sem limite (dentro das páginas)")
    ap.add_argument("--delay", type=float, default=1.6,
                    help="pausa entre pedidos, em segundos (>= 1.5)")
    args = ap.parse_args()
    if args.delay < 1.5:
        print("Aviso: delay elevado para 1.5 s (ritmo moderado).")
        args.delay = 1.5

    ensure_catalogo_header()
    done = catalogued_urls()
    novos = 0
    try:
        for page in range(1, args.max_paginas + 1):
            url = build_listing_url(args, page)
            print(f"[listagem p{page}] {url}")
            md = fetch(url, args.delay)
            urls = [u for u in listing_urls(md) if u not in done]
            print(f"  {len(urls)} julgados novos nesta página")
            if not urls:
                break
            for ju in urls:
                if args.max_julgados and novos >= args.max_julgados:
                    break
                print(f"[julgado] {ju}")
                body = fetch(ju, args.delay)
                fm = parse_frontmatter(body)
                if not fm.get("processo"):
                    print("  (sem frontmatter/processo — saltado)")
                    continue
                path = save_julgado(fm, body, ju)
                append_catalogo(fm, path, ju)
                done.add(ju)
                novos += 1
                print(f"  -> {path.relative_to(ROOT)}")
            if args.max_julgados and novos >= args.max_julgados:
                break
    except Blocked as e:
        print(f"BLOQUEIO: {e}. A parar sem contornar. "
              f"Catalogados nesta corrida: {novos}.", file=sys.stderr)
        return 3
    print(f"Concluído: {novos} julgado(s) novo(s) catalogado(s) "
          f"({date.today().isoformat()}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
