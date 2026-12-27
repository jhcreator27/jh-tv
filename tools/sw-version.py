#!/usr/bin/env python3
"""Genera automaticamente la versione del service worker dal contenuto del sito.
Calcola un'impronta di index.html, css/, js/, gfx.js, cr.js e la scrive in sw.js
come const V = "jhtv-<impronta>". Se nulla è cambiato, sw.js non viene toccato.
Scrive la stessa impronta come ?v=<impronta> negli indirizzi di CSS e JS in index.html,
così il browser scarica i file nuovi a ogni versione invece di riusare quelli in cache.
Uso: python3 tools/sw-version.py"""
import hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["index.html", "jhstudio.html", "admin.html", "canale.html", "live.html", "social.html", "rosanero.html", "privacy.html", "regia.html", "news.html", "redazione.html", "meteo.html", "talk.html"]  # pagine con ?v= negli indirizzi
INPUTS = PAGES + ["gfx.js", "cr.js", "offline.html"]
DIRS = ["css", "js"]
ASSET = re.compile(r'((?:src|href)="(?:css/[\w.-]+\.css|js/[\w.-]+\.js|gfx\.js|cr\.js))(?:\?v=[0-9a-f]+)?"')

def files():
    out = [os.path.join(ROOT, f) for f in INPUTS if os.path.exists(os.path.join(ROOT, f))]
    for d in DIRS:
        base = os.path.join(ROOT, d)
        for dp, _, fs in os.walk(base):
            for f in fs:
                out.append(os.path.join(dp, f))
    return sorted(out)

def fingerprint():
    h = hashlib.sha256()
    for p in files():
        h.update(os.path.relpath(p, ROOT).encode())
        data = open(p, "rb").read()
        if os.path.relpath(p, ROOT) in PAGES:  # l'impronta non deve dipendere dai ?v= che essa stessa scrive
            data = ASSET.sub(lambda m: m.group(1) + '"', data.decode("utf-8")).encode("utf-8")
        h.update(data)
    return h.hexdigest()[:10]

def main():
    sw_path = os.path.join(ROOT, "sw.js")
    sw = open(sw_path, encoding="utf-8").read()
    fp = fingerprint()
    new = f'jhtv-{fp}'
    for page in PAGES:
        ip = os.path.join(ROOT, page)
        if not os.path.exists(ip):
            continue
        html = open(ip, encoding="utf-8").read()
        html2 = ASSET.sub(lambda m: f'{m.group(1)}?v={fp}"', html)
        if html2 != html:
            open(ip, "w", encoding="utf-8").write(html2)
            print(f"{page}: indirizzi di CSS e JS con ?v={fp}")
    m = re.search(r'const V = "([^"]+)";', sw)
    if not m:
        sys.exit("sw.js: riga 'const V = ...' non trovata")
    if m.group(1) == new:
        print(f"sw.js già aggiornato: {new}")
        return
    sw = sw.replace(m.group(0), f'const V = "{new}";', 1)
    open(sw_path, "w", encoding="utf-8").write(sw)
    print(f"sw.js aggiornato: {m.group(1)} -> {new}")

if __name__ == "__main__":
    main()
