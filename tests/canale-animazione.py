#!/usr/bin/env python3
"""Canale JH Animazione (5°): nel menu, nella Guida TV a 6 righe, titolo della pagina, tasto 5,
e i titoli con categoria «Animazione» finiscono nel canale. Nessuna rete richiesta.
Uso: python3 tests/canale-animazione.py  (dalla cartella del sito)"""
import os, sys, subprocess, time, importlib.util
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("smoke", os.path.join(ROOT, "tests", "smoke.py"))
sm = importlib.util.module_from_spec(spec); spec.loader.exec_module(sm)
ANI_CSV = open(os.path.join(ROOT, "tests", "fixtures", "libreria_animazione.csv"), encoding="utf-8").read()
PORT = 9600 + (os.getpid() % 300)
fails = []
def check(name, cond):
    print(("OK   " if cond else "FAIL ") + name)
    if not cond: fails.append(name)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = sm.make_ctx(b, 1280, 900, csv_text=ANI_CSV)  # desktop
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"http://localhost:{PORT}/index.html?ch=animazione", wait_until="commit")
        pg.wait_for_timeout(3500)
        check("canale animazione: nessun errore JS", not errs)
        check("titolo della pagina: JH Animazione", "JH Animazione" in pg.title())
        check("menu canali: voce Animazione presente", pg.locator('.chsw a[data-ch="animazione"]').count() == 1)
        check("Guida TV: sul canale Animazione compare il canale 1 (JH Animazione)", pg.text_content("#ech1n") == "5JH Animazione")
        check("Guida TV: riga del canale con i cartoni", "Cartone di prova" in pg.text_content("#erow5") or "Cartone di prova" in pg.text_content("#erow"))
        pg.goto(f"http://localhost:{PORT}/index.html", wait_until="commit"); pg.wait_for_timeout(3000)
        check("Guida TV dalla home: quinto canale elencato", pg.text_content("#ech5n") == "5JH Animazione")
        pg.goto(f"http://localhost:{PORT}/index.html#jhtv", wait_until="commit"); pg.wait_for_timeout(2500)
        check("Guida TV (Dirette): quinta riga visibile", pg.locator("#ech5n").is_visible() and pg.evaluate("document.getElementById('ech5n').closest('button').getBoundingClientRect().height") >= 44)
        pg.goto(f"http://localhost:{PORT}/index.html", wait_until="commit"); pg.wait_for_timeout(2500)
        pg.keyboard.press("5"); pg.wait_for_timeout(1200)
        check("tasto 5 passa al canale Animazione", "ch=animazione" in pg.url or "animazione" in pg.evaluate("document.documentElement.className"))
        check("nessun errore JS dopo il cambio", not errs)
        b.close()
finally:
    srv.terminate()
print("\nTutti i controlli del canale Animazione superati" if not fails else f"\n{len(fails)} controlli falliti")
sys.exit(1 if fails else 0)
