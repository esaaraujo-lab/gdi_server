#!/usr/bin/env python3
"""Pipeline do drivedepobre.com — roda no GitHub Actions, branch ddp-probe.

Etapas (ddp/ETAPA.txt):
  tudo  — desafio (Chrome real sob xvfb; fallback js-mode) + mapa da arvore
          + download de TODOS os PDF/EPUB + conversao para MD no padrao
          doutrinas (cartao + cap-NN-slug.md + INDICE.md por livro), com
          commit progressivo, orçamento de tempo e encadeamento de rodadas
          (o commit final sem [skip ci] dispara a proxima run).
  done  — nada a fazer (tudo convertido).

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

BASE = os.environ.get("DDP_BASE", "https://drivedepobre.com")
RAIZ = "0wIaJ0jgXOay"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0")

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, "resultados")
os.makedirs(SAIDA, exist_ok=True)
REL = open(os.path.join(SAIDA, "report.txt"), "w", encoding="utf-8")
COOKIE_JAR = {}          # nome -> valor (nunca logado em claro)
PAGINAS_SALVAS = {"n": 0}
INICIO = time.time()
ORCAMENTO_SEG = int(os.environ.get("DDP_ORCAMENTO", 18 * 60))  # p/ fase de downloads
LIMITE_LIVROS = int(os.environ.get("DDP_LIMITE", 60))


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


# ---------------------------------------------------------------- fase 4
class Chrome:
    """Chrome real (Playwright). headed sob xvfb; fallback headless."""

    def __init__(self):
        self.pw = None
        self.browser = None
        self.ctx = None
        self.page = None

    def iniciar(self):
        from playwright.sync_api import sync_playwright
        self.pw = sync_playwright().start()
        args = ["--disable-blink-features=AutomationControlled", "--no-sandbox",
                "--disable-dev-shm-usage"]
        # Chrome REAL do runner (canal "chrome") tem fingerprint muito melhor
        # para o Turnstile; fallback para o chromium embutido do playwright.
        for canal in ("chrome", None):
            for headless in (False, True):
                try:
                    kw = {"headless": headless, "args": args}
                    if canal:
                        kw["channel"] = canal
                    self.browser = self.pw.chromium.launch(**kw)
                    log("chrome lancado (canal=%s, headless=%s)"
                        % (canal or "chromium", headless))
                    break
                except Exception as e:
                    log("launch canal=%s headless=%s falhou: %s"
                        % (canal or "chromium", headless, str(e).splitlines()[0][:100]))
            if self.browser:
                break
        if not self.browser:
            raise RuntimeError("chrome nao abriu")
        # Sem override de UA: um UA de Windows num Chrome/Linux e' inconsistencia
        # que o Turnstile detecta. O UA genuíno do navegador sera' adotado pelo
        # urllib depois da resolucao do desafio (ver fase_chrome).
        self.ctx = self.browser.new_context(viewport={"width": 1280, "height": 800},
                                            locale="pt-BR")
        self.ctx.add_init_script(
            "Object.defineProperty(navigator,'webdriver',{get:()=>undefined});"
            "window.chrome = window.chrome || {runtime:{}};"
            "Object.defineProperty(navigator,'languages',{get:()=>['pt-BR','pt','en']});"
            "Object.defineProperty(navigator,'plugins',"
            "{get:()=>[{name:'Chrome PDF Plugin'},{name:'Chrome PDF Viewer'}]});")
        self.page = self.ctx.new_page()

    def resolver_desafio(self, url_alvo, max_seg=150):
        """Navega; no intersticio 'So um instante' resolve o Turnstile: espera o
        token (auto-solve), clica o widget se precisar, submete o form
        /desafio/verificar (proof=token) e aguarda a saida do intersticio."""
        try:
            self.page.goto(url_alvo, wait_until="domcontentloaded", timeout=60000)
        except Exception as e:
            log("goto: " + str(e).splitlines()[0][:120])
        inicio = time.time()
        passou = False
        clicou = False
        while time.time() - inicio < max_seg:
            time.sleep(5)
            try:
                t, u = self.page.title(), self.page.url
            except Exception:
                break
            if "/desafio" not in u and "instante" not in (t or "").lower():
                passou = True
                break
            log("  t+%ds: %s | %s" % (int(time.time() - inicio), u, t))
            # 1) token do turnstile presente (auto-solve)? -> submete o form
            try:
                tok = self.page.evaluate(
                    "() => { const i = document.querySelector("
                    "'input[name=\"cf-turnstile-response\"]'); return i ? i.value : ''; }")
            except Exception:
                tok = ""
            if tok:
                log("  token turnstile ok (%d chars) — submetendo /desafio/verificar" % len(tok))
                try:
                    r = self.page.evaluate(
                        "() => { const f = document.getElementById('ddp-desafio-form');"
                        " if (!f) return 'sem form';"
                        " document.querySelector('input[name=\"proof\"]').value ="
                        " document.querySelector('input[name=\"cf-turnstile-response\"]').value;"
                        " f.submit(); return 'ok'; }")
                    log("  submit: %s" % r)
                except Exception as e:
                    log("  submit: " + repr(e))
                time.sleep(6)
                continue
            # 2) sem token: clica o checkbox do widget (coordenada a esquerda)
            if not clicou:
                try:
                    el = self.page.locator("div.cf-turnstile")
                    if el.count() > 0:
                        b = el.first.bounding_box()
                        if b and b.get("width", 0) > 20:
                            x = b["x"] + 28
                            y = b["y"] + b["height"] / 2
                            self.page.mouse.click(x, y)
                            log("  cliquei no widget turnstile (%.0f,%.0f)" % (x, y))
                            clicou = True
                            time.sleep(9)
                            continue
                except Exception:
                    pass
            # 3) apos 45s sem passar: recarrega (novo token) e permite novo clique
            if time.time() - inicio > 45:
                try:
                    self.page.reload(wait_until="domcontentloaded", timeout=45000)
                    log("  recarreguei a pagina")
                    clicou = False
                except Exception:
                    pass
        return passou

    def eval(self, js, arg=None):
        return self.page.evaluate(js, arg)

    def cookies(self):
        return self.ctx.cookies() if self.ctx else []

    def fechar(self):
        for f in (lambda: self.browser.close(), lambda: self.pw.stop()):
            try:
                f()
            except Exception:
                pass


# JS: varre UMA pasta via fetch dentro do navegador (cookies automaticos).
JS_SCAN = """
async (fid) => {
  const out = [];
  let raw0 = null, erro = null;
  let offset = 0;
  while (true) {
    let r;
    try {
      r = await fetch('/api/livros/' + fid + '?offset=' + offset + '&limit=10',
                      {headers: {'X-Requested-With': 'XMLHttpRequest'}});
    } catch (e) { return {error: 'fetch: ' + e, items: out, raw0}; }
    if (!r.ok) return {error: 'HTTP ' + r.status, items: out, raw0};
    const d = await r.json();
    if (offset === 0) raw0 = d;
    let items = null;
    if (Array.isArray(d)) items = d;
    else if (d && typeof d === 'object') {
      for (const k of ['items','data','files','children','results','folders']) {
        if (Array.isArray(d[k])) { items = d[k]; break; }
      }
    }
    if (items === null) return {error: 'formato', keys: d ? Object.keys(d) : null,
                                items: out, raw0};
    out.push(...items);
    if (items.length < 10 || offset >= 300) break;
    offset += 10;
    await new Promise(res => setTimeout(res, 700));
  }
  return {items: out, raw0};
}
"""


def fase_chrome(tree_vazia):
    """Abre Chrome, resolve o desafio, e (se preciso) mapeia a arvore no navegador.
    Devolve (chrome|None, tree_no_browser|None)."""
    log("== FASE 4: Chrome real para o Turnstile")
    chrome = None
    try:
        chrome = Chrome()
        chrome.iniciar()
    except Exception as e:
        log("chrome indisponivel: " + repr(e))
        return None, None
    try:
        passou = chrome.resolver_desafio(BASE + "/livros/" + RAIZ)
        log("desafio: %s" % ("PASSOU" if passou else "nao confirmado"))
        try:
            estado = {"final_url": chrome.page.url, "title": chrome.page.title()}
            html = chrome.page.content()
            estado["html_len"] = len(html)
            salvar("final.html", html)
            salvar("chrome-estado.json", json.dumps(
                {**estado,
                 "cookies": [{"name": c["name"],
                              "value": (c["value"][:4] + "***") if len(c.get("value", "")) > 4 else "***"}
                             for c in chrome.cookies()]},
                ensure_ascii=False, indent=1))
            log("estado: " + json.dumps(estado, ensure_ascii=False)[:300])
        except Exception as e:
            log("estado: " + repr(e))
        for c in chrome.cookies():
            if c.get("name") and c.get("value"):
                COOKIE_JAR[c["name"]] = c["value"]
        log("cookies do chrome carregados: %s" % sorted(COOKIE_JAR))
        # urllib passa a usar o UA genuíno do navegador (consistencia p/ o WAF)
        try:
            global UA
            UA = chrome.eval("() => navigator.userAgent")
            log("UA do navegador adotado: %s" % UA[:90])
        except Exception as e:
            log("ua sync: " + repr(e))
        # amostra da API no navegador (revela o formato real dos itens)
        try:
            api = chrome.eval(
                "async () => { const r = await fetch('/api/livros/%s?offset=0&limit=10',"
                "{headers:{'X-Requested-With':'XMLHttpRequest'}});"
                "return {status: r.status, body: await r.text()}; }" % RAIZ)
            log("API no navegador: HTTP %s | %s chars" % (api.get("status"), len(api.get("body") or "")))
            if api.get("body"):
                salvar("api-browser.json", api["body"])
                log("  corpo: " + api["body"][:600])
        except Exception as e:
            log("api browser: " + repr(e))
    except Exception as e:
        log("fase chrome: " + repr(e))

    tree_browser = None
    if tree_vazia:
        log("== FASE 4b: mapear arvore DENTRO do navegador")
        tree_browser = mapear_no_browser(chrome)
    return chrome, tree_browser


def mapear_no_browser(chrome):
    """BFS das pastas usando fetch do proprio navegador. Devolve tree."""
    tree = {"folders": [], "files": [], "brutos": []}
    if not chrome or not chrome.page:
        return tree
    vistos = set()

    def norm_id(iid):
        s = str(iid or "")
        if s.startswith("/livros/"):
            s = s[len("/livros/"):]
        return s

    def varrer(fid, caminho, prof):
        if prof > 3 or fid in vistos or not fid:
            return []
        vistos.add(fid)
        try:
            r = chrome.eval(JS_SCAN, fid)
        except Exception as e:
            log("  " * prof + "eval falhou em %s: %r" % (fid, e))
            return []
        if not isinstance(r, dict):
            log("  " * prof + "resposta inesperada: %r" % (r,))
            return []
        if r.get("error"):
            log("  " * prof + "erro em %s: %s" % (fid, r["error"]))
            return []
        if r.get("raw0") is not None and len(tree["brutos"]) < 6:
            tree["brutos"].append({"url": "/api/livros/" + fid, "json": r["raw0"]})
            log("RAW0: " + json.dumps(r["raw0"], ensure_ascii=False)[:1000])
        subpastas = []
        items = r.get("items") or []
        for it in items:
            if not isinstance(it, dict):
                continue
            if len(tree["brutos"]) < 8:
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
        log("  " * prof + "[%s] %d itens" % (fid, len(items)))
        return subpastas

    fila = [(RAIZ, "", 0)]
    while fila:
        fid, cam, prof = fila.pop(0)
        for sid, spath in varrer(fid, cam, prof):
            fila.append((sid, spath, prof + 1))
        time.sleep(0.8)
    salvar("tree-browser.json", json.dumps(tree, ensure_ascii=False, indent=1))
    log("RESUMO browser: pastas=%d arquivos=%d" % (len(tree["folders"]), len(tree["files"])))
    return tree


# ---------------------------------------------------------------- fase 5
def fase_mapa_urllib():
    log("== FASE 5: mapear arvore /livros/" + RAIZ + " (urllib)")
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
                if len(tree["brutos"]) < 8:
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
    return tree


def tree_do_repo():
    """Reaproveita tree.json de run anterior (commitada na branch)."""
    p = os.path.join(SAIDA, "tree.json")
    if not os.path.exists(p):
        return None
    try:
        t = json.load(open(p, encoding="utf-8"))
        if t.get("files") or t.get("folders"):
            log("tree.json do repo reaproveitado: pastas=%d arquivos=%d"
                % (len(t.get("folders", [])), len(t.get("files", []))))
            return t
    except Exception as e:
        log("tree.json invalido: " + repr(e))
    return None


# ---------------------------------------------------------------- commit
def commit_progresso(msg, skip_ci=True):
    repo = os.path.abspath(os.path.join(AQUI, ".."))
    try:
        subprocess.run(["git", "add", "-A", "ddp"], cwd=repo,
                       capture_output=True, text=True, timeout=60)
        r = subprocess.run(["git", "commit", "-m", msg + (" [skip ci]" if skip_ci else "")],
                           cwd=repo, capture_output=True, text=True, timeout=60)
        if r.returncode != 0:
            return False
        p = subprocess.run(["git", "push", "origin", "HEAD:ddp-probe"], cwd=repo,
                           capture_output=True, text=True, timeout=120)
        if p.returncode == 0:
            log("  [git] " + msg)
            return True
        log("  [git] push falhou: " + (p.stderr or "").strip()[:150])
    except Exception as e:
        log("  [git] erro: " + repr(e))
    return False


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


def slug_livro(conv, nome, fid):
    """Slug do livro; adiciona sufixo do id so' em colisao de livros distintos."""
    base = conv.slugify(nome)
    pasta = os.path.join(conv.LIVROS_DIR, base)
    if not os.path.isdir(pasta):
        return base
    try:
        fonte = open(os.path.join(pasta, "INDICE.md"), encoding="utf-8").read()
    except Exception:
        fonte = ""
    if ("/livros/" + str(fid)) in fonte:
        return base  # mesmo livro ja convertido
    return (base + "-" + str(fid)[:6])[:64]


