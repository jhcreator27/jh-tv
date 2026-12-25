#!/usr/bin/env python3
"""Regia → catalogo: senza app Google configurata resta il modulo bozze; con l'app configurata
blocca i duplicati, invia i film nuovi, le modifiche e le rimozioni. Nessuna rete richiesta.
Uso: python3 tests/regia-catalogo.py  (dalla cartella del sito)"""
import os, sys, subprocess, time, importlib.util
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("smoke", os.path.join(ROOT, "tests", "smoke.py"))
sm = importlib.util.module_from_spec(spec); spec.loader.exec_module(sm)
APP = "https://script.google.com/macros/s/PROVA_123/exec"
PORT = 9700 + (os.getpid() % 200)
fails = []
def check(n, c):
    print(("OK   " if c else "FAIL ") + n)
    if not c: fails.append(n)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
def page(b, with_app):
    ctx = sm.make_ctx(b, 1280, 900)
    if not with_app:  # la Regia reale ha l'app configurata: per provare il modulo bozze la togliamo
        ctx.add_init_script("new MutationObserver((l,o)=>{const m=document.querySelector('meta[name=jhtv-libreria-app-url]');if(m){m.content='';o.disconnect()}}).observe(document,{childList:true,subtree:true})")
    if with_app:
        ctx.add_init_script("new MutationObserver((l,o)=>{const m=document.querySelector('meta[name=jhtv-libreria-app-url]');if(m){m.content='%s';o.disconnect()}}).observe(document,{childList:true,subtree:true})" % APP)
    ctx.add_init_script("window.__opened=[];window.open=(u)=>{window.__opened.push(u);return null}")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://localhost:{PORT}/regia.html", wait_until="commit"); pg.wait_for_timeout(3500)
    pg.click("#qaVid"); pg.wait_for_timeout(300)
    return ctx, pg, errs
def fill(pg, title, ch, url):
    pg.fill("#rd-name", title); pg.fill("#rd-channel", ch); pg.select_option("#rd-category", "Animazione")
    pg.fill("#rd-duration", "90"); pg.fill("#rd-url", url); pg.click("#rd-save"); pg.wait_for_timeout(300)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx, pg, errs = page(b, False)
        check("senza app: pulsante «Salva bozza», catalogo nascosto", pg.text_content("#rd-save") == "Salva bozza" and not pg.locator("#rd-cat-sec").is_visible())
        fill(pg, "Bozza locale", "Canale Y", "")
        check("senza app: bozza salvata, nessun invio a Google", "Bozza salvata" in pg.text_content("#rd-status") and pg.evaluate("window.__opened.length") == 0)
        check("senza app: nessun errore JS", not errs); ctx.close()

        ctx, pg, errs = page(b, True)
        check("con app: pulsante «Salva nel catalogo» e catalogo visibile", pg.text_content("#rd-save") == "Salva nel catalogo" and pg.locator("#rd-cat-sec").is_visible())
        fill(pg, "Senza link", "Canale Y", "")
        check("con app: senza link YouTube non invia", pg.evaluate("window.__opened.length") == 0)
        fill(pg, "Altro titolo", "Canale Y", "https://youtu.be/dQw4w9WgXc0")
        check("con app: video già in Libreria bloccato come duplicato", "già nel catalogo" in pg.text_content("#rd-status") and pg.evaluate("window.__opened.length") == 0)
        fill(pg, "Film nuovo", "Canale Y", "https://youtu.be/abcdefghijk")
        op = pg.evaluate("window.__opened")
        q = parse_qs(urlparse(op[-1]).query) if op else {}
        check("con app: film nuovo inviato all'app Google con i dati giusti", bool(op) and op[-1].startswith(APP) and q.get("action") == ["add"] and q.get("title") == ["Film nuovo"] and q.get("seconds") == ["5400"] and q.get("view") == ["libreria"])
        # dal link: titolo pulito, canale e durata dal player (YouTube finto); non tocca i campi scritti a mano
        pg.evaluate("window.YT={Player:function(d,o){this.getDuration=()=>3725;this.getVideoData=()=>o.videoId==='bloccatobbb'?{}:{title:'Il drago di fuoco (Film completo in italiano HD) #fantasy',author:'Canale Prova'};this.pauseVideo=this.mute=this.playVideo=()=>{};if(o.videoId==='bloccatobbb')setTimeout(()=>o.events.onError({data:150}),0)}}")
        pg.click("#rd-close"); pg.click("#qaVid"); pg.fill("#rd-url", "https://youtu.be/zyxwvutsrqp?si=x"); pg.wait_for_timeout(700)
        v = [pg.input_value("#rd-" + k) for k in ("name", "channel", "duration", "category")]
        check("dal link: campi compilati da YouTube", v == ["Il drago di fuoco", "Canale Prova", "01:02:05", "Fantasy"])
        if v[0] != "Il drago di fuoco": print("    ", v)
        pg.fill("#rd-name", "Scritto a mano"); pg.fill("#rd-url", "https://youtu.be/bloccatobbb"); pg.wait_for_timeout(700)
        check("dal link: video non incorporabile segnalato, titolo a mano intatto", "non partirebbe" in pg.inner_text("#rd-yt-st") and pg.input_value("#rd-name") == "Scritto a mano")
        pg.fill("#rd-url", "https://youtu.be/dQw4w9WgXc0"); pg.wait_for_timeout(300)
        check("dal link: doppione segnalato subito", "È già nel catalogo" in pg.inner_text("#rd-yt-st"))
        pg.fill("#rd-cat-q", "prova"); pg.wait_for_timeout(200)
        check("catalogo: ricerca mostra i titoli della Libreria", pg.locator("#rd-cat li").count() >= 1)
        pg.locator("#rd-cat li").first.get_by_role("button", name="Modifica").first.click(); pg.wait_for_timeout(200)
        pg.fill("#rd-name", "Video di prova 1 restaurato"); pg.click("#rd-save"); pg.wait_for_timeout(300)
        q = parse_qs(urlparse(pg.evaluate("window.__opened")[-1]).query)
        check("catalogo: modifica inviata come update con la chiave del video", q.get("action") == ["update"] and len(q.get("key", [""])[0]) == 11)
        pg.on("dialog", lambda d: d.accept())
        pg.fill("#rd-cat-q", "prova"); pg.wait_for_timeout(200)
        pg.locator("#rd-cat li").first.get_by_role("button", name="Rimuovi").first.click(); pg.wait_for_timeout(300)
        q = parse_qs(urlparse(pg.evaluate("window.__opened")[-1]).query)
        check("catalogo: rimozione inviata come disable (nessuna cancellazione)", q.get("action") == ["disable"])
        check("con app: nessun errore JS", not errs); ctx.close()
        b.close()
finally:
    srv.terminate()
print("\nTutti i controlli Regia → catalogo superati" if not fails else f"\n{len(fails)} controlli falliti")
sys.exit(1 if fails else 0)
