#!/usr/bin/env python3
"""Campagna Kickstarter di APEX FRAME: nascosta senza link ufficiale, visibile solo se configurata.
Verifica anche che Guarda, La mia lista e Condividi restino funzionanti. Nessuna rete richiesta.
Uso: python3 tests/apex-campagna.py  (dalla cartella del sito)"""
import os, sys, subprocess, time, importlib.util
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("smoke", os.path.join(ROOT, "tests", "smoke.py"))
sm = importlib.util.module_from_spec(spec); spec.loader.exec_module(sm)
APEX_CSV = sm.CSV.replace("Video di prova 1", "APEX FRAME – Corto di prova 1").replace("Video di prova 2", "APEX FRAME – Corto di prova 2").replace("Video di prova 3", "APEX FRAME – Corto di prova 3")
CFG = "window.JHTV_CAMPAIGNS={apexframe:{url:'https://www.kickstarter.com/projects/prova/apex-frame',title:'Titolo di prova',desc:'Descrizione di prova'}}"
PORT = 9300 + (os.getpid() % 300)
fails = []
def check(name, cond):
    print(("OK   " if cond else "FAIL ") + name)
    if not cond: fails.append(name)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w in (1280, 390):
            for cfg in (False, True):
                ctx = sm.make_ctx(b, w, 900 if w > 500 else 844, csv_text=APEX_CSV)
                if cfg: ctx.add_init_script(CFG)
                pg, errs = sm.open_page(ctx, f"http://localhost:{PORT}", "apexframe")
                tag = f"[{w}] {'con' if cfg else 'senza'} campagna"
                check(tag + ": nessun errore JS", not errs)
                ks = pg.locator("#apxks").is_visible(); card = pg.locator("#apxksc").is_visible()
                check(tag + ": pulsante e scheda " + ("visibili" if cfg else "nascosti"), ks == cfg and card == cfg)
                if cfg:
                    check(tag + ": link ufficiale in nuova scheda", pg.get_attribute("#apxks", "target") == "_blank" and "kickstarter.com" in pg.get_attribute("#apxks", "href"))
                    check(tag + ": scheda con dicitura Campagna attiva", "Campagna attiva" in pg.text_content("#apxksc"))
                    kb = pg.locator("#apxks").bounding_box(); pb = pg.locator("#apxplay").bounding_box()
                    check(tag + ": Kickstarter sotto Guarda su smartphone, accanto su desktop", (kb["y"] >= pb["y"] + pb["height"] - 1) if w < 600 else abs(kb["y"] - pb["y"]) < 4)
                pg.click("#apxmy"); check(tag + ": La mia lista si attiva", pg.get_attribute("#apxmy", "aria-pressed") == "true")
                pg.click("#apxshare"); pg.wait_for_timeout(300)
                check(tag + ": Condividi la pagina non dà errori", not errs)
                pg.click("#apxplay"); pg.wait_for_timeout(600)
                check(tag + ": Guarda l'ultimo corto apre la pagina del video", pg.evaluate("location.hash").startswith("#guarda/") and not errs)
                pg.close(); ctx.close()
        b.close()
finally:
    srv.terminate()
print("\nTutti i controlli campagna superati" if not fails else f"\n{len(fails)} controlli falliti")
sys.exit(1 if fails else 0)