def baixar_e_converter(arq, itens_brutos):
    """Baixa um ficheiro da arvore e converte para MD. Devolve 'ok'/'ocr'/'falha'."""
    import converter
    fid = str(arq.get("id") or "")
    nome = os.path.basename(str(arq.get("path") or "")) or ("livro-" + fid)
    livro = os.path.splitext(nome)[0].strip() or ("livro-" + fid)
    slug = slug_livro(converter, livro, fid)
    url_page = BASE + "/livros/" + fid

    # 1) pagina do ficheiro (link de download fresco)
    st, corpo, _ = tentar(url_page, referer=BASE + "/livros/" + RAIZ, timeout=60)
    html = corpo.decode("utf-8", "replace") if (st == 200 and corpo) else ""
    if PAGINAS_SALVAS["n"] < 2 and html:
        salvar("pagina-arquivo-%d.html" % PAGINAS_SALVAS["n"], html)
        PAGINAS_SALVAS["n"] += 1
    cand = descobrir_links(html) if html else []
    if not cand:
        # fallback: pagina de download dedicada (/download/<id>) — e' onde o
        # link real do CDN aparece (drivedepobre.download)
        st2, corpo2, _ = tentar(BASE + "/download/" + fid, referer=BASE + "/livros/" + RAIZ, timeout=60)
        html2 = corpo2.decode("utf-8", "replace") if (st2 == 200 and corpo2) else ""
        if html2:
            if PAGINAS_SALVAS["n"] < 4:
                salvar("pagina-download-%d.html" % PAGINAS_SALVAS["n"], html2)
                PAGINAS_SALVAS["n"] += 1
            cand = descobrir_links(html2)

    # 2) downloadUrl do proprio item da API (fallback)
    it = itens_brutos.get(fid) or {}
    for k in ("downloadUrl", "download_url", "url", "link", "file", "src", "cdnUrl"):
        v = it.get(k)
        if v and str(v).startswith("http"):
            cand.insert(0, str(v))
    if not cand:
        raise RuntimeError("nenhum link de download (HTTP %s, %d bytes de pagina)" % (st, len(html)))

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

    # fids processados em runs anteriores (PENDENTES-OCR / FALHAS) — evita
    # retratar para sempre livros digitalizados ou com falha deterministica
    reg_txt = ""
    for nome_reg in ("PENDENTES-OCR.md", "FALHAS.md"):
        try:
            reg_txt += open(os.path.join(converter.LIVROS_DIR, nome_reg),
                            encoding="utf-8").read()
        except Exception:
            pass

    def fid_registado(fid):
        return bool(fid) and ("(%s)" % fid) in reg_txt

    def contabilizar():
        """Livros validos ainda nao convertidos nem registados."""
        restam = 0
        for arq in arquivos:
            nome = os.path.basename(str(arq.get("path") or ""))
            if not re.search(r"\.(pdf|epub)$", nome, re.I):
                continue
            fid = str(arq.get("id") or "")
            livro = os.path.splitext(nome)[0].strip() or ("livro-" + fid)
            if converter.ja_convertido(slug_livro(converter, livro, fid)):
                continue
            if fid_registado(fid):
                continue
            restam += 1
        return restam

    feitos = 0
    falhas_seguidas = 0
    MAX_FALHAS = 5
    for i, arq in enumerate(arquivos):
        if feitos >= LIMITE_LIVROS:
            log("limite de %d livros nesta ronda — a proxima run continua" % LIMITE_LIVROS)
            break
        if time.time() - INICIO > ORCAMENTO_SEG:
            log("orçamento de %ds atingido — encerro e a proxima run continua" % ORCAMENTO_SEG)
            break
        nome = os.path.basename(str(arq.get("path") or ""))
        if not re.search(r"\.(pdf|epub)$", nome, re.I):
            log("[%d/%d] ignora (nao PDF/EPUB): %s" % (i + 1, len(arquivos), nome))
            continue
        fid = str(arq.get("id") or "")
        livro = os.path.splitext(nome)[0].strip() or ("livro-" + fid)
        slug = slug_livro(converter, livro, fid)
        if converter.ja_convertido(slug):
            log("[%d/%d] ja convertido: %s" % (i + 1, len(arquivos), livro))
            continue
        if fid_registado(fid):
            log("[%d/%d] ja processado (registo OCR/falha): %s" % (i + 1, len(arquivos), livro))
            continue
        if falhas_seguidas >= MAX_FALHAS:
            log("circuit breaker: %d falhas seguidas — parando" % MAX_FALHAS)
            break
        log("[%d/%d] %s (id=%s)" % (i + 1, len(arquivos), livro, fid))
        try:
            res = baixar_e_converter(arq, itens_brutos)
            if res in ("ok", "ocr"):
                feitos += 1
                falhas_seguidas = 0
            else:
                falhas_seguidas += 1
        except Exception as e:
            log("  ERRO: " + repr(e))
            converter.registar("FALHAS.md", "- **%s** (%s): %r" % (livro, fid, e))
            falhas_seguidas += 1
        time.sleep(2.0)
    gerar_indice_geral(converter)

    restam = contabilizar()
    estado = {"feitos": feitos, "restam": restam,
              "gerado": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())}
    salvar("estado.json", json.dumps(estado, ensure_ascii=False, indent=1))
    if restam > 0:
        commit_progresso("ddp: ronda concluida (%d livros; %d restantes)" % (feitos, restam))
    else:
        with open(os.path.join(AQUI, "ETAPA.txt"), "w", encoding="utf-8") as f:
            f.write("done\n")
        commit_progresso("ddp: CONCLUIDO — %d livro(s) nesta ronda, 0 restantes" % feitos)
    log("== FIM da ronda (%d livro(s), %d restantes)" % (feitos, restam))


