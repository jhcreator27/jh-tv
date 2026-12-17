#!/usr/bin/env python3
"""Genera automaticamente la versione del service worker dal contenuto del sito.
Calcola un'impronta di index.html, css/, js/, gfx.js, cr.js e la scrive in sw.js
come const V = "jhtv-<impronta>". Se nulla è cambiato, sw.js non viene toccato.
Uso: python3 tools/sw-version.py"""
import hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INPUTS = ["index.html", "gfx.js", "cr.js"]
DIRS = ["css", "js"]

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
        h.update(open(p, "rb").read())
    return h.hexdigest()[:10]

def main():
    sw_path = os.path.join(ROOT, "sw.js")
    sw = open(sw_path, encoding="utf-8").read()
    new = f'jhtv-{fingerprint()}'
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
