#!/usr/bin/env python3
"""Smoke test JH TV: pagine che si caricano, nessun errore JavaScript,
navigazione Diretta / On Demand / Originals, cambio canale, backup dati.
Dati esterni (Google, YouTube) sono simulati: il test non richiede rete.
Uso: python3 tests/smoke.py   (dalla cartella del sito)"""
import os, sys, subprocess, time, json, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9200 + (os.getpid() % 500)
CSV = open(os.path.join(ROOT, "tests", "fixtures", "libreria.csv"), encoding="utf-8").read()
PAGES = ["top", "ondemand", "originals", "jhtv", "community", "proponi", "profilo", "chisiamo", "lavora", "apexframe"]
BLOCK = ("docs.google", "googlesyndication", "ytimg", "ntfy", "youtube.com", "jasoncameron")

failures = []
def check(name, cond, detail=""):
    print(("OK   " if cond else "FAIL ") + name + (("  " + str(detail)) if detail and not cond else ""))
    if not cond: failures.append(name)

SHUFFLED = os.path.join(ROOT, "tests", "fixtures", "libreria_colonne_spostate.csv")

def make_ctx(b, w=1280, h=900, csv_text=None):
    ctx = b.new_context(viewport={"width": w, "height": h}, accept_downloads=True)
    def route(r):
        u = r.request.url
        if "gviz" in u and "Libreria" in u:
            return r.fulfill(status=200, body=csv_text or CSV, headers={"content-type": "text/csv"})
        if any(k in u for k in BLOCK):
            return r.fulfill(status=404, body="")
        if u.startswith("http://localhost"):
            return r.continue_()
        return r.fulfill(status=404, body="")
    ctx.route("**/*", route)
    return ctx

def open_page(ctx, base, hash_):
    errs = []
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"{base}/index.html#{hash_}", wait_until="commit")
    pg.wait_for_timeout(3500)
    return pg, errs

def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    base = f"http://localhost:{PORT}"
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for w in (1280, 390):
                ctx = make_ctx(b, w, 900 if w > 500 else 844)
                for name in PAGES:
                    pg, errs = open_page(ctx, base, name)
                    check(f"[{w}] pagina #{name} senza errori JS", not errs, errs[:2])
                    pg.close()

                # navigazione tra Diretta / On Demand / Originals
                pg, errs = open_page(ctx, base, "top")
                for key, page in (("ondemand", "ondemand"), ("originals", "originals"), ("top", "top")):
                    pg.click(f'.pgsw [data-pgsw={key}]')
                    pg.wait_for_timeout(700)
                    check(f"[{w}] barra sezioni porta a {key}",
                          pg.evaluate("document.body.dataset.page") == page,
                          pg.evaluate("document.body.dataset.page"))
                check(f"[{w}] nessun errore durante la navigazione", not errs, errs[:2])
                pg.close()

                if w == 1280:
                    # colonne della Libreria spostate: i titoli devono restare giusti
                    ctx2 = make_ctx(b, w, 900, open(SHUFFLED, encoding="utf-8").read())
                    pg, errs = open_page(ctx2, base, "ondemand")
                    pg.click('[data-odv="cat"]')
                    pg.wait_for_timeout(500)
                    titles = pg.evaluate("[...document.querySelectorAll('#odlist .odc b')].map(x=>x.textContent)")
                    check("Libreria con colonne spostate: titoli letti per intestazione",
                          titles[:3] == ["Video di prova 1", "Video di prova 2", "Video di prova 3"], titles)
                    pg.close()
                    ctx2.close()

                    # cambio canale e ultimo canale
                    pg, errs = open_page(ctx, base, "top")
                    pg.evaluate("chSwitch('azione')")
                    pg.wait_for_timeout(500)
                    check("cambio canale: pulsante ultimo canale visibile",
                          not pg.evaluate("document.getElementById('lastch').hidden"))
                    pg.evaluate("document.getElementById('lastch').click()")
                    pg.wait_for_timeout(500)
                    check("ultimo canale riporta al canale precedente",
                          "JH Azione" in pg.evaluate("document.getElementById('lastch').textContent"))
                    check("cambio canale senza errori", not errs, errs[:2])
                    pg.close()

                    # backup dati: esporta e importa
                    pg, errs = open_page(ctx, base, "profilo")
                    pg.evaluate("localStorage.setItem('jh_favch','[\"azione\"]')")
                    pg.wait_for_selector("[data-bk=exp]", timeout=5000)
                    with pg.expect_download() as d:
                        pg.click("[data-bk=exp]")
                    path = os.path.join(tempfile.mkdtemp(), "backup.json")
                    d.value.save_as(path)
                    data = json.load(open(path, encoding="utf-8"))
                    check("backup: il file contiene i preferiti",
                          data.get("data", {}).get("jh_favch") == '["azione"]', data)
                    pg.evaluate("localStorage.clear()")
                    pg.set_input_files("#bkFile", path)
                    pg.wait_for_timeout(1500)
                    check("backup: i preferiti tornano dopo l'importazione",
                          pg.evaluate("localStorage.getItem('jh_favch')") == '["azione"]')
                    check("backup senza errori", not errs, errs[:2])
                    pg.close()
                ctx.close()
            b.close()
    finally:
        srv.kill()
    print()
    if failures:
        print(f"{len(failures)} controlli falliti")
        sys.exit(1)
    print("Tutti i controlli superati")

if __name__ == "__main__":
    main()
