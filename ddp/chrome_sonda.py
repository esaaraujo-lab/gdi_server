#!/usr/bin/env python3
"""Abre o drivedepobre em Chromium real (xvfb) para resolver o desafio.
Salva: /tmp/ddp-chrome-full.json (cookies completos + API, NAO commitado)
       ddp/resultados/chrome-estado.json (versao mascarada, commitada)
       ddp/resultados/final.html
"""
import asyncio
import json
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, "resultados")
URL = "https://drivedepobre.com/livros/0wIaJ0jgXOay"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0")


def mascarar(cookies):
    out = []
    for c in cookies:
        c = dict(c)
        v = c.get("value") or ""
        c["value"] = (v[:4] + "***") if len(v) > 4 else "***"
        out.append(c)
    return out


async def main():
    estado = {"final_url": None, "title": None, "cookies": [], "api": None, "html_len": 0}
    try:
        from playwright.async_api import async_playwright
        async with async_playwright() as p:
            browser = await p.chromium.launch(
                headless=False, args=["--disable-blink-features=AutomationControlled"])
            ctx = await browser.new_context(user_agent=UA,
                                            viewport={"width": 1280, "height": 800},
                                            locale="pt-BR")
            page = await ctx.new_page()
            try:
                await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
            except Exception as e:
                print("goto:", e, flush=True)
            for i in range(12):
                await page.wait_for_timeout(5000)
                try:
                    t, u = await page.title(), page.url
                except Exception:
                    break
                print("t+%ds: %s | %s" % ((i + 1) * 5, u, t), flush=True)
                if "/desafio" not in u and "instante" not in (t or "").lower():
                    break
            try:
                fl = page.frame_locator("iframe[src*='challenges.cloudflare.com']")
                box = fl.locator("input[type='checkbox'], label.ctp-checkbox-label")
                if await box.count() > 0:
                    await box.first.click(timeout=5000)
                    print("cliquei no turnstile", flush=True)
                    await page.wait_for_timeout(12000)
            except Exception as e:
                print("turnstile:", e, flush=True)
            try:
                estado["final_url"] = page.url
                estado["title"] = await page.title()
                html = await page.content()
                estado["html_len"] = len(html)
                with open(os.path.join(SAIDA, "final.html"), "w", encoding="utf-8") as f:
                    f.write(html)
            except Exception as e:
                print("content:", e, flush=True)
            try:
                estado["cookies"] = await ctx.cookies()
            except Exception as e:
                print("cookies:", e, flush=True)
            try:
                data = await page.evaluate(
                    "async () => { const r = await fetch('/api/livros/0wIaJ0jgXOay?offset=0&limit=10', "
                    "{headers: {'X-Requested-With': 'XMLHttpRequest'}}); return await r.text(); }")
                estado["api"] = data[:200000]
                print("API_IN_BROWSER: " + str(data)[:400], flush=True)
            except Exception as e:
                print("api browser:", e, flush=True)
            await browser.close()
    except Exception as e:
        print("chrome_sonda:", e, flush=True)

    with open("/tmp/ddp-chrome-full.json", "w", encoding="utf-8") as f:
        json.dump(estado, f, ensure_ascii=False)
    masc = dict(estado)
    masc["cookies"] = mascarar(estado.get("cookies", []))
    masc["api"] = None  # api completa vai para api-browser.json via main.py
    with open(os.path.join(SAIDA, "chrome-estado.json"), "w", encoding="utf-8") as f:
        json.dump(masc, f, ensure_ascii=False)
    print("estado salvo; cookies:", [c["name"] for c in estado.get("cookies", [])], flush=True)


asyncio.run(main())
