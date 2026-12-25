#!/usr/bin/env python3
"""Sonda + pipeline do drivedepobre.com — roda no GitHub Actions, branch ddp-probe.

Etapas (ddp/ETAPA.txt):
  probe — diagnostico: acesso, desafio, mapa da arvore e amostra de download
  tudo  — mapa + download de TODOS os PDF/EPUB + conversao para MD no padrao
          doutrinas (cartao + cap-NN-slug.md + INDICE.md por livro), com commit
          progressivo e retomada (livros ja convertidos sao saltados).

Resultados: ddp/resultados/ (diagnostico) e ddp/livros-md/ (MDs convertidos).
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://drivedepobre.com"
RAIZ = "0wIaJ0jgXOay"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0")

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, "resultados")
os.makedirs(SAIDA, exist_ok=True)
REL = open(os.path.join(SAIDA, "report.txt"), "w", encoding="utf-8")
COOKIE_JAR = {}          # nome -> valor (nunca logado em claro)
PAGINAS_SALVAS = {"n": 0}


def log(msg):
    print(msg, flush=True)
    REL.write(str(msg) + "\n")
    REL.flush()


def salvar(nome, conteudo):
    if isinstance(conteudo, str):
        conteudo = conteudo.encode("utf-8", "replace")
    with open(os.path.join(SAIDA, nome), "wb") as f:
        f.write(conteudo)


def cookie_hdr():
    return "; ".join(k + "=" + v for k, v in COOKIE_JAR.items())


def pedir(url, dados=None, referer=None, json_accept=False, timeout=40, metodo=None):
    h = {"User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9"}
    if COOKIE_JAR:
        h["Cookie"] = cookie_hdr()
    if referer:
        h["Referer"] = referer
    if json_accept:
        h["Accept"] = "application/json, text/plain, */*"
        h["X-Requested-With"] = "XMLHttpRequest"
    data = None
    if dados is not None:
        data = urllib.parse.urlencode(dados).encode()
        h["Content-Type"] = "application/x-www-form-urlencoded"
    r = urllib.request.Request(url, data=data, headers=h, method=metodo)
    return urllib.request.urlopen(r, timeout=timeout)


def tentar(url, **kw):
    try:
        resp = pedir(url, **kw)
        return resp.status, resp.read(), resp.headers
    except urllib.error.HTTPError as e:
        try:
            corpo = e.read()
        except Exception:
            corpo = b""
        return e.code, corpo, e.headers
    except Exception as e:
        return -1, repr(e).encode(), None


def guardar_setcookie(headers):
    if headers is None:
        return
    try:
        for sc in headers.get_all("Set-Cookie") or []:
            par = sc.split(";", 1)[0]
            if "=" in par:
                k, v = par.split("=", 1)
                COOKIE_JAR[k.strip()] = v.strip()
    except Exception as e:
        log("set-cookie parse: " + repr(e))


# ---------------------------------------------------------------- fase 1
def fase_acesso_direto():
    log("== FASE 1: acesso direto (sem cookie)")
    alvos = [
        ("robots", BASE + "/robots.txt", {}),
        ("html_livros", BASE + "/livros/" + RAIZ, {}),
        ("api_livros", BASE + "/api/livros/" + RAIZ + "?offset=0&limit=10",
         {"json_accept": True}),
    ]
    for nome, url, kw in alvos:
        st, corpo, hdrs = tentar(url, referer=BASE + "/", **kw)
        guardar_setcookie(hdrs)
        log("%s -> HTTP %s | %d bytes" % (nome, st, len(corpo or b"")))
        if nome == "html_livros" and st == 200 and corpo:
            salvar("html-direto.html", corpo)
        if nome == "api_livros" and st == 200 and corpo:
            salvar("api-sem-cookie.json", corpo)
            log("  corpo: " + corpo[:400].decode("utf-8", "replace"))
        time.sleep(1.0)


# ---------------------------------------------------------------- fase 2
def fase_desafio():
    log("== FASE 2: pagina do desafio")
    url = BASE + "/desafio?next=" + urllib.parse.quote("/livros/" + RAIZ, safe="")
    st, corpo, hdrs = tentar(url, referer=BASE + "/")
    guardar_setcookie(hdrs)
    html = corpo.decode("utf-8", "replace") if corpo else ""
    log("GET /desafio -> HTTP %s | %d bytes | cookies: %s"
        % (st, len(html), sorted(COOKIE_JAR)))
    salvar("desafio.html", html)
    if st != 200 or not html:
        return None
    modo = re.search(r'data-mode="([^"]+)"', html)
    sitekey = re.search(r'data-sitekey="([^"]+)"', html)
    action = re.search(r'<form[^>]*action="([^"]+)"', html)
    inputs = re.findall(r"<input[^>]*>", html)
    proof = re.search(r'<meta name="ddp-proof" content="([^"]+)"', html)
    log("modo=%s | sitekey=%s | action=%s | inputs=%d | proof=%s" % (
        modo.group(1) if modo else "?",
        (sitekey.group(1)[:20] + "...") if sitekey else "nenhum",
        action.group(1) if action else "?",
        len(inputs),
        ("%d chars" % len(proof.group(1))) if proof else "nenhum"))
    for tag in inputs[:12]:
        log("  input: " + re.sub(r'value="[^"]{25,}"', 'value="..."', tag))
    return {
        "html": html,
        "inputs": inputs,
        "proof": proof.group(1) if proof else None,
        "action": action.group(1) if action else "/desafio/verificar",
    }


# ---------------------------------------------------------------- fase 3
def fase_post_js(d):
    log("== FASE 3: POST js-mode (/desafio/verificar)")
    if not d.get("proof"):
        log("sem proof no meta (modo turnstile) — pulando POST")
        return
    campos = {}
    for tag in d["inputs"]:
        nm = re.search(r'name="([^"]+)"', tag)
        vl = re.search(r'value="([^"]*)"', tag)
        if nm:
            campos[nm.group(1)] = vl.group(1) if vl else ""
    campos["proof"] = d["proof"]
    campos.setdefault("next", "/livros/" + RAIZ)
    resumo = {k: (v[:20] + "..." if len(v) > 20 else v) for k, v in campos.items()}
    log("campos do POST: " + json.dumps(resumo, ensure_ascii=False))
    alvo = d["action"]
    if alvo.startswith("/"):
        alvo = BASE + alvo
    st, corpo, hdrs = tentar(alvo, dados=campos,
                             referer=BASE + "/desafio?next=" + urllib.parse.quote("/livros/" + RAIZ, safe=""))
    guardar_setcookie(hdrs)
    log("POST %s -> HTTP %s | cookies agora: %s" % (alvo, st, sorted(COOKIE_JAR)))
    st2, corpo2, _ = tentar(BASE + "/api/livros/" + RAIZ + "?offset=0&limit=10",
                            referer=BASE + "/livros/" + RAIZ, json_accept=True)
    log("API com cookies -> HTTP %s | %d bytes" % (st2, len(corpo2 or b"")))
    if st2 == 200 and corpo2:
        salvar("api-pos-verificar.json", corpo2)
        log("  corpo: " + corpo2[:600].decode("utf-8", "replace"))


# ---------------------------------------------------------------- fase 4
def fase_chrome():
    log("== FASE 4: Chrome real (xvfb) para o Turnstile")
    try:
        r = subprocess.run([sys.executable, os.path.join(AQUI, "chrome_sonda.py")],
                           capture_output=True, text=True, timeout=420)
        if r.stdout:
            log(r.stdout[-4000:])
        if r.returncode != 0:
            log("chrome_sonda rc=%d stderr: %s" % (r.returncode, (r.stderr or "")[-1500:]))
    except Exception as e:
        log("chrome falhou: " + repr(e))
    p = "/tmp/ddp-chrome-full.json"
    if not os.path.exists(p):
        p = os.path.join(SAIDA, "chrome-estado.json")  # versao mascarada
    if os.path.exists(p):
        try:
            est = json.load(open(p, encoding="utf-8"))
            for c in est.get("cookies", []):
                if c.get("name") and "***" not in str(c.get("value", "")):
                    COOKIE_JAR[c["name"]] = c.get("value", "")
            log("cookies do chrome carregados: %s" % sorted(COOKIE_JAR))
            api = est.get("api")
            if api:
                salvar("api-browser.json", api)
        except Exception as e:
            log("ler estado do chrome: " + repr(e))


# ---------------------------------------------------------------- fase 5
def fase_mapa():
    log("== FASE 5: mapear arvore /livros/" + RAIZ)
    tree = {"folders": [], "files": [], "brutos": []}
    vistos = set()

    def extrair_items(d):
        if isinstance(d, list):
            return d
        if isinstance(d, dict):
            if d.get("error") or d.get("challenge"):
                return None
            for k in ("items", "data", "files", "children", "results", "folders"):
                if isinstance(d.get(k), list):
                    return d[k]
        return None

    def norm_id(iid):
        s = str(iid or "")
        if s.startswith("/livros/"):
            s = s[len("/livros/"):]
        return s

    def varrer(fid, caminho, prof):
        if prof > 3 or fid in vistos or not fid:
            return []
        vistos.add(fid)
        subpastas = []
        offset = 0
        while True:
            url = (BASE + "/api/livros/" + fid + "?offset=" + str(offset) + "&limit=10")
            st, corpo, _ = tentar(url, referer=BASE + "/livros/" + RAIZ, json_accept=True)
            if st != 200 or not corpo:
                log("  " * prof + "HTTP %s em %s off=%d" % (st, fid, offset))
                break
            try:
                d = json.loads(corpo.decode("utf-8", "replace"))
            except Exception as e:
                log("  " * prof + "json invalido: " + repr(e))
                break
            if offset == 0 and not tree["brutos"]:
                tree["brutos"].append({"url": url, "json": d})
                log("RAW0: " + json.dumps(d, ensure_ascii=False)[:1000])
            items = extrair_items(d)
            if items is None:
                chaves = list(d.keys()) if isinstance(d, dict) else type(d).__name__
                log("  " * prof + "formato? chaves: %s" % chaves)
                break
            for it in items:
                if not isinstance(it, dict):
                    continue
                if len(tree["brutos"]) < 6:
                    tree["brutos"].append({"item": it})
                nome = it.get("name") or it.get("title") or it.get("fileName") or "?"
                iid = it.get("id") or it.get("folderId") or it.get("fileId") or ""
                is_dir = bool(it.get("isFolder") or it.get("is_folder")
                              or str(it.get("type", "")).lower() in ("folder", "dir", "directory"))
                ent = {"path": (caminho + "/" + str(nome)).strip("/"),
                       "id": norm_id(iid),
                       "size": it.get("sizeBytes") or it.get("size") or it.get("size_bytes")}
                if is_dir:
                    tree["folders"].append(ent)
                    subpastas.append((ent["id"], ent["path"]))
                    log("  " * prof + "DIR  %s  id=%s" % (ent["path"], ent["id"]))
                else:
                    tree["files"].append(ent)
                    log("  " * prof + "FILE %s  id=%s size=%s" % (ent["path"], ent["id"], ent["size"]))
            log("  " * prof + "[%s] off=%d +%d" % (fid, offset, len(items)))
            if len(items) < 10 or offset >= 300:
                break
            offset += 10
            time.sleep(1.2)
        return subpastas

    fila = [(RAIZ, "", 0)]
    while fila:
        fid, cam, prof = fila.pop(0)
        for sid, spath in varrer(fid, cam, prof):
            fila.append((sid, spath, prof + 1))
        time.sleep(1.0)

    salvar("tree.json", json.dumps(tree, ensure_ascii=False, indent=1))
    log("RESUMO: pastas=%d arquivos=%d" % (len(tree["folders"]), len(tree["files"])))

    for b in tree["brutos"]:
        item = b.get("item") if isinstance(b, dict) else None
        if isinstance(item, dict):
            for k, v in item.items():
                if any(s in k.lower() for s in ("url", "link", "download", "cdn", "token", "s3")) and v:
                    log("  campo %s = %s" % (k, str(v)[:160]))
    return tree


# ---------------------------------------------------------------- fase 6 (probe)
def fase_amostra(tree):
    log("== FASE 6: amostra de download")
    arquivos = tree.get("files") or []
    if not arquivos:
        log("nenhum arquivo mapeado — nada a testar")
        return
    alvo = None
    for f in arquivos:
        if re.search(r"\.(pdf|epub|zip|rar)", str(f.get("path", "")), re.I):
            alvo = f
            break
    if alvo is None:
        alvo = arquivos[0]
    log("alvo da amostra: " + json.dumps(alvo, ensure_ascii=False)[:500])
    fid = str(alvo.get("id") or "")

    st, corpo, _ = tentar(BASE + "/livros/" + fid, referer=BASE + "/livros/" + RAIZ)
    log("pagina do arquivo -> HTTP %s | %d bytes" % (st, len(corpo or b"")))
    html = corpo.decode("utf-8", "replace") if corpo else ""
    if html:
        salvar("amostra-pagina-arquivo.html", html)
        cand = descobrir_links(html)
        for l in cand[:10]:
            log("  link candidato: " + l[:160])
        baixaveis = [l for l in cand if ".pdf" in l.lower()] or cand[:1]
        if baixaveis:
            try:
                dados = baixar_arquivo(baixaveis[0], referer=BASE + "/livros/" + fid)
                log("download OK: %d bytes — %s" % (len(dados), baixaveis[0][:120]))
                salvar("amostra.bin", dados[:2000000])
                validar_amostra(dados)
            except Exception as e:
                log("download falhou: " + repr(e))
    log("== FIM da amostra")


def validar_amostra(dados):
    if dados[:4] == b"%PDF":
        try:
            import fitz
            doc = fitz.open(stream=dados, filetype="pdf")
            txt = "\n".join(doc[i].get_text() for i in range(min(5, doc.page_count)))
            log("PDF: paginas=%d | primeiras 5 pgs: %d chars" % (doc.page_count, len(txt)))
            salvar("amostra-texto.txt", txt[:5000])
        except Exception as e:
            log("extracao falhou: " + repr(e))
    elif dados[:2] == b"PK":
        log("EPUB/ZIP valido (assinatura PK)")
    else:
        log("formato desconhecido: %r" % dados[:12])


# ---------------------------------------------------------------- commit
def commit_progresso(msg):
    repo = os.path.abspath(os.path.join(AQUI, ".."))
    try:
        subprocess.run(["git", "add", "-A", "ddp"], cwd=repo,
                       capture_output=True, text=True, timeout=60)
        r = subprocess.run(["git", "commit", "-m", msg + " [skip ci]"], cwd=repo,
                           capture_output=True, text=True, timeout=60)
        if r.returncode != 0:
            return  # nada para commitar
        p = subprocess.run(["git", "push", "origin", "HEAD:ddp-probe"], cwd=repo,
                           capture_output=True, text=True, timeout=120)
        if p.returncode == 0:
            log("  [git] " + msg)
        else:
            log("  [git] push falhou: " + (p.stderr or "").strip()[:150])
    except Exception as e:
        log("  [git] erro: " + repr(e))


# ---------------------------------------------------------------- fase 7 (tudo)
def descobrir_links(html):
    brutos = (re.findall(r'href="([^"]+)"', html)
              + re.findall(r'"(https?://[^"]+)"', html)
              + re.findall(r'data-[a-z-]+="([^"]+)"', html))
    cand = []
    for l in brutos:
        l = l.strip().replace("&amp;", "&")
        if l.startswith("//"):
            l = "https:" + l
        elif l.startswith("/"):
            l = BASE + l
        if not l.startswith("http"):
            continue
        low = l.lower()
        if any(x in low for x in (".pdf", ".epub", "download", ".download", "cdn", "/file")):
            if l not in cand:
                cand.append(l)
    prio = [l for l in cand if ".pdf" in l.lower() or ".epub" in l.lower()]
    for l in prio:
        cand.remove(l)
    return prio + cand


def baixar_arquivo(url, referer=None, tentativas=4):
    for i in range(tentativas):
        st, corpo, _ = tentar(url, referer=referer, timeout=300)
        if st == 200 and corpo and len(corpo) > 1000:
            return corpo
        if st == 429:
            espera = 20 * (i + 1)
            log("  429 — esperando %ds" % espera)
            time.sleep(espera)
            continue
        if st in (502, 503, 504):
            time.sleep(8)
            continue
        raise RuntimeError("download HTTP %s (%d bytes)" % (st, len(corpo or b"")))
    raise RuntimeError("download: tentativas esgotadas (429)")


def baixar_e_converter(arq, itens_brutos):
    """Baixa um ficheiro da arvore e converte para MD. Devolve 'ok'/'ocr'/'falha'."""
    import converter
    fid = str(arq.get("id") or "")
    nome = os.path.basename(str(arq.get("path") or "")) or ("livro-" + fid)
    livro = os.path.splitext(nome)[0].strip() or ("livro-" + fid)
    slug = converter.slugify(livro)
    url_page = BASE + "/livros/" + fid

    st, corpo, _ = tentar(url_page, referer=BASE + "/livros/" + RAIZ, timeout=60)
    html = corpo.decode("utf-8", "replace") if (st == 200 and corpo) else ""
    if PAGINAS_SALVAS["n"] < 2 and html:
        salvar("pagina-arquivo-%d.html" % PAGINAS_SALVAS["n"], html)
        PAGINAS_SALVAS["n"] += 1

    cand = descobrir_links(html)
    it = itens_brutos.get(fid) or {}
    for k in ("url", "downloadUrl", "download_url", "link", "file", "src", "cdnUrl"):
        v = it.get(k)
        if v and str(v).startswith("http"):
            cand.insert(0, str(v))
    if not cand:
        raise RuntimeError("nenhum link de download na pagina (HTTP %s, %d bytes)" % (st, len(html)))

    dados = None
    erros = []
    for l in cand[:4]:
        try:
            log("  baixando: " + l[:120])
            dados = baixar_arquivo(l, referer=url_page)
            break
        except Exception as e:
            erros.append("%s -> %r" % (l[:60], e))
    if dados is None:
        raise RuntimeError("falhou todos os candidatos: " + " | ".join(erros)[:300])

    meta = {"livro": livro, "fonte": url_page}
    ext = ".epub" if (nome.lower().endswith(".epub") or ".epub" in cand[0].lower()) else ".pdf"
    if ext == ".pdf" and not dados[:5].startswith(b"%PDF"):
        if dados[:5].startswith(b"PK\x03\x04"):
            ext = ".epub"
        else:
            raise RuntimeError("conteudo baixado nao e PDF nem EPUB (%r...)" % dados[:12])
    if ext == ".epub":
        caps = converter.converter_epub(dados, meta)
    else:
        caps = converter.converter_pdf(dados, meta)
        if caps is None:
            converter.registar("PENDENTES-OCR.md",
                               "- **%s** (%s) — %s paginas, sem camada de texto" % (livro, fid, meta.get("paginas", "?")))
            log("  sem texto (digitalizado) — registrado como pendente de OCR")
            return "ocr"
    n, kb, _ = converter.escrever_livro(slug, livro, caps, meta)
    converter.registar("RESUMO.md",
                       "- **%s** — %s pag → %d caps, %d KB MD (fonte %s)"
                       % (livro, meta.get("paginas", "-"), n, kb, fid))
    log("  convertido: %d caps, %d KB" % (n, kb))
    commit_progresso("ddp: %s → %d caps MD" % (livro[:60], n))
    return "ok"


def gerar_indice_geral(conv):
    raiz = conv.LIVROS_DIR
    if not os.path.isdir(raiz):
        return
    linhas = ["# Livros (drivedepobre) — Índice", "",
              "Fonte: https://drivedepobre.com/livros/%s — conversao automatica para MD" % RAIZ, ""]
    n = 0
    for pasta in sorted(os.listdir(raiz)):
        ind = os.path.join(raiz, pasta, "INDICE.md")
        if os.path.isfile(ind):
            titulo = pasta
            try:
                primeira = open(ind, encoding="utf-8").readline().lstrip("#").strip()
                if primeira:
                    titulo = primeira
            except Exception:
                pass
            n += 1
            linhas.append("- [%s](%s/INDICE.md)" % (titulo, pasta))
    linhas += ["", "Total: %d livro(s) convertidos." % n]
    with open(os.path.join(raiz, "INDICE.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(linhas) + "\n")


def fase_tudo(tree):
    import converter
    arquivos = tree.get("files") or []
    log("== FASE 7: baixar + converter tudo (%d ficheiros mapeados)" % len(arquivos))
    itens_brutos = {}
    for b in tree.get("brutos") or []:
        it = b.get("item") if isinstance(b, dict) else None
        if isinstance(it, dict):
            iid = str(it.get("id") or it.get("fileId") or "")
            if iid:
                itens_brutos[iid] = it

    feitos = 0
    falhas_seguidas = 0
    MAX_FALHAS = 5
    LIMITE = 40
    for i, arq in enumerate(arquivos):
        if feitos >= LIMITE:
            log("limite de %d livros nesta ronda — proxima run continua" % LIMITE)
            break
        nome = os.path.basename(str(arq.get("path") or ""))
        if not re.search(r"\.(pdf|epub)$", nome, re.I):
            log("[%d/%d] ignora (nao PDF/EPUB): %s" % (i + 1, len(arquivos), nome))
            continue
        livro = os.path.splitext(nome)[0].strip() or ("livro-" + str(arq.get("id")))
        slug = converter.slugify(livro)
        if converter.ja_convertido(slug):
            log("[%d/%d] ja convertido: %s" % (i + 1, len(arquivos), livro))
            continue
        if falhas_seguidas >= MAX_FALHAS:
            log("circuit breaker: %d falhas seguidas — parando" % MAX_FALHAS)
            break
        log("[%d/%d] %s (id=%s)" % (i + 1, len(arquivos), livro, arq.get("id")))
        try:
            res = baixar_e_converter(arq, itens_brutos)
            if res in ("ok", "ocr"):
                feitos += 1
                falhas_seguidas = 0
            else:
                falhas_seguidas += 1
        except Exception as e:
            log("  ERRO: " + repr(e))
            converter.registar("FALHAS.md", "- **%s** (%s): %r" % (livro, arq.get("id"), e))
            falhas_seguidas += 1
        time.sleep(2.0)
    gerar_indice_geral(converter)
    commit_progresso("ddp: fim da ronda — %d livro(s) processado(s)" % feitos)
    log("== FIM da ronda (%d livro(s))" % feitos)


# ---------------------------------------------------------------- main
def main():
    etapa = "probe"
    try:
        etapa = open(os.path.join(AQUI, "ETAPA.txt"), encoding="utf-8-sig").read().strip() or "probe"
    except Exception:
        pass
    log("== ddp main | etapa=%s | %s UTC" % (etapa, time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime())))
    try:
        ip = urllib.request.urlopen("https://api.ipify.org", timeout=15).read().decode()
        log("IP do runner: " + ip)
    except Exception as e:
        log("ip: " + repr(e))

    fase_acesso_direto()
    d = fase_desafio()
    if d:
        fase_post_js(d)
    tree = fase_mapa()
    if not tree["files"] and not tree["folders"]:
        log("mapeamento vazio — tentando Chrome...")
        fase_chrome()
        tree = fase_mapa()
    if etapa == "tudo":
        fase_tudo(tree)
    else:
        fase_amostra(tree)
    log("== FIM")


main()