# ---------------------------------------------------------------- xvfb
def reexec_sob_xvfb():
    """Se nao ha DISPLAY e o xvfb-run existe, re-executa este script sob xvfb."""
    if os.environ.get("DDP_XVFB") == "1" or os.environ.get("DISPLAY"):
        return
    try:
        subprocess.run(["which", "xvfb-run"], capture_output=True, check=True)
    except Exception:
        return
    env = dict(os.environ, DDP_XVFB="1")
    log("re-executando sob xvfb-run (Chrome headed)...")
    REL.close()
    os.execvpe("xvfb-run", ["xvfb-run", "-a", sys.executable,
                            os.path.abspath(__file__)], env)


# ---------------------------------------------------------------- main
def main():
    reexec_sob_xvfb()
    etapa = "tudo"
    try:
        etapa = open(os.path.join(AQUI, "ETAPA.txt"), encoding="utf-8-sig").read().strip() or "tudo"
    except Exception:
        pass
    log("== ddp main | etapa=%s | %s UTC" % (etapa, time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime())))
    try:
        ip = urllib.request.urlopen("https://api.ipify.org", timeout=15).read().decode()
        log("IP do runner: " + ip)
    except Exception as e:
        log("ip: " + repr(e))

    if etapa == "done":
        log("etapa=done — nada a fazer")
        log("== FIM")
        return

    fase_acesso_direto()
    d = fase_desafio()
    if d:
        fase_post_js(d)

    tree = tree_do_repo() or fase_mapa_urllib()
    chrome = None
    if not tree.get("files") and not tree.get("folders"):
        log("mapeamento vazio — abrindo Chrome...")
        chrome, tree_browser = fase_chrome(tree_vazia=True)
        if tree_browser and (tree_browser.get("files") or tree_browser.get("folders")):
            tree = tree_browser
            salvar("tree.json", json.dumps(tree, ensure_ascii=False, indent=1))
            commit_progresso("ddp: tree mapeada no browser (pastas=%d arquivos=%d)"
                             % (len(tree.get("folders", [])), len(tree.get("files", []))))
        else:
            # mesmo sem mapa, o chrome pode ter deixado cookies uteis
            tree = fase_mapa_urllib()
            if tree.get("files") or tree.get("folders"):
                commit_progresso("ddp: tree mapeada via urllib (pastas=%d arquivos=%d)"
                                 % (len(tree.get("folders", [])), len(tree.get("files", []))))
    elif etapa == "tudo":
        # cookies frescos ajudam nos downloads: abre o chrome so' p/ desafio
        log("tree reaproveitada; abrindo Chrome apenas para cookies frescos...")
        try:
            chrome, _ = fase_chrome(tree_vazia=False)
        except Exception as e:
            log("chrome opcional falhou: " + repr(e))

    if etapa == "tudo":
        fase_tudo(tree)
    else:
        log("(etapa %s — so diagnostico)" % etapa)
    if chrome:
        chrome.fechar()
    log("== FIM")


main()
