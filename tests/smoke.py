#!/usr/bin/env python3
"""Smoke test JH TV: pagine che si caricano, nessun errore JavaScript,
navigazione Diretta / On Demand / Originals, cambio canale, backup dati.
Dati esterni (Google, YouTube) sono simulati: il test non richiede rete.
Uso: python3 tests/smoke.py   (dalla cartella del sito)"""
import os, re, sys, subprocess, time, json, tempfile, http.server, threading
from datetime import datetime
from urllib.parse import parse_qs
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 9200 + (os.getpid() % 500)
CSV = open(os.path.join(ROOT, "tests", "fixtures", "libreria.csv"), encoding="utf-8").read()
PAGES = ["top", "ondemand", "originals", "jhtv", "community", "proponi", "profilo", "chisiamo", "contatti", "lavora", "legale", "apexframe", "rawffame", "jhtv-ufficiale", "associazioni"]
BLOCK = ("docs.google", "googlesyndication", "ytimg", "ntfy", "youtube.com", "jasoncameron")

failures = []
def check(name, cond, detail=""):
    print(("OK   " if cond else "FAIL ") + name + (("  " + str(detail)) if detail and not cond else ""))
    if not cond: failures.append(name)

SHUFFLED = os.path.join(ROOT, "tests", "fixtures", "libreria_colonne_spostate.csv")

def make_ctx(b, w=1280, h=900, csv_text=None, user_agent=None):
    ctx = b.new_context(viewport={"width": w, "height": h}, accept_downloads=True, timezone_id="Europe/Rome", **({"user_agent":user_agent} if user_agent else {}))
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

def check_christmas_guide(browser, base):
    holiday_csv = CSV.rstrip() + "\n" + "\n".join(
        f"{title},Test,https://www.youtube.com/watch?v={video},2:00:00,Film,Natale,SI,,Famiglia,{rights},,JH STUDIOS,20/12/2026"
        for title, video, rights in [
            ("Film di Natale di prova", "XmasTEST001", "Proprio"),
            ("Film di Natale da verificare", "XmasTEST002", "Da verificare"),
            ("Film di Natale bloccato", "XmasTEST003", "Bloccato"),
        ]
    )
    ctx = make_ctx(browser, 390, 844, holiday_csv)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.clock.set_fixed_time(datetime.fromisoformat("2026-12-24T23:59:59+01:00"))
    pg.goto(f"{base}/index.html?regia=1#jhtv", wait_until="domcontentloaded")
    pg.wait_for_function("window.__regia.lib()?.some(x => x.vid === 'XmasTEST001')")
    for day in (25, 26):
        pg.clock.set_fixed_time(datetime.fromisoformat(f"2026-12-{day}T00:00:00+01:00"))
        pg.wait_for_function(
            "(day) => {const t = document.querySelector('#erow .eb.on b')?.textContent || '';"
            "return t.includes('Film di Natale') && t.startsWith('Replica') === (day === 26)}",
            arg=day,
        )
        plan = pg.evaluate("(d) => window.__regia.build(new Date(2026, 11, d, 12), 'jhtv')", day)
        check(f"{day} dicembre: solo film di Natale idonei, dalle 00:00 alle 24:00",
              plan[0][0] == "00:00" and plan[-1][5] + plan[-1][6]/60 == 1440
              and {row[3] for row in plan} == {"XmasTEST001", "XmasTEST002"}, plan[:2])
    pg.clock.set_fixed_time(datetime.fromisoformat("2026-12-27T00:00:00+01:00"))
    pg.wait_for_function("!document.querySelector('#erow')?.textContent.includes('Film di Natale')")
    check("Natale: ritorno al palinsesto ordinario dopo il 26, senza errori JS", not errs, errs)
    ctx.close()

    ctx = make_ctx(browser, 390, 844)
    pg = ctx.new_page()
    pg.clock.set_fixed_time(datetime.fromisoformat("2026-12-25T09:00:00+01:00"))
    pg.goto(f"{base}/index.html#top", wait_until="domcontentloaded")
    heading = pg.locator("#tv .idn h2", has_text="Buon Natale da JH TV")
    button = pg.locator("#tv [data-go]")
    heading.or_(button).wait_for(timeout=7000)
    if button.count():
        button.click(timeout=5000)
    heading.wait_for(timeout=7000)
    check("Diretta: cartello natalizio se non ci sono titoli natalizi idonei",
          not pg.locator("#ytp").count())
    ctx.close()

def check_boot_pages():
    """Lo script iniziale di index.html (pagina decisa prima del primo disegno) deve conoscere le stesse pagine del router."""
    import re
    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    js = open(os.path.join(ROOT, "js", "jhtv-main.js"), encoding="utf-8").read()
    router = re.findall(r'"?([\w-]+)"?:\{t:"', re.search(r"const PAGES=\{(.*?)\};", js).group(1))
    boot = re.findall(r'"([\w-]+)"', re.search(r"P=\[(.*?)\]", html).group(1))
    check("avvio: stesse pagine del router", boot == router, f"{boot} != {router}")
    for k in router:
        check(f"avvio: regola che nasconde '{k}' fin dal primo disegno", f"body:not([data-page={k}])" in html)

def check_profile(browser, base):
    """Profilo: schede, La mia lista (togli/annulla, filtri, ordine, non disponibili), Continua, Promemoria, tastiera."""
    head = CSV.splitlines()[0]
    rows = [("Zeta film", "ProfZeta001", "1:30:00", "Commedia"), ("Alfa documentario", "ProfAlfa002", "0:40:00", "Documentari"),
            ("Mondo grande", "ProfMond003", "2:20:00", "Commedia"), ("Beta corto", "ProfBeta004", "0:20:00", "Documentari")]
    csv_text = head + "\n" + "\n".join(f"{t},da Canale,https://www.youtube.com/watch?v={v},{d},Film,Normale,SI,,{c},Proprio,,JH STUDIOS,1/12/2026,,," for t, v, d, c in rows) + "\n"
    ctx = make_ctx(browser, 1280, 900, csv_text)
    pg, errs = open_page(ctx, base, "home")
    pg.wait_for_function("window.jhLib().filter(x => x.vid).length >= 4")
    vids = pg.evaluate("window.jhLib().filter(x => x.vid).slice(0, 4).map(x => x.vid)")
    pg.evaluate("""v => { localStorage.setItem('jh_mylist', JSON.stringify(v.slice(0, 3).concat(['ZZZZZZZZZZZ'])));
      localStorage.setItem('jh_od', JSON.stringify({[v[0]]: {t: 600, d: 3600, at: Date.now()}, [v[1]]: {t: 3600, d: 3600, at: Date.now() - 1000}}));
      localStorage.setItem('jh_rems', JSON.stringify([{vid: v[2], at: Date.now() + 36e5, t: 'Prova', ch: 'jhtv'}]));
      localStorage.removeItem('jh_pftab') }""", vids)
    pg.goto(f"{base}/index.html#profilo", wait_until="domcontentloaded")
    pg.wait_for_selector(".pfgl .pfit")
    my = lambda: pg.evaluate("JSON.parse(localStorage.getItem('jh_mylist'))")
    check("profilo: si apre su «La mia lista» con i titoli disponibili", pg.locator(".pfgl .pfit").count() == 3)
    check("profilo: avviso dei titoli non più disponibili", pg.locator("[data-pf=gone]").count() == 1)
    pg.click("[data-pf=gone]")
    check("profilo: titoli non disponibili tolti", my() == vids[:3], my())
    pg.click(".pfundo [data-pf=undo]")
    check("profilo: «Annulla» li rimette", len(my()) == 4, my())
    pg.click(".pfit .pfx >> nth=0")
    check("profilo: la × toglie il titolo dalla lista", vids[0] not in my() and pg.locator(".pfgl .pfit").count() == 2, my())
    pg.click(".pfundo [data-pf=undo]")
    check("profilo: «Annulla» lo rimette nello stesso posto", my()[:3] == vids[:3], my())
    pg.select_option("[data-ps='1']", "az")
    t = pg.evaluate("[...document.querySelectorAll('.pfgl .phk b')].map(x => x.textContent)")
    check("profilo: ordine A–Z", t == sorted(t, key=str.lower), t)
    pg.select_option("[data-ps=d]", "s")
    durs = pg.evaluate("[...document.querySelectorAll('.pfgl [data-v]')].map(b => (window.jhLib().find(x => x.vid === b.dataset.v) || {}).dur)")
    check("profilo: filtro «Meno di 1 ora»", all(d is not None and d < 3600 for d in durs), durs)
    pg.select_option("[data-ps=d]", "")
    pg.focus(".pftabs [data-pt=lista]")
    pg.keyboard.press("ArrowRight")
    check("profilo: frecce della tastiera tra le schede", pg.evaluate("document.activeElement.dataset.pt") == "cont"
          and pg.get_attribute(".pftabs [data-pt=cont]", "aria-selected") == "true")
    check("profilo: Continua mostra solo i video non finiti", pg.locator(".pfgl .pfit").count() == 1)
    check("profilo: i video finiti sono in «Visti di recente»", pg.locator("#ph-pseen .phk").count() == 1)
    pg.click(".pfgl .pfx")
    od = pg.evaluate("JSON.parse(localStorage.getItem('jh_od'))")
    check("profilo: togliere da Continua lo segna come visto (vale anche sugli altri dispositivi)", od[vids[0]]["t"] == od[vids[0]]["d"], od)
    pg.click(".pfundo [data-pf=undo]")
    check("profilo: «Annulla» lo rimette in Continua", pg.evaluate("JSON.parse(localStorage.getItem('jh_od'))")[vids[0]]["t"] == 600)
    pg.click(".pftabs [data-pt=rem]")
    check("profilo: promemoria elencati", pg.locator(".profrem li").count() == 1)
    pg.click("[data-pf=auto]")
    check("profilo: «Cambia canale» si accende sul singolo promemoria", pg.evaluate("JSON.parse(localStorage.getItem('jh_rems'))[0].auto") is True and pg.get_attribute("[data-pf=auto]", "aria-checked") == "true")
    pg.click("[data-pf=unrem]")
    check("profilo: un promemoria si toglie da solo", pg.locator(".profrem li").count() == 0
          and pg.evaluate("JSON.parse(localStorage.getItem('jh_rems'))") == [])
    pg.click(".pftabs [data-pt=seg]"); pg.click("[data-pf=favch][data-v=news]")
    check("profilo: canale preferito dalla scheda Seguiti", pg.evaluate("localStorage.getItem('jh_favch')") == '["news"]' and pg.get_attribute("[data-pf=favch][data-v=news]", "aria-pressed") == "true")
    pg.click(".pftabs [data-pt=altro]")
    check("profilo: «Esplora JH TV» con i collegamenti", pg.locator(".pfgrid .pft").count() >= 8)
    check("profilo: la scheda scelta viene ricordata", pg.evaluate("localStorage.getItem('jh_pftab')") == "altro")
    pg.evaluate("localStorage.setItem('jh_pftab', 'lista')")
    pg.reload(wait_until="domcontentloaded")
    pg.wait_for_selector(".pfgl .pfit", timeout=10000)
    check("profilo aperto direttamente: la lista compare quando arriva il catalogo", pg.locator(".pfgl .pfit").count() == 3)
    pg.evaluate("v => localStorage.setItem('jh_mylist', JSON.stringify([v]))", vids[0])
    pg.goto(f"{base}/index.html?lista={vids[1]},{vids[2]},sbagliato#profilo", wait_until="domcontentloaded"); pg.wait_for_selector(".pfgift", timeout=10000)
    pg.click("[data-pf=shadd]")
    check("profilo: lista ricevuta da un amico aggiunta senza doppioni", my() == [vids[1], vids[2], vids[0]] and "lista=" not in pg.url and pg.locator(".pfgift").count() == 0, my())
    n = pg.evaluate("Date.now() + 36e5"); pg.evaluate("([v, n]) => localStorage.setItem('jh_rems', JSON.stringify([{vid: v, at: n, t: 'Prova, con virgola', ch: 'azione'}]))", [vids[0], n]); pg.click(".pftabs [data-pt=rem]")
    with pg.expect_download() as d: pg.click("[data-pf=ics]")
    ics = open(d.value.path(), encoding="utf-8").read()
    check("profilo: promemoria nel calendario", "BEGIN:VEVENT" in ics and "Prova\\, con virgola su JH Azione" in ics and "TRIGGER:-PT5M" in ics, ics)
    check("profilo senza errori", not errs, errs[:2])
    ctx.close()
    # Il tuo anno: solo a cavallo di Capodanno; conta i video dell'anno giusto; sul telefono i filtri sono raccolti
    ctx = make_ctx(browser, 390, 844, csv_text)
    ctx.add_init_script("""(()=>{const D=Date,q=new D(2027,0,3,21,0).getTime()-D.now();window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+q]))}static now(){return D.now()+q}}})()""")
    pg, errs = open_page(ctx, base, "home"); pg.wait_for_function("window.jhLib().filter(x => x.vid).length >= 4")
    v2 = pg.evaluate("window.jhLib().filter(x => x.vid).slice(0, 4).map(x => x.vid)")
    pg.evaluate("""v => { const t = new Date(2026, 11, 20, 22).getTime(); localStorage.setItem('jh_mylist', JSON.stringify(v));
      localStorage.setItem('jh_od', JSON.stringify({[v[0]]: {t: 3600, d: 3600, at: t}, [v[1]]: {t: 3600, d: 3600, at: t}, [v[2]]: {t: 1800, d: 3600, at: t}, [v[3]]: {t: 3600, d: 3600, at: new Date(2027, 0, 2).getTime()}})) }""", v2)
    pg.goto(f"{base}/index.html#profilo", wait_until="commit"); pg.reload(wait_until="commit"); pg.wait_for_selector(".pfri")
    check("profilo: «Riprendi» in cima alla lista e filtri raccolti sul telefono", pg.get_attribute(".pfri [data-v]", "data-v") == v2[2] and not pg.locator("[data-ps='1']").is_visible())
    pg.click(".pftabs [data-pt=anno]"); pg.wait_for_timeout(500); an = pg.inner_text(".annot")
    check("il tuo anno: a gennaio riassume l'anno appena finito", "2 h 30 min" in an and "2 video" in an and "di sera" in an and "2026" in pg.inner_text("[data-pt=anno]"), an)
    check("il tuo anno: l'immagine è disegnata", pg.evaluate("(()=>{const d=document.getElementById('annoC').getContext('2d').getImageData(540,700,1,1).data;return d[3]})()") == 255)
    with pg.expect_download() as d: pg.click("[data-pf=annosh]")
    check("il tuo anno: si salva come immagine", d.value.suggested_filename == "il-mio-2026-su-jhtv.png" and pg.evaluate("document.documentElement.scrollWidth") <= 390 and not errs, errs[:2])
    ctx.close()

def check_palinsesto(browser, base):
    """Catalogo reale (fixture): ogni canale ha una giornata senza sovrapposizioni né buchi,
    e la Guida TV mostra subito i programmi dei canali tematici con «Poi»."""
    real = open(os.path.join(ROOT, "tests", "fixtures", "libreria-reale.csv"), encoding="utf-8").read()
    src = open(os.path.join(ROOT, "js", "jhtv-main.js"), encoding="utf-8").read()
    k = src.rstrip().rfind("}")
    src = src[:k] + ";window.__pal={buildToday,epgEnds,isSpot,n:()=>LIB?LIB.length:0};\n" + src[k:]
    ctx = make_ctx(browser, 1280, 900, real)
    ctx.route("**/js/jhtv-main.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=src))
    pg, errs = open_page(ctx, base, "jhtv")
    pg.wait_for_function("window.__pal && window.__pal.n() > 50", timeout=20000)
    bad = pg.evaluate("""() => { const P = window.__pal, out = [];
      for (const ch of ["jhtv", "azione", "news", "avventura", "animazione", "commedia", "crime"]) for (let k = 0; k < 7; k++) {
        const d = new Date(); d.setDate(d.getDate() + k); d.setHours(12, 0, 0, 0);
        const L = P.buildToday(d, ch);
        for (let j = 0; j + 1 < L.length; j++) { const a = L[j], b = L[j + 1], end = a[5] + (a[6] || 0) / 60;
          if (!P.isSpot(a) && a[6] && end > b[5] + 1) out.push(ch + " " + k + ": " + a[1] + " si sovrappone a " + b[1]);
          if (ch !== "jhtv" && a[6] && a[5] >= 360 && b[5] - end > 10) out.push(ch + " " + k + ": buco dopo " + a[1]); } }
      return out }""")
    check("palinsesto: nessuna sovrapposizione e nessun buco in 7 giorni su 7 canali", not bad, "; ".join(bad[:3]))
    pg.wait_for_timeout(500)
    az = pg.locator("#gnow .gn.az .gnt b").first
    check("Guida TV: JH Azione mostra il programma vero appena arriva il catalogo", az.count() > 0 and az.inner_text().strip() != "JH Azione")
    check("Guida TV: le schede In onda adesso dicono cosa c'è dopo", pg.locator("#gnow .gnx").count() >= 3)
    check("Guida TV: c'è la spiegazione «Come funziona»", pg.locator("#jhtv details.howto summary").is_visible())
    pg.locator("#gview [data-gv=list]").click(); pg.locator("[data-pch=all]").click(); pg.wait_for_timeout(300)
    tardi = pg.evaluate("new Date().getHours()") >= 21  # a fine serata restano pochi programmi
    chs = pg.evaluate("[...new Set([...document.querySelectorAll('#sl li[data-ch]')].map(x=>x.dataset.ch))].length")
    ore = pg.evaluate("[...document.querySelectorAll('#sl li[data-ch]:not(.past) time')].map(x=>x.textContent)")
    check("Guida TV: «Tutti» unisce i 7 canali", chs == 7 and (len(ore) > 10 or (tardi and len(ore) >= 1)), f"{chs} canali, {len(ore)} programmi")
    pg.locator("#days [data-day='1']").click(); pg.wait_for_timeout(400)
    ore = pg.evaluate("[...document.querySelectorAll('#sl li[data-ch] time')].map(x=>x.textContent)").copy()
    k = next((j for j, x in enumerate(ore) if x < "12:00"), 0); oggi = ore[k:]  # prima ci sono i programmi iniziati la sera precedente
    check("Guida TV: domani in ordine d'orario, senza «In onda adesso»", len(ore) > 40 and oggi[:35] == sorted(oggi[:35]) and not pg.locator("#gnow").is_visible())
    bell = pg.locator("#sl [data-prem]").first; bell.click(); pg.wait_for_timeout(200)
    check("Guida TV: la campanella salva e resta selezionata", pg.locator("#sl [data-prem][aria-pressed=true]").count() == 1 and pg.locator("#gmine").is_visible())
    pg.locator("#sl [data-prem][aria-pressed=true]").click()
    pg.locator("#sl .glb").nth(8).click(); pg.wait_for_timeout(300)
    check("Guida TV: un tocco sul programma apre la scheda", pg.locator("#epgd[open]").count() == 1); pg.keyboard.press("Escape")
    pg.locator("#gfb").click(); pg.locator("#pdflt [data-flt]").nth(1).click(); pg.wait_for_timeout(300)
    check("Guida TV: filtro per genere", 0 < pg.locator("#sl li[data-ch]").count() < len(ore) and "1" in pg.locator("#gfb").inner_text())
    pg.locator("#pdflt [data-flt='']").click(); pg.locator("[data-pch=news]").click()
    check("Guida TV: JH NEWS ha la sua descrizione", "Informazione 24 ore su 24" in pg.locator("#pdsum").inner_text())
    pg.locator("#gview [data-gv=grid]").click(); pg.locator("#erow5 .eb").first.evaluate("e=>e.click()"); pg.wait_for_timeout(300)
    check("Guida TV: nella griglia si aprono anche i programmi di JH Animazione", pg.locator("#epgd[open]").count() == 1); pg.keyboard.press("Escape")
    nw = pg.evaluate("[...document.querySelectorAll('#egrid .echc')].filter(e=>e.dataset.gnw==='news').length+':'+document.querySelectorAll('#jhtv .eb[data-dch=news]').length")
    check("Guida TV: JH NEWS è un blocco solo, non 96 caselle, e il nome del canale si tocca", nw == "1:1", nw)
    # Un film interrotto dal TG è una riga sola; i brevi in fila si raccolgono; la ricerca dà un titolo con i suoi orari; tutti i promemoria in un file
    pg.locator("#gview [data-gv=list]").click(); pg.locator("[data-pch=jhtv]").click()
    # Il giorno successivo può essere uno speciale o non avere film interrotti;
    # verifica comunque almeno un vero film con pausa nella settimana della guida.
    rip = pausa = 0
    for k in range(1, 7):
        pg.locator(f"#days [data-day='{k}']").click(); pg.wait_for_timeout(300)
        rip += pg.evaluate("(()=>{const A=[...document.querySelectorAll('#sl li[data-ch]')],T=x=>x.querySelector('.gli b').textContent,R=A.filter(x=>x.textContent.includes('Ripresa ·'));return R.filter(r=>A.some(x=>!R.includes(x)&&T(x)===T(r))).length})()")
        badge = pg.locator('#sl li[data-ch="jhtv"] .jh-tg-mini[data-tg-pause="upcoming"]')
        badges = badge.all_text_contents()
        pattern = r"Pausa TG programmataTG (\d{2}:\d{2}(?::\d{2})?) · Ripresa alle (\d{2}:\d{2}(?::\d{2})?) dallo stesso punto"
        # Ogni badge deve mostrare entrambi gli orari, essere visibile e spiegare la ripresa;
        # il test tg-browser verifica anche l'offset del video sui segmenti reali.
        matches = [re.fullmatch(pattern, txt.strip()) for txt in badges]
        if badges:
            check("Guida TV: badge pausa visibile con orari TG e ripresa effettivi", all(matches) and badge.first.is_visible(), badges)
        pausa += sum(m is not None for m in matches)
        if pausa: break
    # resta «Ripresa» solo il film cominciato la sera prima, che oggi non ha un'altra riga
    check("Guida TV: nessuna riga «Ripresa», il film interrotto dal TG è uno solo", rip == 0 and pausa >= 1, f"{rip} riprese, {pausa} pause")
    pg.locator("#gview [data-gv=grid]").click(); br = pg.locator("#egrid [data-brevi]"); nb = 0
    for k in range(1, 7):  # non tutti i giorni del catalogo di prova hanno brevi in fila
        pg.locator(f"#days [data-day='{k}']").click(); pg.wait_for_timeout(150); nb = br.count()
        if nb: break
    if nb: br.first.evaluate("e=>e.click()"); pg.wait_for_timeout(300)
    check("Guida TV: i programmi brevi raccolti nella griglia si aprono nell'elenco", nb > 0 and pg.locator("#jhtv").get_attribute("data-gv") == "list" and pg.evaluate("!!document.activeElement.closest('#sl')"), str(nb))
    pg.locator("#esq").fill("film"); pg.wait_for_timeout(400)
    tt = pg.evaluate("[...document.querySelectorAll('#esres .esg')].map(x=>x.getAttribute('aria-label'))")
    check("Guida TV: la ricerca mostra ogni titolo una volta sola con i suoi orari", len(tt) > 3 and len(tt) == len(set(tt)) and pg.locator("#esres .esr").count() > len(tt), f"{len(tt)} titoli")
    pg.locator("#esres .esr").nth(1).click(); alt = pg.locator("#epgd [data-ealt]"); na = alt.count()
    prima = pg.locator("#epgd .epgwhen").inner_text()
    if na: alt.first.click()
    check("Guida TV: dalla scheda si passa agli altri orari del titolo", na > 0 and pg.locator("#epgd .epgwhen").inner_text() != prima)
    pg.keyboard.press("Escape"); pg.locator("#esq").fill(""); pg.locator("#days [data-day='1']").click(); pg.wait_for_timeout(200)
    for k in (0, 1): pg.locator("#sl [data-prem][aria-pressed=false]").nth(3).click()
    with pg.expect_download() as dl: pg.locator("#gmine [data-gics]").click()
    ics = open(dl.value.path(), encoding="utf-8").read()
    check("Guida TV: tutti i promemoria in un solo file per il calendario", ics.count("BEGIN:VEVENT") == 2 and ics.count("BEGIN:VCALENDAR") == 1 and ics.endswith("END:VCALENDAR"), ics[:80])
    while pg.locator("#gmine [data-gmx]").count(): pg.locator("#gmine [data-gmx]").first.click()
    # La tua serata: programmi in fila senza sovrapposizioni, promemoria con cambio canale automatico
    pg.locator("#jhtv [data-serata]").click(); pg.locator("#seD [data-se=dd][data-v='1']").click(); pg.wait_for_timeout(200)
    se = pg.evaluate("[...document.querySelectorAll('#seD .seL time')].map(x=>x.textContent)")
    check("La tua serata: propone almeno due programmi in fila per domani", len(se) >= 2, str(se))
    if pg.locator("#seD [data-se=k]").count():
        prima = pg.locator("#seD .seL").inner_text(); pg.locator("#seD [data-se=k]").first.click()
        check("La tua serata: «Cambia» propone altro", pg.locator("#seD .seL").inner_text() != prima)
    n = pg.locator("#seD .seL li").count(); pg.locator("#seD [data-se=ok]").click(); pg.wait_for_timeout(200)
    rems = pg.evaluate("JSON.parse(localStorage.getItem('jh_rems')||'[]').filter(r=>r.auto).sort((a,b)=>a.at-b.at)")
    dur = pg.evaluate("Object.fromEntries((window.jhLib?window.jhLib():[]).map(x=>[x.vid,x.dur||0]))")
    acc = all(rems[i]["at"] + dur.get(rems[i]["vid"], 0) * 1000 <= rems[i + 1]["at"] + 120000 for i in range(len(rems) - 1))
    check("La tua serata: salva i promemoria col cambio canale, senza sovrapposizioni", len(rems) == n and acc, str(rems))
    check("La tua serata: dopo il salvataggio il pulsante lo dice", "salvata" in pg.locator("#seD [data-se=ok]").inner_text())
    pg.keyboard.press("Escape"); pg.evaluate("localStorage.removeItem('jh_rems')")
    # Menu «Canali» della Diretta: i sette canali con programma in onda, fino a quando e cosa c'è dopo
    pg.goto(base + "/index.html#top", wait_until="commit"); pg.wait_for_timeout(1500)
    pg.locator("#dkzap").click(); pg.wait_for_timeout(500)
    rows = pg.locator("#pdpanel .pdchi[data-zapto]")
    check("Diretta: il menu Canali mostra i 7 canali con «Fino alle» e «Poi»", rows.count() == 7 and pg.locator("#pdpanel .pdchi small", has_text="Poi").count() >= 3 and pg.locator("#pdpanel .pdhint").is_visible())
    # Diretta: Ora / Dopo / Stasera, promemoria, preferito in cima, mini televisore solo se lo hai toccato
    for w in ("dopo", "sera"):
        pg.locator(f"#chSeg [data-chw={w}]").click(); pg.wait_for_timeout(300)
        check(f"Diretta: «{w}» mostra un programma per ognuno dei 7 canali", pg.locator("#chRows .chr").count() == 7 and (sum(":" in t or "In onda ora" in t for t in pg.locator("#chRows .chrm").all_inner_texts()) >= 3 or (tardi and w == "sera")))
    # la sera, finito il talk show, JH NEWS resta col TG fino a mezzanotte: la sua riga non deve sparire
    c2 = make_ctx(browser); p2 = c2.new_page(); p2.clock.install(time=datetime.fromisoformat("2026-12-28T21:45:00+01:00"))
    p2.goto(base + "/index.html#top", wait_until="commit"); p2.wait_for_timeout(3500); p2.locator("#chSeg [data-chw=dopo]").evaluate("e=>e.click()"); p2.wait_for_timeout(300)
    check("Diretta: «dopo» la sera tiene JH NEWS «In onda ora»", p2.locator("#chRows .chr").count() == 7 and "In onda ora" in p2.locator("#chRows .chr[data-ch=news] .chrm").inner_text()); c2.close()
    if pg.locator("#chRows [data-chrem]").count():
        pg.locator("#chRows [data-chrem]").first.click(); pg.wait_for_timeout(200)
        check("Diretta: la campanella salva il promemoria", pg.locator("#chRows [data-chrem]").first.get_attribute("aria-pressed") == "true" and len(pg.evaluate("JSON.parse(localStorage.jh_rems)")) == 1)
        pg.locator("#chRows [data-chrem]").first.click()
    # cambio canale automatico: all'ora del promemoria il televisore passa da solo, oppure si resta
    pg.evaluate("chSwitch('jhtv', true)"); pg.wait_for_timeout(600)
    canale = lambda: pg.locator("#chRows .chr.cur").get_attribute("data-ch")
    auto = lambda t: (pg.evaluate("localStorage.setItem('jh_rems', JSON.stringify([{vid: 'prova', at: Date.now() - 1000, t: 'Un film', ch: 'azione', auto: true}]))"), pg.locator(".hxalert", has_text="Passo a JH Azione").get_by_role("button", name=t).click(timeout=9000), pg.wait_for_timeout(300))
    auto("Resta qui"); x = canale(); auto("Vai ora")
    check("Diretta: cambio canale automatico, con «Resta qui»", x == "jhtv" and canale() == "azione" and pg.evaluate("JSON.parse(localStorage.jh_rems)[0].went") == 1, (x, canale()))
    pg.evaluate("localStorage.removeItem('jh_rems'); chSwitch('jhtv', true)"); pg.wait_for_timeout(300)
    check("Diretta: nessun «Intervallo» annunciato come evento", "Intervallo" not in pg.locator("#evcd").inner_text())
    pg.locator("#chSeg [data-chw=ora]").click(); pg.locator("[data-chinf=avventura]").click(); pg.locator("#chRows [data-chfav=avventura]").click(); pg.wait_for_timeout(300)
    check("Diretta: il canale preferito sale in cima", pg.locator("#chRows .chr").first.get_attribute("data-ch") == "avventura")
    pg.evaluate("localStorage.removeItem('jh_favch')")
    check("Diretta: gli orari non hanno decimali", not re.search(r"\d:\d+\.\d", pg.locator("#week").inner_text()))
    tv = lambda: pg.evaluate("[document.getElementById('tv').classList.contains('mini'), !!document.querySelector('#tv [data-go]')]")
    pg.goto("about:blank"); pg.goto(base + "/index.html#home", wait_until="commit"); pg.wait_for_timeout(1500)
    check("Mini televisore: aprendo la Home la diretta non parte da sola", tv() == [False, True], str(tv()))
    pg.evaluate("location.hash='#top'"); pg.wait_for_timeout(1200)
    check("Diretta: il televisore si accende quando apri la pagina", not tv()[1], str(tv()))
    pg.evaluate("location.hash='#ondemand'"); pg.wait_for_timeout(700)
    check("Mini televisore: non compare se non hai toccato la diretta", tv() == [False, True], str(tv()))
    pg.evaluate("location.hash='#top'"); pg.wait_for_timeout(1200); pg.locator("#dkaudio").click(); pg.evaluate("location.hash='#ondemand'"); pg.wait_for_timeout(700)
    check("Mini televisore: ti segue se stavi guardando", not tv()[1], str(tv()))
    # Home: «Cosa guardiamo?» dà 3 idee vere per umore e tempo, «Altre idee» le cambia, la scelta resta quando la Home si aggiorna
    pg.goto(base + "/index.html#home", wait_until="commit"); pg.wait_for_timeout(2500)
    pg.locator("#ph-scelta [data-k=fam]").click(); pg.locator("#ph-scelta [data-k=l]").click(); pg.wait_for_timeout(300)
    idee = lambda: pg.locator("#ph-scelta .phk b").all_inner_texts()
    i1 = idee()
    check("Home: 3 idee «In famiglia», mai VM 14", len(i1) == 3 and pg.locator("#ph-scelta .phvm").count() == 0, str(i1))
    pg.locator("#ph-scelta .pkm").click(); pg.wait_for_timeout(300)
    check("Home: «Altre idee» cambia i titoli e tiene la scelta", idee() != i1 and pg.locator("#ph-scelta [aria-pressed=true]").count() == 2)
    pg.locator("#phPause").click()
    check("Home: l'apertura ha al massimo 7 titoli e si può fermare", 2 <= pg.locator("#phHero .phc").count() <= 7 and pg.locator("#phPause").get_attribute("aria-pressed") == "true")
    pg.evaluate("document.querySelector('#ph-nuovi .phs').scrollLeft = 300"); pg.wait_for_timeout(700)
    x0 = pg.evaluate("document.querySelector('#ph-nuovi .phs').scrollLeft")
    pg.locator("#ph-scelta [data-k=b]").click(); pg.wait_for_timeout(500)
    check("Home: quando si aggiorna, le righe restano dove le avevi fatte scorrere", x0 > 0 and abs(pg.evaluate("document.querySelector('#ph-nuovi .phs').scrollLeft") - x0) < 5)
    # JH Originals: apertura con scelta dei titoli, passaggi in TV, «Avvisami» che resta e diventa avviso quando il format esce
    ctx.route("**/gviz/tq?*sheet=Impostazioni*", lambda r: r.fulfill(status=200, body="Impostazione,Valore\nPalinsesto automatico,SÌ", content_type="text/csv"))
    pg.goto(base + "/index.html#originals", wait_until="commit"); pg.wait_for_timeout(2000)
    noti = pg.evaluate("[document.querySelector('#oghero .ogb.big').dataset.od].concat([...document.querySelectorAll('.ogaltri [data-od]')].map(x=>x.dataset.od))")
    check("Originals: in apertura l'ultimo uscito e accanto gli altri titoli, senza doppioni", len(noti) >= 2 and len(set(noti)) == len(noti), str(noti))
    pg.locator("#ogTutti").click(); pg.wait_for_timeout(600)
    check("Originals: «Guardali tutti» apre il primo e mette in fila tutti i titoli", pg.locator("#odm.on").count() == 1 and pg.locator("#oeps button").count() == len(noti) and "Video 1" in pg.locator("#oeps").inner_text())
    pg.locator("#odx").click(); pg.wait_for_timeout(600)
    check("Originals: «Indietro» chiude il player e torna alla pagina", not pg.locator("#odm").is_visible() and pg.evaluate("location.hash") == "#originals", pg.evaluate("document.getElementById('odm').className+location.hash"))
    check("Originals: «Quando li vedi in TV» mostra i prossimi passaggi, oppure sparisce se non ce ne sono", pg.locator("#ogair .oga").count() >= 1 or pg.locator("#ogair").is_hidden())
    check("Originals: ogni format in arrivo ha una domanda a cui rispondere su JH Social", pg.locator(".ogsc").count() == 5 and pg.locator('.ogsc a[href*="social.html?testo="]').count() == 5)
    pg.evaluate("dispatchEvent(new CustomEvent('jh-soc',{detail:[{soc:'x1',d:new Date(),nome:'Anna',msg:\"Per te, cos'è l'amore?\\n\\n<b>Restare</b>\\n#coselamore\",nc:0,tags:['coselamore']}]}))")
    check("Originals: le risposte arrivate da JH Social compaiono sotto il format, come testo", pg.locator("[data-ogri=coselamore] > a").first.inner_text() == "Anna <b>Restare</b>", pg.locator("[data-ogri=coselamore]").inner_text())
    pg.locator("[data-ogw='il vespro']").click(); pg.reload(wait_until="commit"); pg.wait_for_timeout(2000)
    check("Originals: «Avvisami» resta attivo dopo il ricaricamento", pg.locator("[data-ogw='il vespro']").get_attribute("aria-pressed") == "true" and pg.locator("#ogout .ogoutc").count() == 0)
    row = next(l for l in real.splitlines() if "Mi nutro di te" in l and "48 ore" in l).replace("Apex Frame – Mi nutro di te", "Il Vespro – Puntata 1").replace("-ZWHhuNf4tw", "VesproTest1")
    c2 = make_ctx(browser, 390, 844, real.rstrip("\n") + "\n" + row + "\n")
    c2.add_init_script("localStorage.setItem('jh_ogw', JSON.stringify(['il vespro']))")
    p2, e2 = open_page(c2, base, "originals"); p2.wait_for_timeout(2500)
    check("Originals: quando il format esce, chi ha chiesto l'avviso lo vede e lo apre", "Il Vespro" in p2.locator("#ogout").inner_text() and p2.locator(".ogsc").count() == 4 and not e2, "; ".join(e2[:2]))
    p2.locator("#ogout [data-orig]").click(); p2.wait_for_timeout(600)
    check("Originals: aperto il primo episodio, l'avviso si chiude", p2.locator("#ogout .ogoutc").count() == 0 and p2.evaluate("localStorage.getItem('jh_ogw')") == "[]")
    c2.close()
    # Ricerca in alto: un titolo in onda su JH Azione nei prossimi 7 giorni → «Quando va in onda» con orario e canale
    t = pg.evaluate("""() => { const P = window.__pal, L = P.buildToday(null, "azione"), E = P.epgEnds(L), m = new Date().getHours() * 60 + new Date().getMinutes();
      const q = L.find((p, k) => E[k] > m && !P.isSpot(p) && p[1] && p[1].length > 6); return q ? q[1] : "" }""")
    if t:
        pg.goto(base + "/index.html#ondemand", wait_until="commit"); pg.wait_for_timeout(1500)
        pg.fill("#odq", t.split(" – ")[0][:24]); pg.wait_for_timeout(600)
        qs = pg.locator("#odQuick .sqs", has_text="Quando va in onda")
        check("Ricerca: «Quando va in onda» mostra orario e canale dai prossimi 7 giorni", qs.count() == 1 and "JH Azione" in qs.inner_text())
    # Home: un film della mia lista in onda ora su un canale → avviso con «Guarda in diretta»
    v = pg.evaluate("""() => { const P = window.__pal, L = P.buildToday(null, "azione"), E = P.epgEnds(L), n = new Date(), m = n.getHours() * 60 + n.getMinutes();
      const j = L.findIndex((q, k) => q[5] <= m && E[k] > m + 2 && !P.isSpot(q) && q[3]); return j < 0 ? "" : L[j][3] }""")
    if v:
        pg.evaluate("v => localStorage.setItem('jh_mylist', JSON.stringify([v]))", v)
        pg.goto(base + "/index.html#home", wait_until="commit"); pg.wait_for_timeout(3500)
        lv = pg.locator("#phRows .phlive")
        check("Home: avviso quando un film della tua lista è in onda", lv.count() == 1 and "JH Azione" in lv.inner_text() and lv.locator("[data-pa=live]").is_visible())
        lv.locator(".phlx").click(); pg.wait_for_timeout(300)
        check("Home: l'avviso si chiude con ×", pg.locator("#phRows .phlive").count() == 0)
    check("palinsesto: nessun errore JavaScript", not errs, "; ".join(errs[:2]))
    ctx.close()


def check_community(browser, base):
    """Community: domanda sempre piena, commento collegato al programma in onda, codici giusti nel modulo, conferma."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    ctx = make_ctx(browser, 390, 844, real)
    pagina = '"Data","Nome","Tipo","Messaggio","Risposta di JH TV","In evidenza (SÌ)"\n"16/12/2026 8:43","Marco","Saluto in diretta","Ciao a tutti","",""\n"17/12/2026 8:43","Lia","Commento a un programma","[Risposta a «Che film?»] Il postino","",""\n'
    ctx.route("**/*sheet=Community*", lambda r: r.fulfill(status=200, body=pagina, headers={"content-type": "text/csv"}))
    posts = []
    ctx.route("**/formResponse", lambda r: (posts.append(parse_qs(r.request.post_data)), r.fulfill(status=200, body="")))
    pg, errs = open_page(ctx, base, "community"); pg.wait_for_timeout(1500)
    check("Community: la domanda della settimana non è mai vuota", len(pg.locator("#cqt").inner_text()) > 10)
    check("Community: le risposte si riconoscono e il codice non si vede", "Che film?" in pg.locator("#cwall .post.ris .dedto").inner_text() and "[Risposta" not in pg.locator("#cwall").inner_text())
    check("Community: nome e consenso compaiono solo dopo aver scritto", not pg.locator("#cnome").is_visible())
    pg.locator("#csend").click()
    check("Community: l'errore porta al campo da correggere", pg.evaluate("document.activeElement.id") == "cmsg" and pg.locator("#cmsg").get_attribute("aria-invalid") == "true")
    pg.locator("#cqbtn").click(); pg.locator("#cmsg").fill("La vita è bella"); pg.locator("#cnome").fill("Giulia")
    check("Community: l'anteprima mostra il messaggio mentre scrivi", pg.locator("#cprevt").inner_text() == "Giulia La vita è bella" and "tra le risposte" in pg.locator("#ctvc").inner_text())
    pg.locator("#cok").check(); pg.locator("#csend").click(); pg.wait_for_timeout(600)
    check("Community: la risposta parte con la domanda e compare la conferma", len(posts) == 1 and any(v[0].startswith("[Risposta a «") and v[0].endswith("La vita è bella") for v in posts[0].values()) and pg.locator("#cdone").is_visible() and pg.locator("#cmine").is_visible())
    if pg.locator("[data-cair]").count():
        pg.evaluate("localStorage.removeItem('jh_comm_last')")
        vid = pg.locator("[data-cair]").first.get_attribute("data-cair")
        pg.locator("[data-cair]").first.click(); pg.locator("#cmsg").fill("Bellissimo film"); pg.locator("#cok").check(); pg.locator("#csend").click(); pg.wait_for_timeout(600)
        check("Community: il commento è collegato al programma in onda", len(posts) == 2 and any(v[0] == f"[Video {vid}] Bellissimo film" for v in posts[1].values()))
    check("Community: dopo l'invio si può pubblicare subito su JH Social", "testo=" in pg.locator("#cdsoc").get_attribute("href"))
    # i post di JH Social entrano nella conversazione (con il testo reso innocuo), mai nella striscia sotto la diretta
    pg.evaluate("""dispatchEvent(new CustomEvent("jh-soc", { detail: [{ soc: "p1", d: new Date(), nome: "Ada", tipo: "JH Social", msg: "<img src=x onerror=alert(1)> Il Gattopardo #domandajhtv", nc: 2, tags: ["domandajhtv"] }] }))""")
    x = pg.locator("#cwall .post.soc"); check("Community: conversazione con i post di JH Social", x.count() == 1 and x.locator("img").count() == 0 and "2 commenti" in x.inner_text() and "Gattopardo" in pg.locator("#cqa").inner_text() and "#domandajhtv" not in pg.locator("#cqa").inner_text() and "Ada" not in pg.locator("#ctt").inner_html())
    # quando la redazione approva, chi ha scritto lo viene a sapere una volta sola
    pg.evaluate("localStorage.setItem('jh_comm_my', JSON.stringify([{nome: 'Marco', tipo: 'Saluto in diretta', msg: 'Ciao a tutti', at: Date.now()}]))"); pg.goto("about:blank"); pg.goto(base + "/index.html#home"); pg.wait_for_timeout(2000)
    check("Community: avviso quando il messaggio è pubblicato", pg.evaluate("JSON.parse(localStorage.jh_comm_my)[0].visto") == 1)
    pg.evaluate("location.hash = '#community'"); pg.wait_for_timeout(500)
    check("Community: nessuno scorrimento laterale e nessun errore", pg.evaluate("document.documentElement.scrollWidth") <= 390 and not errs, "; ".join(errs[:2]))
    ctx.close()


FAKE_YT = """window.YT={Player:class{constructor(i,o){this.o=o;this.s=1;window.__yt=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:this}),50)}
 getPlayerState(){return this.s}getCurrentTime(){return 100}getDuration(){return 100}isMuted(){return false}getVolume(){return 100}getPlaybackRate(){return 1}getVideoLoadedFraction(){return 1}
 playVideo(){}pauseVideo(){}seekTo(){}mute(){}unMute(){}setVolume(){}destroy(){}loadModule(){}setOption(){}}};window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady()"""


YT_ORA = """window.YT={Player:class{constructor(i,o){this.o=o;this.s=1;this.p=0;this.q=Date.now();window.__yt=this;setTimeout(()=>o.events.onReady({target:this}),50)}
 getPlayerState(){return this.s}getCurrentTime(){return this.p+(this.s===1?(Date.now()-this.q)/1000:0)}getDuration(){return 6000}seekTo(t){this.p=t;this.q=Date.now()}playVideo(){if(this.s!==1){this.s=1;this.q=Date.now()}}pauseVideo(){this.p=this.getCurrentTime();this.s=2}
 isMuted(){return false}getVolume(){return 100}getPlaybackRate(){return 1}getVideoLoadedFraction(){return 1}mute(){}unMute(){}setVolume(){}destroy(){}loadModule(){}setOption(){}}};window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady()"""


def check_insieme(browser, base):
    """Pagina del film: titolo e consigliati visibili subito, «Guardatelo insieme» parte alla stessa ora e rimette in pari."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read(); vid = next(m for m in re.findall(r"v=([\w-]{11})", real))
    for w, h in ((1360, 900), (390, 844)):
        ctx = make_ctx(browser, w, h, real); ctx.route("**/iframe_api", lambda r: r.fulfill(status=200, body=YT_ORA, headers={"content-type": "text/javascript"}))
        ctx.add_init_script("window.__inv=[];Object.defineProperty(navigator,'share',{value:async d=>{__inv.push(d)}})")
        pg, errs = open_page(ctx, base, "guarda/" + vid); pg.wait_for_selector("#wins button"); largo = lambda: pg.evaluate("document.getElementById('odm').scrollWidth") > w
        if w > 1200: check("Pagina del film: titolo e primo consigliato visibili senza scorrere", pg.evaluate("[...document.querySelectorAll('#wt, #wlike, #wrel .wri')].slice(0,3).every(e => e.getBoundingClientRect().bottom <= innerHeight)"))
        n = pg.locator("#wrel .wri").count(); pg.locator("#wrelc button", has_text="Meno di un'ora").click(); d = pg.locator("#wrel .th em").all_inner_texts()
        check(f"[{w}] Pagina del film: «Meno di un'ora» cambia i consigliati", n > 0 and d and all(" h" not in x or x.startswith("1 h") for x in d) and pg.locator("#wrelc [aria-pressed=true]").inner_text() == "Meno di un'ora" and not largo(), d)
        pg.click("[data-gi=apri]"); pg.click("[data-gi='5']"); pg.wait_for_timeout(700); i = pg.evaluate("__inv[0]")
        check(f"[{w}] insieme: l'invito ha titolo, ora e link", re.match(r"https://jhtv\.eu/guarda/[\w-]{11}\.html\?insieme=\d{10}$", i["url"]) and "alle " in i["text"], i)
        check(f"[{w}] insieme: prima dell'ora il film aspetta", pg.inner_text("#giT").startswith("Si comincia tra 4:") and pg.evaluate("__yt.getPlayerState()") == 2 and not largo(), pg.inner_text("#wins"))
        ctx.close()
        # chi apre l'invito dopo l'inizio va al punto degli altri
        ctx = make_ctx(browser, w, h, real); ctx.route("**/iframe_api", lambda r: r.fulfill(status=200, body=YT_ORA, headers={"content-type": "text/javascript"})); pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(base + "/index.html"); t = pg.evaluate("Math.round(Date.now()/1000) - 600"); pg.goto(f"{base}/index.html?insieme={t}#guarda/{vid}"); pg.wait_for_selector("#giT"); pg.wait_for_timeout(1500)
        check(f"[{w}] insieme: chi arriva dopo entra al punto giusto", abs(pg.evaluate("__yt.getCurrentTime()") - (pg.evaluate("Date.now()/1000") - t)) < 3 and pg.inner_text("#giT") == "State guardando insieme" and "insieme=" not in pg.url, [pg.inner_text("#wins"), pg.url])
        pg.evaluate("__yt.seekTo(300)"); pg.wait_for_timeout(700); x = pg.inner_text("#giT"); pg.click("[data-gi=pari]"); pg.wait_for_timeout(700)
        check(f"[{w}] insieme: dice di quanto sei indietro e ti rimette in pari", x == "Sei indietro di 5 min" and pg.inner_text("#giT") == "State guardando insieme", x)
        pg.click("[data-gi=via]"); check(f"[{w}] insieme: si lascia", pg.locator("[data-gi=apri]").count() == 1 and pg.evaluate("localStorage.jh_ins") is None and not errs, errs); ctx.close()


def check_retention(browser, base):
    """Restare e tornare: video successivo a fine film, «Ci sei ancora?», link con anteprima, installazione, vecchi link."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    vid = next(m for m in re.findall(r"v=([\w-]{11})", real))
    ctx = make_ctx(browser, 390, 844, real)
    ctx.route("**/iframe_api", lambda r: r.fulfill(status=200, body=FAKE_YT, headers={"content-type": "text/javascript"}))
    ctx.add_init_script("try{localStorage.setItem('jh_days',JSON.stringify(['ieri']))}catch(e){};setTimeout(()=>{const e=new Event('beforeinstallprompt');dispatchEvent(e)},800)")
    pg, errs = open_page(ctx, base, "guarda/" + vid); pg.wait_for_timeout(1500)
    end = lambda: (pg.evaluate("window.__yt.o.events.onStateChange({data:0})"), pg.wait_for_timeout(200))
    end()
    check("Fine video: propone il prossimo con conto alla rovescia", "Prossimo: «" in pg.locator("#odst").inner_text() and pg.locator("#odnx2").is_visible())
    check("Pagina del film: comandi leggibili con il tema chiaro", pg.evaluate("getComputedStyle(document.getElementById('odfs')).color") == "rgb(255, 255, 255)")
    pg.locator("#odnx2").click()
    check("Fine video: «Annulla» ferma la partenza", pg.locator("#odst").inner_text() == "")
    check("Pagina del film: il prossimo video è il primo dei consigliati", pg.locator("#wrel .wri").first.locator("i.nx").count() == 1)
    check("Pagina del film: 6 consigliati, poi «Mostra altri»", pg.locator("#wrel .wri:visible").count() == 6)
    pg.locator("#wmore").click(); check("Pagina del film: «Mostra altri» li apre tutti", pg.locator("#wrel .wri:visible").count() > 6)
    pg.locator("#wfav").click(); check("Pagina del film: La mia lista", vid in pg.evaluate("localStorage.jh_mylist||localStorage.jh_my||JSON.stringify(localStorage)") and pg.locator("#wfavt").inner_text() == "Nella lista")
    pg.locator("#odm").evaluate("e=>{e.scrollTop=700}"); pg.wait_for_timeout(200)
    check("Pagina del film: su telefono il video resta in alto mentre scorri", -2 <= pg.evaluate("document.querySelector('.odv').getBoundingClientRect().top") <= 2)
    check("Pagina del film: niente scorrimento laterale", pg.evaluate("document.getElementById('odm').scrollWidth") <= 390)
    pg.locator("#wauto").uncheck(); end()
    check("Avvio automatico spento: propone senza partire da solo", pg.locator("#odnx1").is_visible() and pg.locator("#odnk").count() == 0)
    pg.locator("#wauto").check()
    end(); pg.wait_for_timeout(11500)
    check("Fine video: senza toccare nulla parte il successivo", pg.evaluate("location.hash") != "#guarda/" + vid and pg.evaluate("location.hash").startswith("#guarda/"))
    end(); pg.locator("#odnx1").click(); pg.wait_for_timeout(700)
    check("Fine video: «Guarda ora» apre il video successivo", pg.evaluate("location.hash") not in ("", "#guarda/" + vid) and pg.evaluate("location.hash").startswith("#guarda/"))
    check("Condivisione: il link è la pagina con copertina e titolo", re.match(r"https://jhtv\.eu/guarda/[\w-]{11}\.html$", pg.evaluate("(document.getElementById('wshare').click(), new URL(document.getElementById('wsf').href).searchParams.get('u'))") or "") is not None)
    pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(7500)
    ask = pg.locator(".instask")
    check("Installazione: proposta a chi torna", ask.count() == 1)
    if ask.count():
        ask.locator("[data-in='0']").click(); pg.evaluate("location.hash='#ondemand'"); pg.wait_for_timeout(6800)
        check("Installazione: «Non ora» viene rispettato", ask.count() == 0)
    check("On Demand: la barra delle sezioni si vede tutta su telefono", pg.evaluate("document.querySelector('.pgsw').getBoundingClientRect().top") >= 0 and not pg.locator("header#top").is_visible())
    pg.goto(base + "/404.html"); check("404: porta a diretta e catalogo", pg.locator("a[href='/#top']").count() == 1 and pg.locator("a[href='/guarda/']").count() == 1)
    check("Restare e tornare: nessun errore", not errs, "; ".join(errs[:2]))
    ctx.close()


def check_remote(browser, base):
    """Telecomando: 1–6 cambiano canale da qualsiasi pagina, 0 torna all'ultimo, tasto Cerca apre la ricerca."""
    ctx = make_ctx(browser, 1280, 720)
    pg, errs = open_page(ctx, base, "home")
    pg.keyboard.press("2"); pg.wait_for_timeout(1200)
    check("telecomando: «2» dalla Home porta a JH Azione in Diretta", pg.evaluate("location.hash") == "#top" and pg.evaluate("document.documentElement.classList.contains('ch-azione')"))
    pg.keyboard.press("0"); pg.wait_for_timeout(1200)
    check("telecomando: «0» torna all'ultimo canale", not pg.evaluate("document.documentElement.classList.contains('ch-azione')"))
    pg.evaluate("document.body.dispatchEvent(new KeyboardEvent('keydown', {key: 'BrowserSearch', keyCode: 170, bubbles: true}))"); pg.wait_for_timeout(800)
    check("telecomando: il tasto Cerca apre la ricerca con il campo pronto", pg.evaluate("location.hash") == "#ondemand" and pg.evaluate("document.activeElement && document.activeElement.id") == "odq")
    check("telecomando: nessun errore JavaScript", not errs, "; ".join(errs[:2]))
    ctx.close()


def check_tv_auto(browser, base):
    """Una Samsung apre la Diretta TV al dominio nudo senza il sito desktop."""
    ua = "Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 SamsungBrowser/5.0 TV Safari/537.36"
    ctx = make_ctx(browser, 1920, 1080, user_agent=ua)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(base + "/", wait_until="domcontentloaded")
    pg.wait_for_selector("#tvrail", timeout=10000)
    pg.wait_for_timeout(2000)
    check("TV automatica: home del dominio apre Diretta con telecomando",
          pg.evaluate("location.hash") == "#top" and pg.locator("#tvrail [data-tvr=top][aria-current=page]").count()==1
          and pg.locator("body").get_attribute("data-page")=="top")
    check("TV automatica: niente tutorial né menu desktop", pg.locator("#tvhelp").count()==0 and pg.locator("header#top").is_hidden())
    pg.locator("#tvrail [data-tvr=jhtv]").click(); pg.wait_for_timeout(800)
    check("TV automatica: Guida accessibile", pg.locator("body").get_attribute("data-page")=="jhtv")
    pg.goto(base + "/#ondemand", wait_until="domcontentloaded")
    pg.wait_for_selector("#tvrail", timeout=10000)
    check("TV automatica: rispetta collegamento On Demand",
          pg.locator("body").get_attribute("data-page")=="ondemand" and not errs, errs[:2])
    ctx.close()
    ctx = make_ctx(browser, 390, 844, user_agent="Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 SamsungBrowser/23.0 Chrome/115 Mobile Safari/537.36")
    pg = ctx.new_page(); pg.goto(base + "/", wait_until="domcontentloaded")
    check("Telefono Samsung: non entra nella modalità TV", pg.locator("body").get_attribute("data-page")=="home" and pg.locator("#tvrail").count()==0)
    ctx.close()


def check_tv(browser, base):
    """Smart TV: il telecomando raggiunge i pulsanti di ogni pagina, il menu a sinistra, Indietro, schermo intero; colori sui browser vecchi."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    ctx = make_ctx(browser, 1920, 1080, real); pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    F = lambda js: pg.evaluate("() => { const a = document.activeElement; return " + js + " }")
    pg.goto(base + "/index.html?tv=1#home", wait_until="commit"); pg.wait_for_selector("#tvhelp", timeout=10000)
    check("TV: la prima volta spiega il telecomando", F("!!a.closest('#tvhelp')")); pg.keyboard.press("Enter"); pg.wait_for_timeout(600)
    check("TV: chiusa la guida, il cursore è su un pulsante della Home", F("!!a.closest('#phome')") and pg.locator("#tvhelp").count() == 0)
    for page in ("top", "jhtv", "ondemand", "originals", "profilo"):
        pg.evaluate("p => { location.hash = '#' + p }", page); pg.wait_for_timeout(1800); a = F("a.outerHTML.slice(0,80)")
        ok = F("a !== document.body && !a.closest('#tvrail,.pgoff') && a.getBoundingClientRect().width > 1")
        pg.keyboard.press("ArrowUp" if page == "profilo" else "ArrowDown"); pg.wait_for_timeout(500); mosso = F("a.outerHTML.slice(0,80)") != a and F("a !== document.body")
        check(f"TV: «{page}» parte da un pulsante e le frecce si muovono", ok and mosso, a)
    for _ in range(8):
        if F("!!a.closest('#tvrail')"): break
        pg.keyboard.press("ArrowLeft"); pg.wait_for_timeout(250)
    check("TV: verso sinistra si arriva al menu, sulla voce della pagina", F("a.dataset.tvr") == "profilo")
    pg.keyboard.press("ArrowUp"); pg.keyboard.press("Enter"); pg.wait_for_timeout(1500); check("TV: OK sul menu cambia pagina", F("location.hash") == "#originals")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(1500); check("TV: Indietro torna alla Home", F("location.hash") == "#home" and F("!!a.closest('#phome')"))
    pg.evaluate("document.body.dispatchEvent(new KeyboardEvent('keydown', {keyCode: 404, bubbles: true}))"); pg.wait_for_timeout(1200); check("TV: tasto verde apre la Guida", F("location.hash") == "#jhtv")
    v = pg.evaluate("window.jhLib().find(x => x.vid && x.dur > 3000).vid"); pg.evaluate("v => { location.hash = '#guarda/' + v }", v); pg.wait_for_timeout(2500)
    check("TV: nel film il cursore è sui comandi", F("!!a.closest('.odctl')"), F("a.outerHTML.slice(0,90)")); pg.keyboard.press("Escape"); pg.wait_for_timeout(900)
    check("TV: Indietro chiude il film", not pg.evaluate("document.getElementById('odm').classList.contains('on')"))
    r = pg.evaluate("ldPlain('a{color:light-dark(#fff,rgba(1,2,3,.4));b:light-dark(var(--x,#000), #111)}', false) + ldPlain('a{color:light-dark(#fff,rgba(1,2,3,.4))}', true)")
    check("Browser vecchi: light-dark() diventa un colore normale", r == "a{color:rgba(1,2,3,.4);b:#111}a{color:#fff}", r)
    check("TV: niente scorrimento laterale e nessun errore", pg.evaluate("document.documentElement.scrollWidth <= innerWidth") and not errs, errs[:2]); ctx.close()


def check_rawffame(browser, base):
    """RAWFFAME: pagina JH ORIGINALS come APEX FRAME, con logo, scaffale negli Originals e link nel menu."""
    ctx = make_ctx(browser, 390, 844)
    pg, errs = open_page(ctx, base, "rawffame")
    pg.wait_for_timeout(1500)
    check("RAWFFAME: pagina con logo ufficiale", pg.locator("#rawffame img.apxlg[src*='rawffame-logo']").is_visible())
    check("RAWFFAME: senza film dice che arrivano presto", "arrivano presto" in pg.locator("#rwfgrid").inner_text())
    pg.click("#rwffol"); check("RAWFFAME: «Segui» si ricorda", "studio:rawffame" in pg.evaluate("localStorage.getItem('jh_follow')") and "Segui già" in pg.inner_text("#rwffol"))
    for i in ("apexframe", "rawffame"):
        h = open(os.path.join(ROOT, i + ".html"), encoding="utf-8").read()
        check(f"{i}.html: anteprima per i link condivisi", f"https://jhtv.eu/{i}-anteprima.jpg" in h and os.path.exists(os.path.join(ROOT, i + "-anteprima.jpg")) and f'location.replace("./#{i}")' in h)
    check("RAWFFAME: APEX FRAME resta separato", pg.locator("#apexframe").is_hidden())
    pg.goto(base + "/index.html#originals", wait_until="commit"); pg.wait_for_timeout(1500)
    check("Originals: RAWFFAME tra le case di produzione, con link alla pagina", pg.locator('#originals a.ogcasa[href="#rawffame"]').is_visible())
    check("RAWFFAME: nessun errore JavaScript", not errs, "; ".join(errs[:2]))
    ctx.close()


def check_news(browser, base):
    """JH NEWS: portale con testata e sezioni proprie; con articoli finti (Firebase simulato) prima pagina, ultim'ora, articolo, ricerca."""
    import json as _j, time as _t
    now = int(_t.time() * 1000)
    arts = [{"id": "n1", "titolo": "Palermo, approvato il piano del tram", "occhiello": "", "sommario": "Il sommario.", "testo": "Primo.\n\n## Dettagli\n\nSecondo.", "cat": "palermo", "autore": "Redazione", "img": "", "imgCap": "", "vid": "", "fonti": "ANSA | https://www.ansa.it", "stato": "pubblicato", "evidenza": True, "ultimora": True, "sponsor": "", "pubAt": now - 60000, "updated": now - 60000},
            {"id": "n2", "titolo": "Il Palermo vince al Barbera", "occhiello": "", "sommario": "", "testo": "Testo.", "cat": "sport", "autore": "Redazione", "img": "", "imgCap": "", "vid": "dQw4w9WgXcQ", "fonti": "", "stato": "pubblicato", "evidenza": False, "ultimora": False, "sponsor": "", "pubAt": now - 3600000, "updated": now - 3600000}]
    real = open(os.path.join(ROOT, "js", "jhtv-fb.js"), encoding="utf-8").read()
    stub = real.replace("export const enabled =", "const enabled0 =").replace("export async function fb(", "async function fb0(") + """
export const enabled = true;
const TS = m => ({ toMillis: () => m });
const DATA = %s.map(a => ({ ...a, pubAt: TS(a.pubAt), updated: TS(a.updated) }));
export async function fb() { return { db: {}, fs: { collection: () => ({}), where: () => ({}), limit: () => ({}), orderBy: () => ({}), query: () => ({}), Timestamp: { fromMillis: () => ({}) }, getDocs: async () => ({ docs: [] }), onSnapshot: (q, cb) => { setTimeout(() => cb({ docs: DATA.map(a => ({ id: a.id, data: () => a })) }), 50); return () => {}; } } }; }
""" % _j.dumps(arts)
    ctx = make_ctx(browser, 390, 844)
    ctx.route("**/js/jhtv-fb.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=stub) if "news" in (r.request.frame.url if r.request.frame else "") else r.continue_())
    import csv as _csv, io as _io
    out = _io.StringIO(); w = _csv.writer(out)
    w.writerow(["Attiva", "Data", "Rubrica", "Titolo", "Sommario", "Testo", "Firma", "Scade", "Fonte", "Link", "Verifica", "Da", "Quando", "Ticker", "Archivio", "Immagine"])
    w.writerow(["SÌ", "22 dicembre 2026", "Tusa", "Tusa, notizia verificata", "Sommario", "Testo con, virgola e \"virgolette\".\n\nSecondo paragrafo.", "Redazione JH NEWS", "", "Comune", "https://www.comune.tusa.me.it/", "Verificata", "JH News", "22/12/2026 10:00", "SÌ", "", "https://jhtv.eu/img/news/20261222-modena-palermo.webp"])
    w.writerow(["NO", "22 dicembre 2026", "Tusa", "Non pubblicata", "", "", "", "", "", "", "Verificata"])
    w.writerow(["SÌ", "22 dicembre 2026", "Marvel", "Da verificare test", "", "", "", "", "", "", "Da verificare"])
    w.writerow(["SÌ", "20 dicembre 2026", "Harry Potter", "Vecchia notizia scaduta", "Sommario", "Testo.", "Redazione JH NEWS", "21/12/2026", "HBO", "", "Verificata", "", "20/12/2026 10:00"])
    w.writerow(["SÌ", "5 novembre 2026", "Tusa", "Sagra di novembre", "Sommario", "Testo.", "Redazione JH NEWS", "6/11/2026", "Comune", "", "Verificata", "", "05/11/2026 10:00"])
    ctx.route("**/gviz/tq?*sheet=Notizie*", lambda r:r.fulfill(status=200,content_type="text/csv",headers={"Access-Control-Allow-Origin":"*"},body=out.getvalue()))
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(base + "/news.html", wait_until="commit"); pg.wait_for_timeout(2500)
    check("JH NEWS: testata e sezioni proprie (17 categorie)", pg.locator(".nx-logo").first.is_visible() and pg.locator("#nxNav a[href^='#sezione/']").count() == 17)
    check("JH NEWS: prima pagina con l'articolo in evidenza", "tram" in pg.locator(".nx-lead").inner_text())
    check("JH NEWS: ultim'ora nella striscia rossa", pg.locator("#nxTicker").is_visible() and "tram" in pg.locator("#nxTk").inner_text())
    check("JH NEWS: diretta del canale integrata", pg.locator(".nx-dirbox iframe[src*='embed=1']").count() >= 1)
    check("JH NEWS: spazio pubblicitario", pg.locator(".nx-ad").count() >= 1)
    pg.evaluate("window.__l = document.querySelector('.nx-lead')"); pg.wait_for_timeout(2500); check("JH NEWS: la diretta accanto non fa ridisegnare la pagina", pg.evaluate("__l.isConnected"))
    pg.locator(".nx-lead h2 a").click(); pg.wait_for_timeout(500)
    check("JH NEWS: pagina articolo con titolo, autore, fonti e condivisione", pg.locator(".nx-art h1").inner_text().startswith("Palermo") and pg.locator(".nx-src a[href='https://www.ansa.it']").count() == 1 and pg.locator(".nx-share a[href*='wa.me']").count() >= 1)
    pg.locator(".nx-art .nx-salva").click(); pg.goto(base + "/news.html#salvate", wait_until="commit"); pg.wait_for_timeout(600)
    check("JH NEWS: «Salva» mette la notizia tra le salvate, anche nel menu", "tram" in pg.locator(".nx-feed").inner_text() and pg.locator("#nxSalvN").is_visible() and "(1)" in pg.locator("#nxSalvN").inner_text())
    pg.locator(".nx-riga .nx-salva").click(); check("JH NEWS: si toglie dalle salvate", pg.evaluate("localStorage.jh_nw_salvate") == "[]" and not pg.locator("#nxSalvN").is_visible())
    pg.evaluate("localStorage.setItem('jh_nw_visita', JSON.stringify({ prima: 0, ultima: Date.now() - 7200000 }))"); pg.goto("about:blank"); pg.goto(base + "/news.html", wait_until="commit"); pg.wait_for_timeout(2500)
    t = pg.locator("#nx-main").inner_text(); ids = pg.evaluate("[...document.querySelectorAll('.nx-lead h2 a, .nx-riga h3 a')].map(a => a.hash)")
    check("JH NEWS: ogni notizia una volta sola, divisa per giorno", len(ids) == len(set(ids)) == 3 and ("Oggi, " in t or "Ieri, " in t), ids)
    check("JH NEWS: dice quante notizie sono nuove, senza quelle già lette", "Una notizia nuova" in t and pg.locator(".nx-riga .nx-new").count() == 1 and pg.locator(".nx-lead .nx-new").count() == 0, t[:300])
    check("JH NEWS: un solo titolo principale", pg.locator("h1").count() == 1)
    pg.click(".nx-sfo a[href='#sfoglia']"); pg.wait_for_selector(".nx-st[open]"); t1 = pg.inner_text(".nx-stn h2"); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(150)
    check("Sfoglia: una notizia alla volta, avanti con la freccia", pg.inner_text(".nx-stn h2") != t1 and pg.locator(".nx-stp .ok").count() == 1)
    pg.click(".nx-stw header button[aria-label=Pausa]"); check("Sfoglia: si mette in pausa", pg.locator(".nx-st.fermo").count() == 1)
    for _ in range(3): pg.keyboard.press("ArrowRight")
    check("Sfoglia: alla fine dice che sei aggiornato", "Sei aggiornato" in pg.inner_text(".nx-stfine")); pg.locator(".nx-stfine .nx-btn").first.click(); pg.wait_for_timeout(200)
    check("Sfoglia: chiudendo si torna alla prima pagina", pg.locator(".nx-st").count() == 0 and "#" not in pg.url and pg.locator(".nx-lead").is_visible())
    pg.click(".nx-sfo a[href='#sfoglia']"); pg.wait_for_selector(".nx-stn .nx-btn"); pg.click(".nx-stn .nx-btn"); pg.wait_for_timeout(400)
    check("Sfoglia: «Leggi la notizia» apre l'articolo", pg.locator(".nx-st").count() == 0 and pg.inner_text(".nx-art h1") == t1 and "#articolo/" in pg.url)
    pr = pg.inner_text(".nx-pross b"); f0 = pg.evaluate("getComputedStyle(document.querySelector('.nx-body')).fontSize"); pg.click(".nx-aa")
    check("JH NEWS: il testo si ingrandisce", pg.evaluate("getComputedStyle(document.querySelector('.nx-body')).fontSize") != f0); pg.click(".nx-pross"); pg.wait_for_timeout(300)
    check("JH NEWS: in fondo c'è la prossima notizia, diversa da questa", pr != t1 and pg.inner_text(".nx-art h1") == pr)
    pg.evaluate("localStorage.removeItem('jh_nw_testo'); location.hash = '#sezione/sicilia'"); pg.wait_for_timeout(300); pg.click(".nx-ph .nx-segui"); check("JH NEWS: una sezione si segue", pg.evaluate("localStorage.jh_nw_segui") == '["sicilia"]')
    pg.goto(base + "/news.html#cerca/barbera", wait_until="commit"); pg.wait_for_timeout(1200)
    check("JH NEWS: ricerca negli articoli", "Barbera" in pg.locator(".nx-main").inner_text() and "1 articolo" in pg.locator(".nx-ph").inner_text())
    pg.goto(base + "/news.html#video", wait_until="commit"); pg.wait_for_timeout(600)
    check("JH NEWS: video notizie", "Barbera" in pg.locator(".nx-main").inner_text())
    pg.goto(base + "/news.html#articolo/regia-2", wait_until="commit"); pg.wait_for_timeout(900)
    check("JH NEWS: articolo della Regia con immagine e fonte", "Tusa" in pg.locator(".nx-art h1").inner_text() and pg.locator(".nx-fig img[src*='20261222-modena-palermo.webp']").count() == 1 and pg.locator(".nx-src a[href='https://www.comune.tusa.me.it/']").count() == 1)
    check("JH NEWS: il link condiviso è la pagina pubblica della notizia", "jhtv.eu%2Fnotizie%2Ftusa-notizia-verificata.html" in pg.locator(".nx-share a[href*='wa.me']").first.get_attribute("href"))
    check("JH NEWS: la diretta non si carica dentro gli articoli", pg.locator(".nx-dirbox iframe").count() == 0 and pg.locator(".nx-tvcta").count() == 1)
    check("JH NEWS: menu solo con le sezioni che hanno notizie", pg.locator("#nxNav a[data-nav='sezione/palermo']").is_visible() and not pg.locator("#nxNav a[data-nav='sezione/mondo']").is_visible())
    pg.goto(base + "/news.html", wait_until="commit"); pg.wait_for_timeout(700); pg.evaluate("location.hash = ''"); pg.wait_for_timeout(500)
    check("JH NEWS: una notizia scaduta esce dalla prima pagina", "Vecchia notizia" not in pg.locator("#nx-main").inner_text())
    pg.evaluate("location.hash = '#archivio'"); pg.wait_for_timeout(500); T = lambda: pg.locator(".nx-arch .nx-riga h3").all_inner_texts()
    check("Archivio: ci sono tutte, anche le scadute, con l'etichetta", len(T()) == 5 and "In archivio" in pg.locator(".nx-riga", has_text="Vecchia notizia").inner_text(), T())
    pg.locator(".nx-chips a", has_text="Spettacolo").click(); pg.wait_for_timeout(300)
    check("Archivio: filtro per sezione, e la rubrica Harry Potter è Spettacolo", T() == ["Vecchia notizia scaduta"], T())
    pg.locator(".nx-chips a", has_text="Tutte").click(); pg.wait_for_timeout(300); pg.locator(".nx-arf input").type("tusa sagra"); pg.evaluate("dispatchEvent(new Event('storage'))"); pg.wait_for_timeout(200)
    check("Archivio: la ricerca trova parole in ogni punto senza perdere il cursore", T() == ["Sagra di novembre"] and pg.evaluate("document.activeElement.type") == "search", T())
    pg.locator(".nx-arst button").click(); pg.locator(".nx-calbox summary").click()
    # La fixture è del 5 novembre 2026: il mese corrente cambia a ogni esecuzione.
    # Raggiungi il mese esplicito, non semplicemente il primo mese precedente.
    for _ in range(12):
        if "novembre 2026" in pg.locator(".nx-calh b").inner_text().lower(): break
        pg.locator(".nx-calh button[aria-label='Mese precedente']").click()
    check("Archivio: calendario raggiunge novembre 2026", "novembre 2026" in pg.locator(".nx-calh b").inner_text().lower())
    pg.locator(".nx-calg button", has_text=re.compile(r"^5$")).click()
    check("Archivio: dal calendario si sceglie un giorno di un altro mese", T() == ["Sagra di novembre"] and "1 notizia" in pg.locator(".nx-arst").inner_text(), T())
    check("Archivio: niente scorrimento laterale", pg.evaluate("document.documentElement.scrollWidth") <= 390)
    pg.locator(".nx-arst button").click(); pg.locator(".nx-riga h3 a", has_text="Vecchia notizia").click(); pg.wait_for_timeout(400)
    check("Archivio: l'articolo scaduto si apre e lo dice", "Notizia in archivio: è del 20 dicembre 2026" in pg.locator(".nx-art").inner_text())
    pg.goto("about:blank"); ctx.unroute("**/js/jhtv-fb.js*"); pg.goto(base + "/news.html", wait_until="commit"); pg.wait_for_timeout(2500)
    check("JH NEWS: senza ultim'ora la striscia rossa non compare", not pg.locator("#nxTicker").is_visible())
    check("JH NEWS: niente scorrimento laterale", pg.evaluate("document.documentElement.scrollWidth") <= 390)
    pg.goto(base + "/news.html#sezione/sicilia", wait_until="commit"); pg.wait_for_timeout(600)
    check("JH NEWS: solo le notizie attive e verificate", "Tusa, notizia verificata" in pg.locator(".nx-main").inner_text() and "Non pubblicata" not in pg.locator(".nx-main").inner_text())
    check("JH NEWS: nessun errore JavaScript", not errs, "; ".join(errs[:2]))
    ctx.close()


def check_creator_link(browser, base):
    """jhtv.eu/@nome: la pagina 404 porta alla pagina pubblica del creator."""
    ctx = make_ctx(browser, 390, 844)
    body = open(os.path.join(ROOT, "404.html"), encoding="utf-8").read()
    ctx.route("**/@*", lambda route: route.fulfill(status=404, content_type="text/html", body=body))
    pg = ctx.new_page()
    pg.goto(base + "/@Corti.Prova")
    pg.wait_for_url("**/canale.html?h=corti.prova", timeout=10000)
    check("link @nome: porta a canale.html?h=nome (minuscolo)", "canale.html?h=corti.prova" in pg.url)
    pg.goto(base + "/@x")
    check("link @nome troppo corto: resta la pagina «non trovata»", pg.locator("h1", has_text="non c’è più").is_visible())
    ctx.close()


def check_ondemand(browser, base):
    """On Demand: titoli prima degli orari, errori di battitura, filtri che si tolgono, già visti, ritorno alla sezione di prima."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h, real)
        pg, errs = open_page(ctx, base, "ondemand"); pg.wait_for_selector("#odexpv .phk", state="attached", timeout=10000)
        num = lambda: int(re.search(r"\d+", pg.inner_text("#odstat")).group())
        pg.fill("#odq", "natale"); pg.wait_for_timeout(500)
        t = pg.evaluate("[...document.querySelectorAll('#odlist .odc b')].map(x=>x.textContent.toLowerCase())")
        check(f"[{w}] ricerca: prima i titoli con la parola cercata", len(t) >= 6 and all("natale" in x for x in t[:6]) and "«natale»" in pg.inner_text("#odstat"), t[:6])
        pg.fill("#odq", "nattale"); pg.wait_for_timeout(500)
        check(f"[{w}] ricerca: un errore di battitura propone titoli vicini", "Forse cercavi" in pg.inner_text("#odstat") and pg.locator("#odlist .odc").count() > 0)
        pg.fill("#odq", "xyzqqk"); pg.wait_for_timeout(500)
        check(f"[{w}] ricerca: senza risultati propone i generi", pg.locator("#odlist .odempty [data-pa=odgen]").count() >= 3)
        pg.locator("#odlist .odempty [data-pa=odgen]").first.click(); pg.wait_for_timeout(300)
        check(f"[{w}] ricerca: il genere scelto svuota la ricerca e apre il catalogo", pg.input_value("#odq") == "" and pg.locator("#odlist .odc").count() > 0)
        pg.click('[data-odv="exp"]'); pg.fill("#odq", "natale"); pg.click("#odqx"); pg.wait_for_timeout(300)
        check(f"[{w}] ricerca: cancellando si torna a Esplora", pg.locator("#odexpv").is_visible())
        pg.click('#odexpv [data-pa=oddur][data-k=s]'); pg.wait_for_timeout(300)
        n = num(); check(f"[{w}] «Meno di 30 min» filtra il catalogo", 0 < n < 252 and pg.locator("#odAct [data-odx=d]").is_visible())
        v = pg.get_attribute("#odlist .odc", "data-od"); pg.evaluate("v => localStorage.setItem('jh_od', JSON.stringify({[v]: {t: 600, d: 600, at: Date.now()}}))", v)
        if w < 500:
            check("[390] filtri chiusi finché non servono", pg.locator("#odFP").is_hidden()); pg.click("#odFb")
        pg.click("#odSeen"); pg.wait_for_timeout(200)
        check(f"[{w}] «Nascondi già visti» toglie il titolo finito", num() == n - 1)
        pg.click('#odAct [data-odx="*"]'); pg.wait_for_timeout(200)
        check(f"[{w}] «Togli tutti» azzera i filtri", num() > n and pg.locator("#odAct").is_hidden() and pg.evaluate("document.documentElement.scrollWidth") <= w)
        # raccolte in una riga sola, «Un titolo alla volta», scelta in due
        pg.click('[data-odv="exp"]'); pg.wait_for_timeout(200); r0 = pg.locator("#ph-odk .phk").first.get_attribute("data-v"); pg.locator("#ph-odk .odrc button[aria-pressed=false]").first.click()
        check(f"[{w}] Esplora: le raccolte cambiano nella stessa riga", pg.locator("#ph-odk .phk").first.get_attribute("data-v") != r0 and pg.locator("#ph-odk .odrc [aria-pressed=true]").count() == 1)
        pg.evaluate("localStorage.removeItem('jh_mylist')"); pg.click("[data-pa=uttv]"); pg.wait_for_selector("#utD[open] #utC"); t1 = pg.inner_text("#utC h4")
        pg.click("[data-ut=no]"); pg.wait_for_timeout(400); no = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('jh_no')||'{}')).length"); t2 = pg.inner_text("#utC h4")
        pg.click("[data-ut=ind]"); pg.wait_for_timeout(100)
        check(f"[{w}] Un titolo alla volta: «No» passa al prossimo, «Torna indietro» lo riporta", no == 1 and t2 != t1 and pg.inner_text("#utC h4") == t1 and pg.evaluate("localStorage.getItem('jh_no')") == "{}")
        bx = pg.locator("#utC").bounding_box(); pg.mouse.move(bx["x"] + 100, bx["y"] + 60); pg.mouse.down(); pg.mouse.move(bx["x"] + 180, bx["y"] + 60, steps=4); pg.mouse.move(bx["x"] + 280, bx["y"] + 60, steps=4); pg.mouse.up(); pg.wait_for_timeout(400)
        my = lambda: pg.evaluate("JSON.parse(localStorage.getItem('jh_mylist')||'[]')")
        check(f"[{w}] Un titolo alla volta: trascinando a destra è un sì e va nella lista", len(my()) == 1 and pg.inner_text("#utC h4") == t2, my())
        for _ in range(2): pg.click("[data-ut=si]"); pg.wait_for_timeout(400)
        check(f"[{w}] Un titolo alla volta: dopo tre sì mostra i tre titoli", pg.locator("#utD .utx li").count() == 3 and pg.locator("[data-ut=manda]").is_visible() and pg.evaluate("document.documentElement.scrollWidth") <= w)
        m = my(); pg.goto(f"{base}/index.html?scegli={','.join(m)},no#ondemand", wait_until="commit"); pg.wait_for_selector("#utD[open] #utC", timeout=10000); pg.click("[data-ut=no]"); pg.wait_for_timeout(400); pg.click("[data-ut=si]"); pg.wait_for_timeout(400)
        check(f"[{w}] Scegliete insieme: al primo sì si decide", pg.locator("[data-ut=dillo]").is_visible() and pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('jh_no')||'{}')).length") == 0)
        pg.click("[data-ut=x]"); pg.wait_for_timeout(200); check(f"[{w}] Scegliete insieme: chiudendo l'indirizzo torna pulito", "scegli=" not in pg.url and not pg.locator("#utD").is_visible())
        check(f"[{w}] On Demand senza errori", not errs, errs[:2]); ctx.close()


def check_pagine(browser, base):
    """Pagine aperte da Google e dai link: film (video nella pagina, lista, ripresa), catalogo con ricerca, notizia, 404. Pagine appena generate."""
    d = tempfile.mkdtemp(); T = "Titolo,Sottotitolo e canale,Video YouTube (link),Durata,Fascia,Tipo,Attivo,Note,Categorie,Diritti,In evidenza,Creator,Data di pubblicazione,Trama,Cast,Anno"
    open(d + "/l.csv", "w", encoding="utf-8").write("\n".join([T] + [f"Film numero {i},Prova · da Canale,https://youtu.be/TESTvideo{i:02d},1:30:00,Film,Normale,SI,,{'Commedia' if i % 3 else 'Azione'},Da verificare,,,,,," for i in range(30)]))
    for x in ("css", "js", "img", "logo-bug.png", "404.html", "notizie"): os.symlink(os.path.join(ROOT, x), os.path.join(d, x))
    subprocess.run(["node", "tools/pagine-titoli.mjs", d + "/l.csv", d], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=d, **k)
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); B = f"http://127.0.0.1:{srv.server_port}"
    YTF = "window.YT={Player:function(id,o){const p={getCurrentTime:()=>900,getDuration:()=>5400,getPlayerState:()=>1};window.__o=o;setTimeout(()=>o.events.onReady({target:p}),0)}};onYouTubeIframeAPIReady();"
    for w, h in ((1280, 900), (390, 844)):
        ctx = browser.new_context(viewport={"width": w, "height": h}); errs = []
        ctx.route(lambda u: not u.startswith(B), lambda r: r.fulfill(status=200, content_type="text/javascript", body=YTF) if "iframe_api" in r.request.url else r.fulfill(status=200, content_type="text/html", body="") if "embed" in r.request.url else r.abort())
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); largo = lambda: pg.evaluate("document.documentElement.scrollWidth") > w
        pg.goto(B + "/guarda/TESTvideo01.html"); pg.click("[data-lista]")
        check(f"[{w}] pagina film: La mia lista è quella dell'app", pg.evaluate("localStorage.jh_mylist") == '["TESTvideo01"]' and not largo())
        pg.click(".pg-play"); pg.wait_for_timeout(300)
        check(f"[{w}] pagina film: il video parte nella pagina, senza niente sopra", "embed/TESTvideo01?autoplay=1" in pg.get_attribute("#pgyt", "src") and pg.evaluate("(()=>{const r=pgyt.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===pgyt&&!document.querySelector('.pg-play')})()"))
        pg.goto(B + "/guarda/TESTvideo01.html")
        check(f"[{w}] pagina film: riprende dal punto lasciato", "Riprendi da 15 min" in pg.inner_text(".pg-play"), pg.inner_text(".pg-play"))
        pg.click(".pg-cr a >> nth=1"); pg.wait_for_selector("#pgq:visible")
        check(f"[{w}] catalogo: la categoria arriva dal film", pg.locator(".pg-cat:visible").count() == 1 and pg.inner_text(".pg-chips [aria-current]").startswith("Commedia"))
        pg.click(".pg-chips a >> nth=0"); n = pg.locator(".pg-cat li:visible").count(); pg.locator(".pg-tutti:visible").first.click()
        check(f"[{w}] catalogo: primi titoli e «Vedi tutti»", n == (20 if w > 760 else 12) and pg.locator(".pg-cat li:visible").count() == 20, n)
        pg.goto(B + "/404.html"); pg.fill("input[name=q]", "numero 29"); pg.keyboard.press("Enter"); pg.wait_for_selector("#pgq:visible")
        check(f"[{w}] 404: la ricerca arriva al catalogo", pg.locator(".pg-cat li:visible").count() == 1 and "1 titolo trovato" in pg.inner_text("#pgsay") and not largo())
        nz = sorted(f for f in os.listdir(os.path.join(ROOT, "notizie")) if f.endswith(".html"))
        if nz and "data-ascolta" in open(os.path.join(ROOT, "notizie", nz[0]), encoding="utf-8").read():
            pg.goto(B + "/notizie/" + nz[0]); check(f"[{w}] notizia: sezioni, ascolto e condivisione", pg.locator(".nx-nav li").count() > 3 and pg.locator("[data-condividi]:visible").count() == 2 and not largo())
            pg.evaluate("""() => {let p=document.createElement('p');p.id='qa-lungo-url';p.textContent='https://example.test/'+'documento-ufficiale-'.repeat(12)+'.pdf';document.querySelector('.nx-body').append(p)}""")
            check(f"[{w}] notizia: URL lungo leggibile senza overflow", not largo())
            pg.locator("#qa-lungo-url").evaluate("el=>el.remove()")
        check(f"[{w}] pagine dai link senza errori", not errs, errs[:2]); ctx.close()
    srv.shutdown()


def check_admin(browser, base):
    """Pannello Admin con un Firebase finto: Da fare, contatti, conferme, moderazione, account."""
    fake = open(os.path.join(ROOT, "tests/fake-firebase.js"), encoding="utf-8").read(); t = lambda d: {"$t": d * 864e5}
    c = lambda nome, tipo, d: {"kind": "programma", "nome": nome, "mail": "prova@example.com", "tel": "", "area": "", "tipo": tipo, "msg": "Messaggio di prova.", "link": "", "note": "", "status": "nuovo", "created": t(d)}
    db = {"roles/ad1": {"role": "admin"}, "contatti/c1": c("Persona Uno", "Documentario", -1), "contatti/c2": c("Persona Due", "Contatti · Togliere un contenuto", -5),
          "creatorRequests/u2": {"name": "Prova", "email": "due@example.com", "channelName": "Canale di Prova", "description": "Corti.", "links": "", "status": "pending", "note": "", "updated": t(-2)},
          "videos/v1": {"owner": "u3", "title": "Corto di prova", "yt": "abcdefghijk", "description": "", "categories": [], "status": "review", "publishAt": t(1), "updated": t(-1), "modNote": ""},
          "accounts/u4": {"name": "Spettatore", "email": "quattro@example.com", "created": t(-3)}}
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h); errs = []
        ctx.route("**/firebasejs/**", lambda r: r.fulfill(status=200, body=fake, content_type="text/javascript", headers={"Access-Control-Allow-Origin": "*"}))
        ctx.route("**/js/jhtv-firebase-config.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body='window.JHTV_FIREBASE={apiKey:"x",authDomain:"x",projectId:"x"};'))
        ctx.add_init_script("window.__DB=%s;window.__USER={uid:'ad1',displayName:'Prova',email:'prova@example.com'};" % json.dumps(db))
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); st = lambda k: pg.evaluate("k => window.__STORE.get(k)", k)
        largo = lambda: pg.evaluate("document.documentElement.scrollWidth") > w; tab = lambda n: pg.locator("[data-tab=%s]" % n).click()
        pg.goto(base + "/admin.html"); pg.wait_for_selector(".todo", timeout=10000)
        check(f"[{w}] admin: «Da fare» con le rimozioni in cima e i numeri nelle schede", "togliere un contenuto" in pg.locator(".todo").first.inner_text() and "5 giorni" in pg.locator(".todo").first.inner_text() and pg.inner_text("[data-tab=contatti] .n") == "2" and not largo())
        pg.locator(".todo").first.get_by_role("button").click(); pg.wait_for_selector(".row")
        check(f"[{w}] admin: contatti, rimozioni per prime e nessun Elimina sui nuovi", "Persona Due" in pg.locator(".row").first.inner_text() and pg.get_by_role("button", name="Elimina").count() == 0 and not largo())
        r = pg.locator(".row").first; r.locator("summary").click(); r.locator("textarea").fill("Da sentire"); r.get_by_role("button", name="Salva la nota").click(); pg.wait_for_selector("text=Nota salvata.")
        pg.locator(".row").first.get_by_role("button", name="Prendi in carico").click(); pg.wait_for_timeout(400)
        check(f"[{w}] admin: nota e stato salvati, numero aggiornato", st("contatti/c2")["note"] == "Da sentire" and st("contatti/c2")["status"] == "in corso" and pg.inner_text("[data-tab=contatti] .n") == "1")
        tab("moderazione"); pg.wait_for_selector(".row"); pg.get_by_role("button", name="Rifiuta", exact=True).click(); pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        ok = st("videos/v1")["status"] == "review"; pg.get_by_role("button", name="Rifiuta", exact=True).click(); pg.locator("dialog .motivi button").first.click(); no = not largo(); pg.locator("dialog .bt.main").click(); pg.wait_for_timeout(400)
        check(f"[{w}] admin: Esc annulla, il rifiuto porta il motivo scelto", ok and no and st("videos/v1")["status"] == "rejected" and "Diritti" in st("videos/v1")["modNote"], st("videos/v1"))
        tab("richieste"); pg.wait_for_selector(".row"); pg.get_by_role("button", name="Approva", exact=True).click(); pg.locator("dialog .bt.main").click(); pg.wait_for_selector("text=è ora un Creator")
        check(f"[{w}] admin: Creator approvato", st("roles/u2")["role"] == "creator")
        tab("account"); pg.wait_for_selector(".row"); pg.get_by_role("button", name="Sospendi").click(); pg.locator("dialog .bt.main").click(); pg.wait_for_selector("text=Account sospeso")
        check(f"[{w}] admin: account sospeso, senza errori", st("roles/u4")["suspended"] is True and not largo() and not errs, errs[:2]); ctx.close()


def check_servizio(browser, base):
    """Privacy (dati sul dispositivo) e pagina senza connessione, con il service worker vero e un server che si spegne."""
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h); errs = []; pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
        pg.goto(base + "/privacy.html"); check(f"[{w}] privacy: senza dati lo dice", "Non c'è niente" in pg.inner_text("#dlista") and pg.locator("#dtutto").is_hidden())
        pg.evaluate("""() => { const s = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); s('jh_mylist', ['a', 'b']); s('jh_od', { x: { t: 1 } }); s('jh_follow', { u: 'n' }); s('jh_favch', ['news']); s('jh_theme', 'dark'); s('altro_sito', '1') }"""); pg.reload()
        t = pg.inner_text("#dlista"); check(f"[{w}] privacy: elenco dei dati sul dispositivo", "2 titoli" in t and "1 video" in t and "2 canali" in t and "Impostazioni" in t and pg.evaluate("document.documentElement.className") == "dark", t)
        pg.get_by_role("button", name="Cancella: La mia lista").click()
        check(f"[{w}] privacy: si cancella una voce sola", pg.evaluate("[localStorage.jh_mylist, !!localStorage.jh_od]") == [None, True] and "La mia lista" not in pg.inner_text("#dlista"))
        pg.click("#dtutto"); check(f"[{w}] privacy: cancella tutto, solo di JH TV", pg.evaluate("Object.keys(localStorage)") == ["altro_sito"])
        rotti = pg.evaluate("[...document.querySelectorAll('nav a, .testo a[href^=\\'#\\']')].filter(a => !document.getElementById(a.hash.slice(1))).length")
        check(f"[{w}] privacy: indice giusto e pagina nello schermo", rotti == 0 and pg.evaluate("document.documentElement.scrollWidth") <= w and not errs, errs); ctx.close()
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); B = f"http://127.0.0.1:{srv.server_port}"
    nz = "/notizie/" + sorted(f for f in os.listdir(os.path.join(ROOT, "notizie")) if f.endswith(".html"))[0]
    ctx = browser.new_context(viewport={"width": 390, "height": 844}); ctx.route(lambda u: not u.startswith(B), lambda r: r.abort()); pg = ctx.new_page()
    pg.goto(B + "/privacy.html"); pg.evaluate("navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(() => new Promise(r => { const f = () => navigator.serviceWorker.controller ? r() : setTimeout(f, 100); f() }))")
    pg.goto(B + nz); titolo = pg.inner_text("h1"); srv.shutdown(); srv.server_close()
    pg.goto(B + "/index.html"); check("senza rete: pagina chiara al posto della scritta", pg.inner_text("h1") == "Sei senza connessione" and pg.evaluate("document.querySelector('img').naturalWidth") > 0)
    pg.wait_for_selector("#l a"); pg.click("#r"); pg.wait_for_selector("#s:has-text('Ancora niente rete')")
    pg.click("#l a"); check("senza rete: la notizia già letta si riapre con il suo stile", pg.inner_text("h1") == titolo and pg.evaluate("getComputedStyle(document.querySelector('.nx-nav ul') || document.body).display") == "flex")
    pg.goto(B + "/regia.html"); check("senza rete: vale per ogni pagina", pg.inner_text("h1") == "Sei senza connessione"); ctx.close()


def check_primo_accesso(browser, base):
    """Prima visita: benvenuto; installazione guidata per dispositivo; browser interni di Instagram e simili."""
    IPH = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"; AND = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"
    ctx = make_ctx(browser, 390, 844); pg, errs = open_page(ctx, base, "home")
    check("benvenuto: si vede alla prima visita, nel primo schermo", pg.locator("#phwel").is_visible() and pg.evaluate("document.getElementById('phwel').getBoundingClientRect().top") < 700)
    pg.click("#phwel [data-k='ragazzi e giovani']"); pg.wait_for_timeout(900)
    check("benvenuto: «Per i ragazzi» apre la categoria", pg.evaluate("location.hash") == "#ondemand" and pg.locator("#phwel").is_hidden())
    pg.goto(base + "/index.html?due=1#home", wait_until="commit"); pg.wait_for_timeout(1500); check("benvenuto: chi torna non lo rivede", pg.locator("#phwel").is_hidden() and not errs, errs[:2]); ctx.close()
    for nome, ua, tab, testo in (("iPhone", IPH, "ios", "Aggiungi alla schermata Home"), ("Android", AND, "android", "Installa app"), ("Instagram su iPhone", IPH + " Instagram 350.0", "ios", "dentro Instagram"), ("Facebook su Android", AND + " [FB_IAB/FB4A;FBAV/480.0]", "android", "Aprila in Chrome")):
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, user_agent=ua, locale="it-IT"); ctx.route(lambda u: not u.startswith(base), lambda r: r.abort()); pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(base + "/index.html#installa", wait_until="commit"); pg.wait_for_selector("#instpanel[open]", timeout=8000)
        check(f"installazione su {nome}: istruzioni giuste", pg.get_attribute(f"[data-ins={tab}]", "aria-pressed") == "true" and testo in pg.inner_text("#instpanel") and pg.locator("#instchrome").is_visible() == nome.startswith("Facebook") and pg.evaluate("document.documentElement.scrollWidth") <= 390, pg.inner_text("#instpanel")[:200])
        pg.keyboard.press("Escape"); ok = pg.locator("#instpanel").is_hidden()
        if nome.startswith("Instagram"):
            r = pg.evaluate("import('./js/jhtv-fb.js').then(F => F.signIn().then(() => '', e => F.loginErr(e)))"); check("accesso da Instagram: spiegato subito", "Apri nel browser" in r and "Instagram" in r, r)
        check(f"installazione su {nome}: si chiude con Esc, senza errori", ok and not errs, errs[:2]); ctx.close()


def check_accesso(browser, base):
    """Profilo: invito a iscriversi con Google, con un Firebase finto in cui l'accesso riesce, si interrompe o è bloccato dentro Instagram."""
    fake = open(ROOT + "/tests/fake-firebase.js", encoding="utf-8").read()
    for a, b in (("onAuthStateChanged = (a, f) => setTimeout(", "onAuthStateChanged = (a, f) => (window.__CB = f, setTimeout("), ("|| null), 0), signOut", "|| null), 0)), signOut"), ("getAuth = () => ({})", "getAuth = () => (window.__AU ||= {})"),
                 ("signInWithPopup = async () => {}", "signInWithPopup = async (a) => { if (window.__NO) return; a.currentUser = window.__USER = { uid: 'n1', displayName: 'Ada Prova', email: 'p@example.com' }; await window.__CB(window.__USER); }")):
        assert a in fake, a; fake = fake.replace(a, b)
    H = {"Access-Control-Allow-Origin": "*"}
    def apri(w, no=False, ua=None, q=""):
        ctx = browser.new_context(viewport={"width": w, "height": 844}, timezone_id="Europe/Rome", **({"user_agent": ua} if ua else {})); errs = []
        def route(r):
            u = r.request.url
            if "firebasejs" in u: return r.fulfill(status=200, body=fake, content_type="text/javascript", headers=H)
            if "jhtv-firebase-config" in u: return r.fulfill(status=200, content_type="text/javascript", body='window.JHTV_FIREBASE={apiKey:"x",authDomain:"x",projectId:"x"};')
            return r.continue_() if u.startswith("http://localhost") else r.fulfill(status=404, body="")
        ctx.route("**/*", route); ctx.add_init_script("window.__DB={};window.__NO=%d;if(!localStorage.jh_mylist)localStorage.jh_mylist='[\"a\",\"b\"]'" % no)
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.goto(base + "/index.html" + q + "#profilo", wait_until="commit"); pg.wait_for_selector("#accBox .bt.g"); return ctx, pg, errs
    box = lambda pg: pg.locator("#accBox").inner_text()
    for w in (1280, 390):
        ctx, pg, errs = apri(w); t = box(pg); g = pg.locator("#accBox .bt.g")
        check(f"[{w}] accesso: invito con ciò che hai già su questo dispositivo", "Hai 2 titoli in lista" in t and "Continua con Google" in t and "cancellare l'account" in t, t)
        pg.wait_for_function("document.querySelector('.etv img').naturalWidth>0", timeout=8000)
        check(f"[{w}] accesso: pulsante grande, nella prima schermata, nessuno scorrimento laterale", (lambda b: b["height"] >= 52 and b["y"] + b["height"] < 844 - (80 if w < 600 else 0))(g.bounding_box()) and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), g.bounding_box())
        g.click(); pg.wait_for_selector("#accBox .eok"); t = box(pg)
        check(f"[{w}] accesso: dopo l'ingresso conferma col nome e ciò che è stato salvato", "Sei dentro, Ada" in t and "2 titoli in lista" in t and pg.evaluate("localStorage.jh_acc") == "1" and not errs, (t, errs[:2])); ctx.close()
    ctx, pg, errs = apri(390, no=True); pg.locator("#accBox .bt.g").click(); pg.wait_for_timeout(500)
    check("accesso: finestra di Google chiusa, si spiega e si può riprovare", "Non sei entrato" in box(pg) and pg.locator("#accBox .bt.g").is_enabled())
    pg.locator(".eno").click(); check("accesso: «Non ora» riduce l'invito e lascia il pulsante", pg.locator(".eschermi").count() == 0 and pg.locator("#accBox .bt.g").is_visible() and pg.locator("#accBox").bounding_box()["height"] < 190 and not errs, errs[:2])
    pg.reload(); pg.wait_for_selector("#accBox .bt.g"); check("accesso: «Non ora» resta anche dopo", pg.locator(".eschermi").count() == 0); ctx.close()
    ctx, pg, errs = apri(390, ua="Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Instagram 300.0")
    check("accesso: dentro Instagram lo dice prima e offre il link", "Sei dentro Instagram" in box(pg) and "Copia il link" in box(pg) and "Continua con Google" not in box(pg)); ctx.close()
    ctx, pg, errs = apri(390, ua="Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/130 JHTVApp/1.5")
    check("accesso: dentro l'app JH TV porta al browser", pg.locator("#accBox a.bt.g").get_attribute("href") == "./?apri=browser" and "Continua con Google" not in box(pg) and not errs, errs[:2]); ctx.close()
    ctx, pg, errs = apri(390, ua="Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/130"); check("accesso: in un'altra app con pagina web interna offre il link", "Copia il link" in box(pg)); ctx.close()
    ctx, pg, errs = apri(390, q="?creator=1"); check("accesso: da «Diventa Creator» parla ai creator", "Diventa Creator" in box(pg) and "tua pagina canale" in box(pg) and pg.locator(".eno").count() == 0 and not errs, errs[:2]); ctx.close()


def check_commedia(browser, base):
    """JH Commedia (canale 6): solo commedie, adulti dopo le 22:30, mai lo stesso film insieme su un altro canale; tasto 6, colore e griglia della Guida TV."""
    real = open(os.path.join(ROOT, "tests", "fixtures", "libreria-reale.csv"), encoding="utf-8").read()
    src = open(os.path.join(ROOT, "js", "jhtv-main.js"), encoding="utf-8").read(); k = src.rstrip().rfind("}")
    ctx = make_ctx(browser, 1280, 900, real)
    ctx.route("**/js/jhtv-main.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=src[:k] + ";window.__pal={buildToday,isSpot,find:v=>LIB.find(x=>x.vid===v),n:()=>LIB?LIB.length:0};\n" + src[k:]))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(base + "/index.html?ch=commedia#jhtv", wait_until="commit"); pg.wait_for_function("window.__pal && window.__pal.n() > 50", timeout=20000)
    r = pg.evaluate("""() => { const P = window.__pal, bad = [], seen = new Set();
      for (let k = 0; k < 7; k++) { const d = new Date(); d.setDate(d.getDate() + k); d.setHours(12, 0, 0, 0); const A = P.buildToday(d, "commedia").filter(p => !P.isSpot(p) && p[3]);
        for (const p of A) { const it = P.find(p[3]); seen.add(p[3]); if (!it || !/commedi/i.test((it.gen || "") + (it.sub || ""))) bad.push("non è una commedia: " + p[1]);
          const m = ((p[5] % 1440) + 1440) % 1440; if (it && it.tipo === "adulti" && m < 1350 && m >= 420) bad.push("adulti di giorno: " + p[1]);
          for (const c of ["jhtv", "azione", "avventura", "animazione"]) for (const x of P.buildToday(d, c)) if (x[3] === p[3] && !P.isSpot(x) && x[5] < p[5] + p[6] / 60 && p[5] < x[5] + x[6] / 60) bad.push("insieme su " + c + ": " + p[1]); } }
      return [bad, seen.size] }""")
    check("JH Commedia: solo commedie, adulti di notte, mai insieme su un altro canale", not r[0] and r[1] >= 10, r)
    pg.wait_for_timeout(800)
    check("JH Commedia: titolo e Guida TV", "JH Commedia" in pg.title() and "JH Commedia" in pg.locator("#jhtv .epgh h2").inner_text() and pg.locator("#gnow .gn.cm").count() == 1)
    pg.locator("#jhtv").get_by_text("Griglia", exact=True).click(); pg.wait_for_timeout(300); y = pg.evaluate("[document.getElementById('ech6n').getBoundingClientRect(),document.getElementById('erow6').getBoundingClientRect()].map(b=>b.top+b.height/2)")
    check("Guida TV: sesta riga allineata al suo canale", abs(y[0] - y[1]) < 30 and pg.locator("#erow6 .eb").count() > 3, y)
    pg.goto("about:blank"); pg.goto(base + "/index.html#top", wait_until="commit"); pg.wait_for_timeout(2500); pg.keyboard.press("6"); pg.wait_for_timeout(1200)
    check("Telecomando: il tasto 6 porta su JH Commedia", "ch=commedia" in pg.url and "ch-commedia" in pg.evaluate("document.documentElement.className"))
    check("JH Commedia senza errori", not errs, errs[:2]); ctx.close()
    ctx = make_ctx(browser, 390, 844, real); pg = ctx.new_page(); pg.goto(base + "/index.html?ch=commedia#jhtv", wait_until="commit"); pg.wait_for_timeout(3000)
    x = pg.evaluate("(()=>{const r=document.querySelector('#jhtv [data-pch=commedia]').getBoundingClientRect();return[r.left,r.right]})()")
    check("[390] Guida TV: il canale scelto si vede tutto nella fila", x[0] >= 0 and x[1] <= 391, x); ctx.close()


def check_film(browser, base):
    """On Demand e pagina del film: filtri combinabili, «+» sulle schede, «Visto», ora di fine, titolo in alto."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h, real)
        ctx.route("**/iframe_api", lambda r: r.fulfill(status=200, body=FAKE_YT.replace("getCurrentTime(){return 100}getDuration(){return 100}", "getCurrentTime(){return 600}getDuration(){return 6000}"), headers={"content-type": "text/javascript"}))
        pg, errs = open_page(ctx, base, "ondemand"); pg.wait_for_timeout(1500)
        check(f"[{w}] On Demand: le schede di Esplora sono intere, senza tagli laterali", pg.evaluate("(()=>{const e=document.querySelector('.odseg');return e.scrollWidth<=e.clientWidth+1})()"))
        if w < 500:
            check("[390] On Demand: le schede di Esplora sono nella prima schermata", pg.evaluate("document.querySelector('.odseg').getBoundingClientRect().bottom<document.querySelector('.tabbar').getBoundingClientRect().top"))
        plus = pg.locator("#odexpv .phpl").first; v = plus.get_attribute("data-v"); plus.click()
        check(f"[{w}] On Demand: «+» salva nella lista senza aprire il film", v in pg.evaluate("localStorage.jh_mylist") and plus.get_attribute("aria-pressed") == "true" and pg.locator("#odm.on").count() == 0)
        pg.click('[data-odv="cat"]'); pg.wait_for_timeout(300)
        if w < 500: pg.click("#odFb")
        num = lambda: int(re.search(r"\d+", pg.inner_text("#odstat")).group())
        tot = num(); pg.select_option("#odGen", "Commedia"); g = num()
        pro = pg.evaluate("[...document.querySelectorAll('#odPro option')].map(o=>[o.value,o.textContent]).filter(o=>o[0])")
        pg.select_option("#odPro", pro[0][0]); n = num()
        check(f"[{w}] Catalogo: genere e casa di produzione insieme, con il numero giusto", 0 < n <= g < tot and f"({n})" in pro[0][1], (tot, g, n, pro[0]))
        pg.click('#odAct [data-odx="g"]')
        check(f"[{w}] Catalogo: togliendo il genere resta la casa di produzione", num() >= n and pg.input_value("#odPro") == pro[0][0] and pg.input_value("#odGen") == "")
        pg.click("#odlist .odc"); pg.wait_for_timeout(900)
        vid = pg.evaluate("location.hash.split('/')[1]")
        check(f"[{w}] Pagina del film: dice a che ora finisce", bool(re.search(r"Finisce alle \d\d:\d\d", pg.inner_text("#wfine"))), pg.inner_text("#wfine"))
        r = pg.evaluate("(()=>{const a=document.querySelector('#odm .odv').getBoundingClientRect(),b=document.getElementById('odctl').getBoundingClientRect(),t=document.getElementById('wt').getBoundingClientRect();return[a.width/a.height,b.top-a.bottom,t.top-b.bottom]})()")
        check(f"[{w}] Pagina del film: video 16:9, comandi e titolo sotto e mai sopra", abs(r[0] - 16 / 9) < .02 and r[1] >= -1 and r[2] >= 0, r)
        pg.click("#wseen"); pg.wait_for_timeout(5500)
        od = lambda: pg.evaluate("v=>JSON.parse(localStorage.jh_od||'{}')[v]||null", vid)
        check(f"[{w}] «Visto» resta segnato anche mentre il film gira", pg.inner_text("#wseent") == "Già visto" and od()["t"] == od()["d"], od())
        pg.click("#wseen"); check(f"[{w}] «Visto» si toglie", od()["t"] == 0 and pg.inner_text("#wseent") == "Visto")
        ids = pg.evaluate("[...new Set([...document.querySelectorAll('#wrel .wri')].map(x=>x.dataset.wgo))].slice(0,3)")
        p2 = ctx.new_page(); p2.goto(base + "/index.html"); p2.evaluate("i=>localStorage.removeItem('jh_odv')||localStorage.setItem('jh_od',JSON.stringify({[i[0]]:{t:3600,d:3600,at:3},[i[1]]:{t:0,d:3600,at:2},[i[2]]:{t:900,d:3600,at:1}}))", ids)
        for pag, sel in (("home", "#ph-cont"), ("ondemand", "#ph-odc")):
            p2.goto(base + "/index.html?x=" + pag + "#" + pag); p2.wait_for_timeout(2500)
            c = p2.evaluate("s=>[...document.querySelectorAll(s+' [data-pa=play]')].map(x=>x.dataset.v)", sel)
            check(f"[{w}] «Continua a guardare» ({pag}): solo iniziati e non finiti", c == [ids[2]], (c, ids))
        p2.close()
        if w > 500:
            pg.click("#wmore"); pg.locator("#odm").evaluate("e=>{e.scrollTop=1400}"); pg.wait_for_timeout(500)
            check("[1280] Pagina del film: scorrendo il titolo resta in alto", pg.evaluate("+getComputedStyle(document.getElementById('odt')).opacity") == 1)
        check(f"[{w}] Pagina del film senza errori né scorrimento laterale", not errs and pg.evaluate("document.getElementById('odm').scrollWidth") <= w, errs[:2]); ctx.close()


def check_generale(browser, base):
    """Regole valide in tutte le pagine: testi non sotto 12,5 px, niente Tab nella Diretta nascosta, un solo titolo principale, pagina che non salta, risparmio dati."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h, real); pg, errs = open_page(ctx, base, "home"); pg.wait_for_timeout(1500); bad, h1, tab = {}, {}, {}
        for p in ("home", "jhtv", "ondemand", "originals", "community", "profilo", "chisiamo", "contatti", "proponi", "pubblicita", "lavora"):
            pg.evaluate("p => { location.hash = '#' + p }", p); pg.wait_for_timeout(350)
            r = pg.evaluate("""() => { const v = e => e.offsetWidth > 1 && getComputedStyle(e).visibility !== 'hidden'; return [
              [...new Set([...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && v(e) && !e.closest('#tv,[aria-hidden=true]') && (f => f > 1 && f < 12.4)(parseFloat(getComputedStyle(e).fontSize))).map(e => e.tagName + '.' + e.className))],
              [...document.querySelectorAll('h1,[aria-level="1"]')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').length,
              [...document.querySelectorAll('.herov2 button,.herov2 a,.herov2 input')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').length] }""")
            if r[0]: bad[p] = r[0]
            if r[1] != 1: h1[p] = r[1]
            if r[2]: tab[p] = r[2]
        check(f"[{w}] tutte le pagine: nessun testo sotto i 12,5 px", not bad, bad)
        check(f"[{w}] tutte le pagine: un solo titolo principale", not h1, h1)
        check(f"[{w}] tutte le pagine: la Diretta nascosta non riceve il tasto Tab", not tab and not errs, [tab, errs]); ctx.close()
        # Il fixture senza Regia è manuale e tra due TG può mostrare un cartello.
        # Proviamo l'avvio automatico mentre un vero TG del fixture è in onda.
        ctx = make_ctx(browser, w, h, real); ctx.add_init_script("localStorage.jh_pftab = 'imp'")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T18:30:30+01:00"))
        pg.goto(f"{base}/index.html#profilo", wait_until="commit"); pg.wait_for_timeout(3500)
        pg.wait_for_selector("[data-pf=risp]"); pg.click("[data-pf=risp]"); on = pg.get_attribute("[data-pf=risp]", "aria-checked")
        pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(700); q = pg.evaluate("[...document.querySelectorAll('#phRows .phth img')].every(i => i.src.includes('mqdefault'))")
        pg.evaluate("location.hash = '#top'"); pg.wait_for_timeout(900); onda = "#ytp, #tv .tg-news-card, #tv .tg-news-video, #tv .mw-broadcast, #tv video.intro"; fermo = pg.locator(onda).count() == 0
        pg.evaluate("localStorage.jh_risp = '0'"); pg.reload(); pg.wait_for_timeout(1500) # senza risparmio parte da sola
        check(f"[{w}] risparmio dati: copertine leggere e diretta solo se la tocchi", on == "true" and q and fermo and pg.locator(onda).count() >= 1 and not errs, [on, q, fermo, errs])
        # Stesso fixture: dopo il TG, l'intervallo e l'anticipazione non devono
        # essere scambiati per playback assente. Verifichiamo il cartello reale.
        for when, selector, name in (("18:38:00", "#tv .int:not(.err)", "Intervallo"), ("18:56:00", "#tv .idn.tp", "Tra poco")):
            pg.clock.set_fixed_time(datetime.fromisoformat(f"2026-12-29T{when}+01:00"))
            pg.reload(); pg.wait_for_timeout(1500)
            slate = pg.locator(selector)
            label = slate.get_attribute("aria-label") if slate.count() == 1 else ""
            check(f"[{w}] Diretta senza risparmio in intervallo: {name} annuncia il TG delle 19:00",
                  slate.count() == 1 and "19:00" in (label or "") and "TG Giorno" in (label or "")
                  and pg.locator(onda).count() == 0 and not errs, [label, errs])
        ctx.close()
        ctx = make_ctx(browser, w, h, real); ctx.add_init_script("window.__c = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) __c += e.value })).observe({ type: 'layout-shift', buffered: true })")
        c = []
        for p in ("home", "top"): pg = ctx.new_page(); pg.goto(f"{base}/index.html#{p}"); pg.wait_for_timeout(2500); c.append(round(pg.evaluate("__c"), 3)); pg.close()
        check(f"[{w}] Home e Diretta: la pagina non salta mentre si carica (sotto 0,1)", max(c) < .1, c); ctx.close()


def check_temi(browser, base):
    """Temi speciali: solo registrati, scelta dal Profilo, ricordati, leggibili, spenti all'uscita e a scadenza (anche dal foglio)."""
    fake = open(os.path.join(ROOT, "tests/fake-firebase.js"), encoding="utf-8").read(); real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    def apri(w, h, uid, hs="profilo", pre="", imp=None, pag="index.html"):
        ctx = make_ctx(browser, w, h, real); errs = []
        ctx.route("**/firebasejs/**", lambda r: r.fulfill(status=200, body=fake, content_type="text/javascript", headers={"Access-Control-Allow-Origin": "*"}))
        ctx.route("**/js/jhtv-firebase-config.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body='window.JHTV_FIREBASE={apiKey:"x",authDomain:"x",projectId:"x"};'))
        if imp: ctx.route("**/gviz/tq?*sheet=Impostazioni*", lambda r: r.fulfill(status=200, content_type="text/csv", headers={"Access-Control-Allow-Origin": "*"}, body=imp))
        ctx.add_init_script("window.__DB={};window.__USER=%s;if(!sessionStorage.x){sessionStorage.x=1;localStorage.jh_pftab='imp';%s}" % (json.dumps({"uid": uid, "displayName": "Prova"} if uid else None), pre))
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.goto(f"{base}/{pag}#{hs}", wait_until="commit"); return ctx, pg, errs
    T = lambda pg: pg.evaluate("document.documentElement.dataset.tema || ''")
    if not (__import__("datetime").date.today() <= __import__("datetime").date(2027, 2, 8)): return
    lum = """(() => { const L = c => { const v = c.match(/[\\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] }, k = (a, b) => { a = L(a); b = L(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) };
      const p = document.createElement('p'); document.body.append(p); const C = v => { p.style.color = v; return getComputedStyle(p).color }; const a = C('var(--jh)'), f = C('var(--jh0)'); const r = [k(a, 'rgb(11,11,11)'), k(a, f), k('rgb(244,241,237)', f), k(C('var(--tmg)'), 'rgb(244,241,237)')]; p.remove(); return r })()"""
    for w, h in ((1280, 900), (390, 844)):
        ctx, pg, errs = apri(w, h, None, pre="localStorage.jh_tema='verde'"); pg.wait_for_selector(".tmlog", timeout=10000); pg.wait_for_timeout(800)
        check(f"[{w}] temi: senza accesso si vedono ma non si usano, e quello salvato si spegne", pg.locator(".tmc:disabled").count() == 7 and T(pg) == "" and not errs, errs); ctx.close()
        ctx, pg, errs = apri(w, h, "u1"); pg.wait_for_selector(".tmc:not(:disabled) >> nth=7", timeout=10000); C = []
        for t in ("rosso", "verde", "blu", "giallo", "titanio", "meteora", "cosmo"):
            pg.click(f".tmc[data-t={t}]"); pg.wait_for_function("t => document.documentElement.dataset.tema === t", arg=t); C.append([t, min(pg.evaluate(lum))])
        check(f"[{w}] temi: sette stili, testi sempre leggibili (contrasto almeno 4,5)", all(c >= 4.5 for _, c in C) and pg.evaluate("document.documentElement.scrollWidth") <= w, C)
        pg.reload(wait_until="commit"); pg.wait_for_selector(".tmc", timeout=10000)
        check(f"[{w}] temi: la scelta resta dopo il ricaricamento", T(pg) == "cosmo" and pg.get_attribute(".tmc[data-t=cosmo]", "aria-pressed") == "true")
        pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1200); ac = pg.evaluate("getComputedStyle(document.querySelector('.phgo')).backgroundColor"); sf = pg.evaluate("getComputedStyle(document.body).backgroundColor")
        pg.evaluate("location.hash = '#profilo'"); pg.wait_for_timeout(300); pg.click(".tmc[data-t='']"); pg.wait_for_function("!document.documentElement.dataset.tema"); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(500); ac2 = pg.evaluate("getComputedStyle(document.querySelector('.phgo')).backgroundColor"); sf2 = pg.evaluate("getComputedStyle(document.body).backgroundColor")
        check(f"[{w}] temi: i pulsanti cambiano colore e poi tornano arancio JH TV", ac == "rgb(183, 155, 255)" and ac2 == "rgb(255, 102, 0)" and pg.evaluate("document.documentElement.classList.contains('light')") and sf == "rgba(0, 0, 0, 0)" and sf2 == "rgb(5, 5, 5)" and not errs, [ac, ac2, sf, sf2, errs]); ctx.close()
    ctx, pg, errs = apri(1280, 900, "u1", pre="localStorage.jh_tema='meteora'", imp="Impostazione,Valore\nTemi eroi fino al (gg/mm/aaaa),1/12/2026\nPalinsesto automatico,SI\n"); pg.wait_for_function("!document.documentElement.dataset.tema", timeout=12000); pg.wait_for_selector(".tmc")
    check("temi: a scadenza (data dal foglio) torna la grafica JH TV e la collezione sparisce", pg.evaluate("localStorage.jh_tema || ''") == "" and pg.locator(".tmc").count() == 5 and not errs, [pg.locator(".tmc").count(), errs]); ctx.close()
    ctx, pg, errs = apri(390, 844, "u1", "", "localStorage.jh_tema='blu'", pag="live.html"); pg.wait_for_selector(".lvhub", timeout=9000)
    check("temi: valgono anche nella pagina delle dirette", T(pg) == "blu" and not errs, errs); ctx.close()


def check_capodanno(browser, base):
    """Capodanno: conto alla rovescia, mezzanotte a schermo intero, video mai coperti, telecomando, ripristino della grafica."""
    import datetime
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    if datetime.datetime.now(datetime.timezone.utc) >= datetime.datetime(2027, 1, 1, 23, tzinfo=datetime.timezone.utc): return
    def apri(w, h, q, hs="home", pag="index.html", calmo=False):
        ctx = make_ctx(browser, w, h, real); pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        if calmo: pg.emulate_media(reduced_motion="reduce")
        pg.goto(f"{base}/{pag}?capodanno={q}#{hs}", wait_until="commit"); return ctx, pg, errs
    for w, h in ((1280, 900), (390, 844)):
        ctx, pg, errs = apri(w, h, "-90000"); pg.wait_for_selector(".cpp"); pg.wait_for_timeout(1500)
        c = lambda: pg.locator(".cpd b").all_inner_texts(); a = c(); pg.wait_for_timeout(1300); b = c()
        check(f"[{w}] Capodanno: il conto scorre in tempo reale", a[:2] == ["1", "00"] and a != b and pg.evaluate("document.documentElement.scrollWidth") <= w and not errs, [a, b, errs])
        pg.evaluate("location.hash = '#profilo'"); pg.wait_for_timeout(500)
        check(f"[{w}] Capodanno: il tempo c'è anche nelle altre pagine", pg.locator(".cpc").is_visible() and pg.evaluate("document.documentElement.scrollWidth") <= w); ctx.close()
        ctx, pg, errs = apri(w, h, "-9"); pg.wait_for_selector(".cpf[open]", timeout=9000); n = pg.inner_text(".cpn")
        pg.wait_for_selector(".cpg:visible", timeout=14000); r = pg.evaluate("(() => { const r = document.querySelector('.cpf').getBoundingClientRect(), t = document.querySelector('.cpg h2').getBoundingClientRect(); return [r.width, r.height, t.left >= 0 && t.right <= innerWidth && t.top >= 0] })()")
        check(f"[{w}] Capodanno: ultimi secondi e «Buon 2027 da JHTV!» a tutto schermo", n.isdigit() and pg.inner_text(".cpg h2").replace("\n", " ") == "Buon 2027 da JHTV!" and r == [w, h, True], [n, r])
        pg.keyboard.press("ArrowRight"); pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        check(f"[{w}] Capodanno: «Indietro» chiude e la pagina resta dov'era", pg.locator(".cpf").count() == 0 and pg.evaluate("location.hash") == "#home" and pg.inner_text("#capoh") == "Buon 2027 da JHTV!" and not errs, errs); ctx.close()
        ctx, pg, errs = apri(w, h, "86393"); pg.wait_for_selector(".cpp"); pg.wait_for_function("!document.querySelector('.cpp')", timeout=9000)
        check(f"[{w}] Capodanno: alla fine torna la grafica originale", pg.evaluate("document.querySelectorAll('.cpl,.cpc,.cpp,.cpf,link[href*=capodanno]').length === 0 && !/capo/.test(document.documentElement.className)") and not errs, errs); ctx.close()
    # la mezzanotte vera: alle 00:00 comincia anche un TG, che non deve riaccendere il video sotto la festa
    ctx = make_ctx(browser, 1280, 900, real); ctx.route("**/gviz/tq?*sheet=Impostazioni*", lambda r: r.fulfill(status=200, body="Impostazione,Valore\nPalinsesto automatico,SÌ", content_type="text/csv")); ctx.route("**/robots.txt*", lambda r: r.abort())
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.clock.install(time=datetime.datetime.fromisoformat("2026-12-31T23:59:44+01:00")); pg.goto(f"{base}/index.html?play=1#top"); pg.wait_for_selector(".cpg:visible", timeout=30000); pg.wait_for_timeout(2500)
    v = lambda: pg.locator("#tv video, #tv iframe, #tv .tg-news-card, #tv .mw-broadcast").count(); a = v(); pg.locator(".cpg .pri").click(); pg.wait_for_timeout(1500)
    check("Capodanno: a mezzanotte in punto la Diretta resta ferma e poi riparte", a == 0 and v() >= 1 and not errs, [a, v(), pg.evaluate("document.querySelector('#tv').innerHTML.slice(0,200)"), errs]); ctx.close()
    ctx, pg, errs = apri(1280, 900, "-15", "top"); pg.wait_for_function("window.jhCapoTv"); pg.evaluate("window.__c = []; const o = jhCapoTv; window.jhCapoTv = { ferma: () => { __c.push('ferma'); return o.ferma() }, riprendi: () => { __c.push('riprendi'); o.riprendi() } }")
    pg.wait_for_selector(".cpg:visible", timeout=22000); pg.wait_for_timeout(1300); video = pg.locator("#tv video, #tv iframe, #tv .tg-news-card, #tv .mw-broadcast").count(); pg.locator(".cpg .pri").click()
    check("Capodanno: la Diretta si ferma per la festa e poi riprende", pg.evaluate("__c") == ["ferma", "riprendi"] and video == 0 and not errs, [pg.evaluate("__c"), video, errs]); ctx.close()
    ctx, pg, errs = apri(1280, 900, "-15", "ondemand"); pg.wait_for_function("document.querySelector('.cpc')"); pg.evaluate("document.body.insertAdjacentHTML('beforeend', '<iframe id=prv src=\"about:blank?youtube\" style=\"position:fixed;left:200px;top:160px;width:800px;height:450px\"></iframe>')")
    pg.wait_for_selector(".cps:visible", timeout=22000); so = pg.evaluate("(() => { const a = document.querySelector('.cps').getBoundingClientRect(), v = document.querySelector('#prv').getBoundingClientRect(); return a.bottom <= v.top || a.top >= v.bottom })()")
    check("Capodanno: con un film aperto il messaggio sta accanto, mai sopra il video", so and pg.locator(".cpf").count() == 0)
    pg.click(".cps button >> nth=0"); pg.wait_for_selector(".cpg:visible"); check("Capodanno: «Festeggia» apre la festa quando lo scegli tu", pg.locator(".cps").count() == 0 and not errs, errs); ctx.close()
    ctx, pg, errs = apri(1280, 900, "10", calmo=True); pg.wait_for_selector(".cpg:visible", timeout=9000); x = pg.evaluate("(() => { const c = document.querySelector('.cpf canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return d.some(v => v) })()")
    check("Capodanno: con «meno movimento» niente fuochi, solo il messaggio", not x and not errs, errs); ctx.close()
    # la scaletta della notte viene dal palinsesto: lo Speciale è un appuntamento solo, poi mezzanotte e il primo film
    for w, h, q in ((1280, 900, "2026-12-31T18:00:00+01:00"), (390, 844, "2026-12-31T22:30:00+01:00"), (1280, 900, "2027-01-01T01:00:00+01:00")):
        ctx = make_ctx(browser, w, h, real); ctx.route("**/gviz/tq?*sheet=Impostazioni*", lambda r: r.fulfill(status=200, body="Impostazione,Valore\nPalinsesto automatico,SÌ", content_type="text/csv")); ctx.route("**/robots.txt*", lambda r: r.abort())
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.clock.install(time=datetime.datetime.fromisoformat(q)); pg.goto(f"{base}/index.html#home"); pg.wait_for_function("document.querySelectorAll('.cpo li').length > 2", timeout=20000)
        T = pg.locator(".cpo li b").all_inner_texts(); O = pg.locator(".cpo li time").all_inner_texts(); diretta = pg.locator(".cpb [data-pa=live]").is_visible(); prima = q.startswith("2026")
        check(f"[{w}] Capodanno: scaletta della notte ({q[11:16]})", (T.count("Speciale 2026") == 1 and "Buon 2027!" in T and T[-1] != "Buon 2027!" if prima else "Speciale 2026" not in T and O[0].startswith("In onda")) and diretta == (q[11:13] != "18") and pg.evaluate("document.documentElement.scrollWidth") <= w and not errs, [T, O, diretta, errs])
        if "18:00" in q:
            with pg.expect_download() as dl: pg.locator(".cpb [data-cal]").click()
            ics = open(dl.value.path(), encoding="utf-8").read(); check("Capodanno: «Salva la data» mette Speciale e mezzanotte nel calendario", ics.count("BEGIN:VEVENT") == 2 and "20261231T230000Z" in ics, ics[:300])
        elif w == 390:
            pg.locator(".cpb [data-pa=live]").click(); pg.wait_for_timeout(800); check("Capodanno: «Guarda in diretta» porta a JH TV", pg.evaluate("document.body.dataset.page") == "top", pg.evaluate("location.hash"))
        ctx.close()
    for pag in ("news.html", "live.html", "canale.html"):
        w = 390 if pag == "news.html" else 1280; ctx, pg, errs = apri(w, 844, "-90000", "", pag); pg.wait_for_selector(".cpc", timeout=9000)
        check(f"Capodanno: conto alla rovescia in {pag}", pg.locator(".cpc").is_visible() and pg.evaluate("document.documentElement.scrollWidth") <= w); ctx.close()


def check_avvisi(browser, base):
    """Avvisi: campanella col numero, novità di chi segui, promemoria con «Annulla», programmi persi, notifiche (anche Android)."""
    import datetime
    head = CSV.splitlines()[0]; oggi = datetime.date.today(); g = lambda k: (oggi - datetime.timedelta(days=k)).strftime("%-d/%-m/%Y")
    rows = [("Apex Frame – Novità", "AvvNuovo001", g(1), "Originals", "APEX FRAME"), ("Film perso", "AvvPerso002", g(60), "Film", "JH STUDIOS"), ("Film di prova", "AvvProva003", g(60), "Film", "JH STUDIOS"), ("Apex Frame – Vecchio", "AvvVecch004", g(60), "Originals", "APEX FRAME")]
    csv_text = head + "\n" + "\n".join(f"{t},da Canale,https://www.youtube.com/watch?v={v},1:30:00,{k},Normale,SI,,Drammatico,Proprio,,{s},{d},,," for t, v, d, k, s in rows) + "\n"
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h, csv_text)
        ctx.add_init_script("""if (!localStorage.jh_follow) { localStorage.jh_follow = JSON.stringify({ 'studio:apexframe': 'APEX FRAME' });
          localStorage.jh_rems = JSON.stringify([{ vid: 'AvvPerso002', at: Date.now() - 5 * 36e5, t: 'Film perso', ch: 'azione' }, { vid: 'AvvProva003', at: Date.now() + 36e5, t: 'Film di prova', ch: 'jhtv' }]) }
          window.__N = []; window.Notification = class { constructor() { throw new TypeError('Illegal constructor') } }; Notification.permission = 'default'; Notification.requestPermission = async () => Notification.permission = 'granted';
          navigator.serviceWorker.getRegistration = async () => ({ showNotification: async (t, o) => __N.push([t, o.body]) })""")
        pg, errs = open_page(ctx, base, "home"); pg.wait_for_timeout(3200); b = pg.locator("[data-avv]:visible")
        check(f"[{w}] avvisi: campanella con il numero di novità", b.count() == 1 and b.locator("em").inner_text() == "1" and "1 nuovo" in b.get_attribute("aria-label"), b.count())
        check(f"[{w}] avvisi: nessun avviso in ritardo per un programma di ore fa", pg.locator(".hxalert").count() == 0)
        b.click(); pg.wait_for_selector(".avst"); t = pg.locator("#pfp").inner_text()
        check(f"[{w}] avvisi: novità, promemoria e programma perso al loro posto", pg.locator(".avnu").count() == 1 and "Nuovo video di APEX FRAME" in t and "Vecchio" not in t and pg.locator(".profrem li").count() == 1 and "Disponibile On Demand" in t and pg.evaluate("document.documentElement.scrollWidth") <= w, t[:300])
        pg.click("[data-pf=unrem]"); n0 = pg.locator(".profrem li").count(); pg.click(".pfundo [data-pf=undo]")
        check(f"[{w}] avvisi: promemoria tolto e rimesso con «Annulla»", n0 == 0 and pg.locator(".profrem li").count() == 1)
        pg.click("[data-pf=notif]"); pg.wait_for_selector("[data-pf=notiftest]"); pg.click("[data-pf=notiftest]"); pg.wait_for_timeout(200)
        check(f"[{w}] avvisi: attivazione e notifica di prova anche dove «new Notification» è vietato", len(pg.evaluate("__N")) == 1)
        pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(500)
        check(f"[{w}] avvisi: visti, il numero sparisce", pg.locator("[data-avv]:visible em").text_content() == "" and not errs, errs)
        pg.evaluate("Object.defineProperty(document, 'hidden', { value: true }); __N.length = 0; localStorage.jh_rems = JSON.stringify([{ vid: 'AvvProva003', at: Date.now() + 2e5, t: 'Film di prova', ch: 'jhtv' }]); remCheck()"); pg.wait_for_timeout(300)
        check(f"[{w}] avvisi: il promemoria arriva con JH TV in un'altra scheda", len(pg.evaluate("__N")) == 1 and "Film di prova" in pg.evaluate("__N[0][1]")); ctx.close()


def check_home(browser, base):
    """Home: canali con anteprima e promemoria, serata, «+» sui titoli, La mia lista che non sposta la pagina."""
    real = open(os.path.join(ROOT, "tests/fixtures/libreria-reale.csv"), encoding="utf-8").read()
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h, real); ctx.route("**/gviz/tq?*sheet=Impostazioni*", lambda r: r.fulfill(status=200, body="Impostazione,Valore\nPalinsesto automatico,SÌ", content_type="text/csv", headers={"Access-Control-Allow-Origin": "*"})); pg, errs = open_page(ctx, base, "home"); pg.wait_for_selector(".phn", timeout=10000); pg.wait_for_selector("#ph-stasera"); pg.wait_for_timeout(600)
        check(f"[{w}] Home: sette canali con titolo e orario di fine", pg.locator(".phn").count() == 7 and all("alle" in t or (i == 2 and t == "Sempre in onda") for i, t in enumerate(pg.locator(".phnt small").all_inner_texts())) and pg.evaluate("document.documentElement.scrollWidth") <= w, pg.locator(".phnt small").all_inner_texts())
        b = pg.locator(".phnx").nth(1); b.focus(); b.click(); pg.wait_for_timeout(300); b = pg.locator(".phnx").nth(1)
        check(f"[{w}] Home: promemoria dai canali, il cursore resta sul pulsante", b.get_attribute("aria-pressed") == "true" and b.evaluate("e => e === document.activeElement") and pg.evaluate("JSON.parse(localStorage.jh_rems).length") == 1)
        sera = pg.locator("#ph-stasera")
        check(f"[{w}] Home: la serata ha un titolo in grande con le sue azioni", sera.count() == 1 and len(sera.locator("h4").inner_text()) > 2 and sera.locator(".phsx button").count() == 2)
        x = pg.evaluate("[...document.querySelectorAll('.phkw')].filter(e => e.offsetWidth).map(e => [e.offsetWidth, e.querySelector('.phth').offsetWidth]).filter(([a, b]) => Math.abs(a - b) > 1).length")
        check(f"[{w}] Home: copertine tutte larghe uguali anche con titoli corti", x == 0, x)
        p = pg.locator("#ph-nuovi .phpl").first; v = p.get_attribute("data-v"); p.scroll_into_view_if_needed(); y = p.bounding_box()["y"]; p.click(); pg.evaluate("phRows()"); pg.wait_for_timeout(300)
        check(f"[{w}] Home: «+» salva il titolo senza spostare la pagina", pg.evaluate("JSON.parse(localStorage.jh_mylist)[0]") == v and pg.locator(f"#phRows .phpl[data-v='{v}']").first.get_attribute("aria-pressed") == "true" and abs(pg.locator("#ph-nuovi .phpl").first.bounding_box()["y"] - y) < 3)
        pg.evaluate("location.hash = '#ondemand'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(700)
        check(f"[{w}] Home: al ritorno c'è «La mia lista»", pg.locator(f"#ph-mia .phpl[data-v='{v}']").count() == 1 and not errs, errs)
        r0 = pg.locator("#ph-nuovi .phk").first.get_attribute("data-v"); pg.click("#ph-nuovi [data-pa=phrac][data-k=film]"); pg.wait_for_timeout(200)
        check(f"[{w}] Home: le raccolte cambiano nella stessa riga", pg.locator("#ph-nuovi .phk").first.get_attribute("data-v") != r0 and pg.locator("#ph-nuovi [aria-pressed=true][data-k=film]").count() == 1)
        check(f"[{w}] Home: «Un titolo alla volta» e «Componi la tua serata» si aprono da qui", (pg.click("[data-pa=uttv]"), pg.wait_for_selector("#utD[open]"), pg.click("[data-ut=x]"), pg.click("#ph-stasera [data-pa=serata]"), pg.wait_for_selector("#seD[open]"), pg.click("#seD [data-se=x]"))[-1] is None)
        n = [int(t.split()[0]) for t in pg.locator("#ph-generi small").all_inner_texts()]
        check(f"[{w}] Home: generi dal più ricco, nessuno con uno o due titoli", n == sorted(n, reverse=True) and min(n) > 2, n[:5]); ctx.close()


def check_home_notizie(browser, base):
    """Home: ultime di JH NEWS con link al portale, novità dall'ultima visita."""
    import datetime as dt
    ora = dt.datetime.now(); g = lambda h: (ora - dt.timedelta(hours=h)).strftime("%d/%m/%Y %H:%M")
    righe = [("SÌ", "Prima: l'ultima arrivata", "Verificata", 1), ("SÌ", "Seconda notizia", "Verificata", 3), ("SÌ", "Terza notizia", "Verificata", 30), ("SÌ", "Non controllata", "", 1), ("NO", "Spenta", "Verificata", 1)]
    testo = "Attiva,Data,Rubrica,Titolo,Sommario,Testo,Firma,Scade,Fonte,Link,Verifica,Da,Quando,Ticker,Archivio,Immagine\n" + "".join(f'{a},27 dicembre 2026,Palermo · Sport,"{t}",S,Testo.,R,,F,,{v},JH,{g(h)},SÌ,,\n' for a, t, v, h in righe)
    ctx = make_ctx(browser, 390, 844)
    ctx.route("**/gviz/tq?*sheet=Notizie*", lambda r: r.fulfill(status=200, content_type="text/csv", headers={"Access-Control-Allow-Origin": "*"}, body=testo))
    ctx.add_init_script("if(!localStorage.jh_vis)localStorage.jh_vis=JSON.stringify({l:Date.now()-6*36e5,p:0})")
    pg, errs = open_page(ctx, base, "home"); pg.wait_for_selector("#ph-news", timeout=10000)
    t = pg.locator("#ph-news a b").all_inner_texts()
    check("Home: notizie verificate e attive, dalla più recente", t == ["Prima: l'ultima arrivata", "Seconda notizia", "Terza notizia"], t)
    check("Home: la notizia si apre sul portale JH NEWS", pg.locator("#ph-news a.phk").first.get_attribute("href") == "./news.html#articolo/prima-l-ultima-arrivata")
    check("Home: chi torna vede quante notizie sono arrivate", "2 notizie nuove" in pg.locator(".phnovi").inner_text(), pg.locator(".phnovi").inner_text())
    pg.reload(wait_until="commit"); pg.wait_for_selector(".phnovi", timeout=10000); pg.wait_for_function("document.querySelector('.phnovi').textContent.includes('notizie nuove')", timeout=8000)
    check("Home: ricaricando le novità restano", pg.evaluate("document.documentElement.scrollWidth") <= 390 and not errs, errs[:2]); ctx.close()


def social_db():
    """Dati finti di JH Social: nomi e testi di prova."""
    t = lambda sec: {"$t": int(sec * 1000)}
    pr = lambda n, h, **x: {"name": n, "handle": h, "bio": "", "photo": "", "cover": "", "tipo": "", "sost": "", "spon": False, "patto": t(-9e6), "nf": 0, "created": t(-9e6), "updated": t(-9e6), "last": t(-9e6), **x}
    db = {"profili/io": pr("Persona di Prova", "persona.prova", nf=3), "profili/c1": pr("Creator Uno", "creator.uno", tipo="creator", nf=1240, bio="Corti e dietro le quinte da Palermo. #cinema https://jhtv.eu", cover="dQw4w9WgXcQ", sost="https://ko-fi.com/prova", spon=True),
          "profili/c2": pr("Bottega Video", "bottega.video", nf=310), "profili/jh": pr("JH TV", "jhtv.social", tipo="jhtv", nf=5400), "handles/creator.uno": {"owner": "c1"}, "handles/bottega.video": {"owner": "c2"}, "handles/persona.prova": {"owner": "io"}, "roles/c1": {"role": "creator"},
          "profili/io/segue/c1": {"name": "Creator Uno", "at": t(-9000)}, "profili/c1/seguaci/io": {"at": t(-9000)}}
    N = {"c1": ("Creator Uno", "creator"), "c2": ("Bottega Video", ""), "jh": ("JH TV", "jhtv"), "io": ("Persona di Prova", "")}
    def post(i, u, testo, ore, **x):
        tags = re.findall(r"#(\w+)", testo); p = {"uid": u, "name": N[u][0], "photo": "", "tipo": N[u][1], "kind": "post", "text": testo, "media": [], "tags": tags, "ref": None, "spons": "", "comm": True, "at": t(-ore * 3600), "created": t(-ore * 3600), "updated": t(-ore * 3600), "nl": 0, "nc": 0, "rep": 0, "lc": "", **x}
        db["post/" + i] = p
        for k in ["u:" + u] + ["t:" + y for y in tags] + (["short"] if p["kind"] == "short" else []): db[f"sidx/{k}/p/{i}"] = {"at": p["at"], "uid": u}
    post("p1", "c1", "Domani giriamo la scena sul tetto. Se piove, la giriamo lo stesso. #cinema", 1, nl=48, nc=2)
    post("p2", "jh", "Stasera in prima serata. Chi la guarda con noi? #jhtv", 3, ref={"k": "film", "id": "NpGA12UJF-I", "t": "Bud Spencer e Terence Hill – Pari e dispari"}, nl=130)
    post("p3", "c2", "Il montaggio finito: tre versioni, ditemi quale tenete. #montaggio #cinema", 6, media=["yt:M7lc1UVf-VE", "ig:p/Cabc123xyz", "tt:7123456789012345678"], spons="Azienda di prova", nl=12)
    post("s1", "c1", "Come si fa un ciak in dieci secondi #cinema", 20, kind="short", media=["yt:aqz-KE-bpKQ"], nl=77)
    post("s2", "c2", "Luci da tre euro #tutorial", 30, kind="short", media=["tt:7123456789012345678"], nl=5)
    post("p9", "io", "Il mio primo post, con un po' di testo in più per vedere come sta sulla pagina quando le righe diventano due o tre. #prova", 50, nl=1)
    post("f1", "io", "Questo esce domani", -26)
    for i, (u, x) in enumerate([("c2", "Portate le tute da pioggia."), ("io", "Verrà benissimo.")]): db[f"post/p1/commenti/k{i}"] = {"uid": u, "name": N[u][0], "photo": "", "text": x, "at": t(-1800 + i * 60)}
    st = lambda u, x, bg, m="": {"uid": u, "name": N[u][0], "photo": "", "text": x, "bg": bg, "m": m, "ref": None, "at": t(-3600), "exp": t(80000)}
    db.update({"storie/st1": st("c1", "Si comincia alle sei del mattino", 0), "storie/st2": st("c1", "Pausa caffè sul set", 6), "storie/st3": st("c2", "Nuovo video", 2, "yt:M7lc1UVf-VE")})
    db["lives/c2"] = {"name": "Bottega Video", "title": "Montaggio in diretta", "vid": "M7lc1UVf-VE", "logoUrl": "", "started": t(-600), "beat": t(5)}
    db["chat/c1_io"] = {"u": ["c1", "io"], "n": {"c1": "Creator Uno", "io": "Persona di Prova"}, "f": {}, "da": "io", "ok": True, "last": "Ti aspetto sul set!", "at": t(-300), "by": "c1", "l": {}, "bl": ""}
    db["chat/c2_io"] = {"u": ["c2", "io"], "n": {"c2": "Bottega Video", "io": "Persona di Prova"}, "f": {}, "da": "c2", "ok": False, "last": "Ciao, posso farti una domanda?", "at": t(-900), "by": "c2", "l": {}, "bl": ""}
    for i, (u, x) in enumerate([("io", "Posso venire a vedere le riprese?"), ("c1", "Certo."), ("c1", "Ti aspetto sul set!")]): db[f"chat/c1_io/msg/m{i}"] = {"uid": u, "text": x, "at": t(-600 + i * 100)}
    db["chat/c2_io/msg/m0"] = {"uid": "c2", "text": "Ciao, posso farti una domanda?", "at": t(-900)}
    av = lambda k, u, p="", x="", s=-400: {"k": k, "da": u, "name": N[u][0], "photo": "", "p": p, "t": x, "at": t(s)}
    db.update({"profili/io/avvisi/a1": av("like", "c1", "p9", "Il mio primo post"), "profili/io/avvisi/a2": av("commento", "c2", "p9", "Bello!", -900), "profili/io/avvisi/a3": av("segue", "c1", s=-9000)})
    db["proposte/q1"] = {"a": "io", "da": "c2", "nome": "Persona Due", "azienda": "Bar di prova", "mail": "bar@example.com", "budget": "200 euro", "msg": "Vorremmo un video insieme per l'apertura.", "stato": "nuova", "at": t(-4000)}
    return db


def check_social(browser, base):
    """JH Social con un Firebase finto: feed, like, commenti, seguire, storie, Shorts, compositore, messaggi, avvisi, ricerca, Studio, inglese, blocchi e cancellazione."""
    fake = open(os.path.join(ROOT, "tests/fake-firebase.js"), encoding="utf-8").read(); fuori = []
    def apri(w, h, pag, uid="io", lang="it", db=None, url="/social.html"):
        ctx = make_ctx(browser, w, h); errs = []
        ctx.route("**/firebasejs/**", lambda r: r.fulfill(status=200, body=fake, content_type="text/javascript", headers={"Access-Control-Allow-Origin": "*"}))
        ctx.route("**/js/jhtv-firebase-config.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body='window.JHTV_FIREBASE={apiKey:"x",authDomain:"x",projectId:"x"};'))
        ctx.on("request", lambda r: fuori.append(r.url) if re.search(r"instagram\.|tiktok\.|facebook\.", r.url) else None)
        ctx.add_init_script("window.__DB=%s;window.__USER=%s;if(!localStorage.jh_lang)localStorage.setItem('jh_lang','\"%s\"')" % (json.dumps(db or social_db()), json.dumps({"uid": uid, "displayName": "Persona Nuova", "email": "p@example.com"} if uid else None), lang))
        pg = ctx.new_page(); pg.set_default_timeout(8000); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept()); pg.goto(base + url + pag); return ctx, pg, errs
    has = lambda pg, k: pg.evaluate("k => window.__STORE.has(k)", k); get = lambda pg, k, f: pg.evaluate("([k, f]) => window.__STORE.get(k)?.[f]", [k, f]); largo = lambda pg, w: pg.evaluate("document.documentElement.scrollWidth") > w
    def vai(pg, r): pg.evaluate("r => { location.hash = r }", r); pg.wait_for_timeout(500)
    for w, h in ((1360, 900), (390, 844)):
        ctx, pg, errs = apri(w, h, ""); pg.wait_for_selector(".post"); pg.wait_for_timeout(500)
        L = pg.locator(".post").evaluate_all("a => a.map(x => x.dataset.p)")
        check(f"[{w}] social: il feed mostra i post usciti, non quelli programmati", "p1" in L and "f1" not in L and not largo(pg, w), L)
        check(f"[{w}] social: storie e dirette dei creator", pg.locator(".ts.nuova").count() == 2 and pg.locator(".ts.live").count() == 1)
        c = pg.locator('[data-p="p1"] .cu'); c.click(); pg.wait_for_function("window.__STORE.has('post/p1/like/io')")
        check(f"[{w}] social: il like conta e avvisa l'autore", get(pg, "post/p1", "nl") == 49 and has(pg, "profili/c1/avvisi/l_p1_io") and c.get_attribute("aria-pressed") == "true")
        c.click(); pg.wait_for_function("!window.__STORE.has('post/p1/like/io')"); check(f"[{w}] social: togliendo il like torna tutto come prima", get(pg, "post/p1", "nl") == 48 and not has(pg, "profili/c1/avvisi/l_p1_io"))
        pg.locator('[data-p="p1"] .sa').click(); pg.wait_for_function("window.__STORE.has('profili/io/salvati/p1')")
        vai(pg, "p/p3"); pg.wait_for_selector(".car")
        check(f"[{w}] social: carosello e collaborazione pagata dichiarata", "Azienda di prova" in pg.inner_text(".spons") and pg.inner_text(".carn") == "1 di 3")
        check(f"[{w}] social: Instagram e TikTok non ricevono niente prima del tocco", not fuori, fuori[:2])
        vai(pg, "p/p1"); pg.fill(".cf textarea", "Ci sono anch'io"); pg.click(".cf button"); pg.wait_for_selector(".comm li:has-text('Ci sono anch')")
        check(f"[{w}] social: commento pubblicato e contato", get(pg, "post/p1", "nc") == 3)
        pg.locator(".comm li:has-text('Ci sono anch') >> text=Elimina").click(); pg.wait_for_function("window.__STORE.get('post/p1').nc === 2"); check(f"[{w}] social: commento eliminato", not errs, errs[:2]); ctx.close()
        ctx, pg, errs = apri(w, h, "?film=NpGA12UJF-I&t=Un%20film"); pg.wait_for_selector(".comp"); pg.fill(".comp textarea", "Da rivedere #Commedia #città"); pg.fill(".agr input", "https://www.tiktok.com/@prova/video/7123456789012345678?x=1"); pg.click(".agr .bt"); pg.click(".comp [type=submit]"); pg.wait_for_selector(".comp", state="detached")
        n = pg.evaluate("[...window.__STORE].filter(([k, v]) => k.split('/').length === 2 && k.startsWith('post/') && v.text.startsWith('Da rivedere')).map(([k, v]) => [k.slice(5), v])")
        check(f"[{w}] social: post con link ripulito, hashtag senza accenti e titolo collegato", len(n) == 1 and n[0][1]["media"] == ["tt:7123456789012345678"] and n[0][1]["tags"] == ["commedia", "citta"] and n[0][1]["ref"]["id"] == "NpGA12UJF-I" and has(pg, "sidx/t:citta/p/" + n[0][0]) and has(pg, "sidx/u:io/p/" + n[0][0]), n)
        pg.locator(".nuovo:visible").first.click(); pg.wait_for_selector(".comp"); pg.locator(".comp [data-k=storia]").click(); pg.fill(".comp textarea", "Prova storia"); pg.click(".comp [type=submit]"); pg.wait_for_selector(".comp", state="detached")
        check(f"[{w}] social: storia di 24 ore", pg.evaluate("(() => { const s = [...window.__STORE].find(([k, v]) => k.startsWith('storie/') && v.text === 'Prova storia')[1]; const d = s.exp.ms - Date.now(); return d > 80e6 && d <= 864e5 })()") and not errs, errs[:2]); ctx.close()
        ctx, pg, errs = apri(w, h, "#shorts"); pg.wait_for_selector(".sh"); pg.wait_for_timeout(900)
        q = pg.evaluate("(() => { const m = document.querySelector('.shv').getBoundingClientRect(), i = document.querySelector('.shi').getBoundingClientRect(); return m.right <= i.left + 1 || m.bottom <= i.top + 1 })()"); f1 = pg.locator(".sh iframe").count()
        check(f"[{w}] Shorts: un solo video acceso, e niente copre il video", f1 == 1 and q and not largo(pg, w), (f1, q)); ctx.close()
        ctx, pg, errs = apri(w, h, "#messaggi/c2"); pg.wait_for_selector(".msf .btns"); pg.get_by_role("button", name="Accetta").click(); pg.wait_for_selector(".msf textarea"); pg.fill(".msf textarea", "Dimmi pure"); pg.click(".msf [type=submit]"); pg.wait_for_selector(".ms .io:has-text('Dimmi pure')")
        check(f"[{w}] messaggi: richiesta accettata, risposta inviata", get(pg, "chat/c2_io", "ok") and get(pg, "chat/c2_io", "last") == "Dimmi pure" and not largo(pg, w)); ctx.close()
        ctx, pg, errs = apri(w, h, "#avvisi"); pg.wait_for_selector(".avv li"); pg.wait_for_timeout(500); x = pg.inner_text(".avv"); check(f"[{w}] avvisi: attività e nuovi post, anche aprendo il link diretto", "piace" in x and "Bello!" in x and "pubblicato" in x, x[:200])
        vai(pg, "u/c1"); pg.wait_for_selector(".pnm h1"); check(f"[{w}] profilo: sostegno, proposta e follower", pg.locator(".prof a[href='https://ko-fi.com/prova']").count() == 1 and pg.get_by_role("button", name="Proponi una collaborazione").count() == 1 and "1.240" in pg.inner_text(".nums") and not largo(pg, w))
        pg.locator(".prof button[aria-pressed]").first.click(); pg.wait_for_function("!window.__STORE.has('profili/c1/seguaci/io')"); check(f"[{w}] profilo: smettere di seguire", get(pg, "profili/c1", "nf") == 1239)
        vai(pg, "esplora"); pg.wait_for_selector(".tgs li"); pg.fill(".cer input", "bott"); pg.wait_for_selector(".pers li:has-text('Bottega')"); check(f"[{w}] esplora: tendenze e ricerca di persone", pg.locator("main .tgs a[href='#tag/cinema'], .lato .tgs a[href='#tag/cinema']").count() >= 1 and not errs, errs[:2])
        vai(pg, "studio/guadagni"); pg.wait_for_selector(".prop"); x = pg.inner_text(".stu"); vai(pg, "studio/programmati"); pg.wait_for_selector(".srs li"); check(f"[{w}] Studio: proposta dello sponsor e post programmato", "Bar di prova" in x and "Questo esce domani" in pg.inner_text(".srs") and not largo(pg, w)); ctx.close()
    ctx, pg, errs = apri(390, 844, "", "nuova"); pg.wait_for_selector(".invito .bt.main"); pg.click(".invito .bt.main"); pg.wait_for_selector(".fin form"); pg.check(".fin input[type=checkbox]"); pg.click(".fin [type=submit]"); pg.wait_for_function("window.__STORE.has('profili/nuova')")
    check("social: primo accesso con l'account JH TV, età e regole confermate", get(pg, "profili/nuova", "handle") == "persona.nuova" and has(pg, "handles/persona.nuova") and not errs, errs[:2]); ctx.close()
    # primi passi, interessi, spunto del giorno: con il social ancora vuoto c'è sempre da dove cominciare
    vuoto = {"profili/io": social_db()["profili/io"]}
    ctx, pg, errs = apri(390, 844, "", db=vuoto); pg.wait_for_selector(".passi li"); pg.wait_for_selector(".spu"); pg.wait_for_timeout(400)
    x = pg.locator(".passi li.ok").count(); check("social vuoto: spunto, film da commentare e primi passi, senza barra delle storie", x == 0 and pg.locator(".jhtv li").count() >= 1 and not pg.locator(".stos").is_visible() and not largo(pg, 390), x)
    pg.get_by_role("button", name="Scegli i tuoi interessi").click(); pg.locator(".fin .chips button", has_text="#cinema").click(); pg.get_by_role("button", name="Fatto").click(); pg.wait_for_selector(".passi li.ok")
    check("social: gli interessi scelti ordinano «Per te»", pg.evaluate("JSON.parse(localStorage.jh_soc_gusti).cinema") == 3)
    pg.get_by_role("button", name="Presentati con un post").click(); pg.wait_for_selector(".comp"); check("social: la presentazione è già iniziata", "#mipresento" in pg.input_value(".comp textarea")); pg.click(".comp [type=submit]"); pg.wait_for_selector(".post"); check("social: primo post pubblicato, passo fatto", pg.locator(".passi li.ok").count() == 2 and pg.locator(".vuotop").count() == 0)
    pg.get_by_role("button", name="Nascondi i primi passi").click(); pg.reload(); pg.wait_for_selector(".scr"); pg.wait_for_timeout(600); check("social: i primi passi nascosti non tornano", pg.locator(".passi li").count() == 0 and not errs, errs[:2])
    pg.locator(".spu .bt").first.click(); pg.wait_for_selector(".comp"); x = pg.input_value(".comp textarea"); check("social: lo spunto apre il post con domanda e hashtag", "?" in x and "#" in x, x); ctx.close()
    ctx, pg, errs = apri(1360, 900, "#p/p3"); pg.wait_for_selector(".ph"); pg.click(".ph > .bi"); pg.get_by_role("menuitem", name="Segnala").click(); pg.click(".fin [type=submit]"); pg.wait_for_function("window.__STORE.has('segnalazioni/io_post_p3')"); check("social: segnalazione registrata e contata", get(pg, "post/p3", "rep") == 1); ctx.close()
    ctx, pg, errs = apri(1360, 900, "#u/c2"); pg.wait_for_selector(".pnm h1"); pg.click(".prof .btns .bi[aria-label='Altre azioni']"); pg.get_by_role("menuitem", name="Blocca").click(); pg.wait_for_function("window.__STORE.has('profili/io/bloccati/c2')"); vai(pg, ""); pg.wait_for_selector(".post"); pg.wait_for_timeout(400); check("social: chi blocchi sparisce dal feed", pg.locator('main [data-u="c2"]').count() == 0 and pg.locator('[data-p="p3"]').count() == 0)
    vai(pg, "u/io"); pg.get_by_role("button", name="Modifica il profilo").click(); pg.locator(".fin summary:has-text('Privacy')").click(); pg.get_by_role("button", name="Elimina il profilo social").click(); pg.wait_for_function("!window.__STORE.has('profili/io')", timeout=15000)
    r = pg.evaluate("[...window.__STORE].filter(([k, v]) => /^(profili\\/io(\\/|$)|post\\/(p9|f1)$|sidx\\/u:io|chat\\/[^/]*io$)/.test(k)).map(x => x[0])"); check("social: eliminando il profilo spariscono i suoi dati", not r and get(pg, "profili/c1", "nf") == 1239 and not errs, r or errs[:2]); ctx.close()
    ctx, pg, errs = apri(390, 844, "?testo=Il%20Gattopardo%20%23domandajhtv"); pg.wait_for_selector(".comp"); check("social: dalla Community il post è già scritto", pg.input_value(".comp textarea") == "Il Gattopardo #domandajhtv"); ctx.close()
    ctx, pg, errs = apri(390, 844, "#community", url="/index.html"); pg.wait_for_selector("#cwall .post.soc", timeout=10000); check("Community: legge i post usciti da JH Social", "Questo esce domani" not in pg.inner_text("#cwall") and not errs, errs[:2]); ctx.close()
    ctx, pg, errs = apri(390, 844, "#regole", None, "en"); pg.wait_for_selector(".reg"); check("social in inglese, anche senza accesso", "Respect people" in pg.inner_text(".reg") and pg.evaluate("document.documentElement.lang") == "en" and "Explore" in pg.inner_text(".nav") and not errs, errs[:2]); ctx.close()
    ctx, pg, errs = apri(1360, 900, "#social", "c1", url="/jhstudio.html"); pg.wait_for_selector(".stu .srs li"); check("JH STUDIO: scheda Social con numeri e post più riusciti leggibili", pg.locator(".stu .srs li").first.bounding_box()["height"] > 40 and "1.240" in pg.inner_text(".kps") and not errs, errs[:2]); ctx.close()
    ctx, pg, errs = apri(390, 844, "", None, url="/canale.html?h=bottega.video"); pg.wait_for_url("**/social.html#u/c2"); check("social: jhtv.eu/@nome porta al profilo social di chi non ha un canale", True); ctx.close()
    ctx, pg, errs = apri(390, 844, "", None, url="/index.html"); pg.wait_for_selector("#phSoc li", state="attached"); check("Home: ultimi post di JH Social", pg.locator("#phSoc li").count() == 3 and "Questo esce domani" not in pg.inner_text("#phSoc")); ctx.close()
    db = social_db(); db["roles/capo"] = {"role": "admin"}
    for i in range(5): db[f"segnalazioni/x{i}_post_p3"] = {"da": f"x{i}", "k": "post", "id": "p3", "p": "post/p3", "uid": "c2", "motivo": "spam", "nota": "", "testo": "Il montaggio finito", "stato": "nuova", "at": {"$t": -5000}}
    db["post/p3"].update({"at": None, "was": {"$t": -9000000}, "rep": 5})
    ctx, pg, errs = apri(1360, 900, "#social", "capo", "it", db, "/admin.html"); pg.wait_for_selector(".row.mod"); x = pg.inner_text(".row.mod"); pg.get_by_role("button", name="Togli", exact=True).click(); pg.wait_for_selector("dialog.chiedi"); pg.locator("dialog.chiedi .motivi button").nth(2).click(); pg.locator("dialog.chiedi .bt.main").click(); pg.wait_for_selector(".row.mod", state="detached")
    check("Admin: segnalazioni raggruppate, contenuto tolto, motivo inviato", "5 segnalazioni" in x and pg.evaluate("[...window.__STORE].some(([k, v]) => k.startsWith('profili/c2/avvisi/mod_'))") and get(pg, "segnalazioni/x0_post_p3", "stato") == "chiusa" and not errs, x + str(errs[:2])); ctx.close()


def check_rosanero(browser, base):
    """Diretta Rosanero con risposte finte: prima (pronostico, classifica), gol dal vivo, dopo (risultato), servizio giù, richiamo in Home."""
    import rosanero_dati as D
    for w, h in ((1360, 900), (390, 844)):
        st = {"fase": "prima"}; ctx = make_ctx(browser, w, h); D.instrada(ctx, st); errs = []
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.goto(base + "/rosanero.html"); pg.wait_for_selector(".rn-tab .pa"); pg.wait_for_selector("#h2hL li")
        largo = lambda: pg.evaluate("document.documentElement.scrollWidth") > w
        check(f"[{w}] Rosanero prima: conto alla rovescia, classifica e precedenti, niente cronaca vuota", "3 h" in pg.inner_text("#score") and "5 vittorie Palermo" in pg.inner_text("#h2h") and pg.locator("#res li").count() == 4 and pg.locator("#cronaca").is_hidden() and pg.locator("a[href='https://sportscore.com/']").is_visible() and not largo())
        for _ in range(2): pg.get_by_role("button", name="Un gol in più per Palermo").click()
        pg.get_by_role("button", name="Un gol in più per Modena").click(); x = pg.locator("#prono a").get_attribute("href"); check(f"[{w}] Rosanero: pronostico salvato e pronto per JH Social", pg.evaluate("JSON.parse(localStorage.jh_rn_prono).a") == 2 and "%23modenapalermo" in x, x)
        # il gol arriva mentre la pagina è aperta
        d = D.risposte("live"); m = d["match"]["match"]; ult = m["incidents"].pop(); m["away_score"] = 1; st["dati"] = d; pg.reload(); pg.wait_for_selector(".rn-chronicle .goal"); check(f"[{w}] Rosanero in diretta: punteggio, minuto, marcatori e linea del tempo", pg.inner_text("#score") == "1 – 1" and "67" in pg.inner_text("#minute") and "Terzo 38′ rig." in pg.inner_text("#awayGoals") and pg.locator("#line i.goal").count() == 2 and "In attesa" not in pg.inner_text("#prono") and not largo())
        m["incidents"].append(ult); m["away_score"] = 2; pg.evaluate("Date.now = (f => () => f() + 120000)(Date.now); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_selector(".rn-hero.gol")
        check(f"[{w}] Rosanero: il gol si annuncia e aggiorna titolo e tabellone", "Palermo, Ivo Quarto" in pg.inner_text("#flash") and pg.inner_text("#score") == "1 – 2" and pg.title().startswith("1–2"), pg.title())
        st.update(fase="giu"); pg.evaluate("Date.now = (f => () => f() + 120000)(Date.now); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_selector("#status.rn-warning"); check(f"[{w}] Rosanero: se il servizio cade restano i dati, con l'ora", "Non riesco ad aggiornare" in pg.inner_text("#status") and pg.inner_text("#score") == "1 – 2")
        st.pop("dati"); st.update(fase="fine"); pg.reload(); pg.wait_for_selector(".rn-chronicle li"); check(f"[{w}] Rosanero dopo: risultato finale e verdetto del pronostico", pg.inner_text("#minute") == "Finale" and "Risultato esatto" in pg.inner_text("#prono") and pg.locator("#bell").is_hidden() and not errs, errs[:2]); ctx.close()
    ctx = make_ctx(browser, 390, 844); D.instrada(ctx, {"fase": "live"}); pg = ctx.new_page(); pg.goto(base + "/index.html#home"); pg.wait_for_selector("#rnHome:not([hidden])", state="attached"); x = pg.inner_text("#rnHome"); check("Home: il giorno della partita c'è il risultato del Palermo", "Modena 1–2 Palermo" in x and "Powered by SportScore" in x and pg.evaluate("document.documentElement.scrollWidth") <= 390, x)
    pg.evaluate("location.hash = '#top'"); pg.wait_for_timeout(500); check("Diretta TV: il canale temporaneo compare durante la partita", pg.locator("#rnChannel").is_visible()); ctx.close()


def check_dirette(browser, base):
    """Dirette dei creator con un Firebase finto: elenco, attesa, diretta, chat, fine; annuncio e avvio da JH STUDIO."""
    fake = open(os.path.join(ROOT, "tests/fake-firebase.js"), encoding="utf-8").read(); t = lambda s: {"$t": s * 1000}
    live = {"name": "Prova uno", "title": "Prova in diretta", "vid": "abcdefghijk", "logoUrl": "", "started": t(-600), "beat": t(-5)}
    pr = lambda tit, h: {"name": "Prova due", "title": tit, "logoUrl": "", "at": t(h * 3600 + 30)}
    ms = lambda i, uid, txt: {"uid": uid, "name": "Prova " + str(i), "photo": "", "text": txt, "at": t(-500 + i)}
    db = {"roles/c1": {"role": "creator"}, "channels/c1": {"name": "Prova uno"}, "lives/c1": live, "programmate/c2": pr("Diretta di domani", 26), "programmate/c3": pr("Diretta passata", -3), "programmate/c4": pr("Diretta vicina", 3), "channels/c2": {"name": "Prova due"}, "channels/c6": {"name": "Nascosto", "hidden": True}, **{f"videos/{y}": {"owner": o, "yt": y, "title": tt, "status": "approved", "publishAt": t(-9000), "duration": 3700, "categories": [k]} for y, o, tt, k in (("aaaaaaaaaaa", "c2", "Diretta registrata", "Dirette"), ("bbbbbbbbbbb", "c2", "Un video", "Vlog"), ("ccccccccccc", "c6", "Video nascosto", "Vlog"))}, **{f"lives/c1/chat/m{i:02d}": ms(i, "c1" if i == 39 else "u1", "👏" if i == 38 else "Messaggio numero " + str(i)) for i in range(40)}}
    def apri(w, h, url, uid):
        ctx = make_ctx(browser, w, h); errs = []
        ctx.route("**/firebasejs/**", lambda r: r.fulfill(status=200, body=fake, content_type="text/javascript", headers={"Access-Control-Allow-Origin": "*"}))
        ctx.route("**/js/jhtv-firebase-config.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body='window.JHTV_FIREBASE={apiKey:"x",authDomain:"x",projectId:"x"};'))
        ctx.add_init_script("window.__DB=%s;window.__USER=%s;" % (json.dumps(db), json.dumps({"uid": uid, "displayName": "Prova"} if uid else None)))
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept()); pg.goto(base + url); return ctx, pg, errs
    for w, h in ((1280, 900), (390, 844)):
        largo = lambda: pg.evaluate("document.documentElement.scrollWidth") > w
        ctx, pg, errs = apri(w, h, "/live.html", None); pg.wait_for_selector(".lvgrid li", timeout=10000); x = pg.locator(".lvprog li").all_inner_texts()
        check(f"[{w}] dirette: in onda e in arrivo, in ordine e senza quelle passate", pg.locator(".lvora li").count() == 1 and len(x) == 2 and "vicina" in x[0] and "domani" in x[1] and not largo() and not errs, x or errs)
        pg.wait_for_selector(".lvcre li"); x = pg.inner_text(".lvhub"); check(f"[{w}] dirette: registrazioni e creator da seguire, senza i canali nascosti", "Dirette da rivedere" in x and "Diretta registrata" in x and "Un video" in x and "ascosto" not in x and pg.locator(".lvcre li").count() == 1 and not largo(), x[-400:]); ctx.close()
        ctx, pg, errs = apri(w, h, "/live.html?c=c2", None); pg.wait_for_selector(".lvwait", timeout=10000)
        ok = "alle" in pg.inner_text(".lvwhen"); sx = pg.inner_text(".lvleft")
        with pg.expect_download() as dl: pg.get_by_role("button", name="Aggiungi al calendario").click()
        ics = open(dl.value.path(), encoding="utf-8").read()
        check(f"[{w}] dirette: attesa con orario, conto alla rovescia e calendario", ok and sx.startswith("Tra 1 giorno") and "BEGIN:VALARM" in ics and "Diretta di domani" in ics and not largo(), sx)
        pg.evaluate("d => { const v = { ...d }; v.started = { $t: 0 }; v.beat = { $t: 0 }; window.__STORE.set('lives/c2', v); window.__SUBS.forEach(f => f()) }", live); pg.wait_for_selector(".lvplayer iframe", timeout=5000)
        check(f"[{w}] dirette: dall'attesa si passa da soli alla diretta", pg.inner_text(".lvinfo h1") == "Prova in diretta" and not errs, errs); ctx.close()
        ctx, pg, errs = apri(w, h, "/live.html?c=c1", "u1"); pg.wait_for_selector(".lvm", timeout=10000); pg.wait_for_timeout(400)
        box = lambda s: pg.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.top, r.bottom] }", s)
        check(f"[{w}] diretta: video, chat e campo per scrivere nello stesso schermo", box(".lvplayer")[0] >= 0 and box(".lvform input")[1] <= h and pg.evaluate("document.documentElement.scrollHeight") <= max(h, pg.evaluate("innerWidth > 1000 ? 9999 : 0")) and not largo(), [box(".lvplayer"), box(".lvform input")])
        check(f"[{w}] diretta: la chat parte dall'ultimo messaggio; creator e reazioni riconoscibili", pg.evaluate("(() => { const l = document.querySelector('.lvmsgs'); return l.scrollHeight - l.scrollTop - l.clientHeight < 5 })()") and pg.locator(".lvm.host em").count() == 1 and pg.locator(".lvm.solo").count() == 1 and pg.locator(".lvdel").count() == 39)
        pg.evaluate("document.querySelector('.lvmsgs').scrollTop = 0"); pg.evaluate("window.__riga = document.querySelector('.lvm'); window.__STORE.set('lives/c1/chat/z1', { uid: 'u9', name: 'Prova', photo: '', text: 'Nuovo', at: { $t: 0 } }); window.__SUBS.forEach(f => f())"); pg.wait_for_selector(".lvgiu:visible")
        check(f"[{w}] diretta: chi rilegge non viene spostato", pg.evaluate("document.querySelector('.lvmsgs').scrollTop < 60 && window.__riga.isConnected")); pg.click(".lvgiu")
        pg.fill(".lvform input", "Ciao a tutti"); pg.keyboard.press("Enter"); pg.wait_for_selector(".lvm:has-text('Ciao a tutti')"); pg.click(".lvre button >> nth=0")
        check(f"[{w}] diretta: messaggio inviato, poi si aspetta un attimo", pg.input_value(".lvform input") == "" and "Aspetta" in pg.inner_text(".lvchat .msg"))
        n = pg.locator(".lvre [data-r='👏'] small").inner_text(); pg.wait_for_timeout(3100); pg.click(".lvq"); pg.fill(".lvform input", "Come si fa?"); pg.keyboard.press("Enter"); pg.wait_for_selector(".lvm.dom")
        pg.click(".lvtabs button >> nth=1"); vis = pg.locator(".lvm:visible").all_inner_texts()
        check(f"[{w}] diretta: le domande si filtrano, le reazioni si contano", n == "1" and len(vis) == 1 and "Come si fa?" in vis[0] and "❓" not in vis[0] and pg.get_attribute(".lvq", "aria-pressed") == "false" and not largo(), [n, vis])
        pg.click(".lvtabs button >> nth=0"); pg.click(".lvm.host .lvnome"); check(f"[{w}] diretta: toccando un nome si risponde", pg.input_value(".lvform input").startswith("@Prova 39 "))
        pg.evaluate("d => { window.__STORE.set('lives/c5', { ...d, title: 'Altra diretta', started: { $t: 0 }, beat: { $t: 0 } }); window.__SUBS.forEach(f => f()) }", live)
        pg.evaluate("window.__STORE.delete('lives/c1'); window.__SUBS.forEach(f => f())"); pg.wait_for_selector(".lvend:visible")
        check(f"[{w}] diretta: alla fine propone gli altri creator in onda", "Altra diretta" in pg.inner_text(".lvaltre"))
        check(f"[{w}] diretta: alla fine il video resta e la chat si chiude", pg.locator(".lvplayer iframe").count() == 1 and "chiusa" in pg.inner_text(".lvfoot") and not largo() and not errs, errs); ctx.close()
        ctx, pg, errs = apri(w, h, "/live.html?c=nessuno", None); pg.wait_for_selector("text=Questa diretta non è in onda", timeout=8000); check(f"[{w}] diretta inesistente: spiegata", pg.locator("a[href='./live.html']").count() >= 1 and not errs, errs); ctx.close()
        ctx, pg, errs = apri(w, h, "/jhstudio.html#diretta", "c1"); pg.wait_for_selector(".lvkeep", timeout=10000); pg.get_by_role("button", name="Termina la diretta").click(); pg.wait_for_selector(".lvnew")
        pg.get_by_role("button", name="Pubblica la registrazione").click(); pg.wait_for_selector(".cats"); check(f"[{w}] studio: a fine diretta la registrazione è pronta da pubblicare", pg.locator("input[value='https://youtu.be/abcdefghijk']").count() == 0 and pg.evaluate("[...document.querySelectorAll('input')].some(i => i.value === 'https://youtu.be/abcdefghijk') && [...document.querySelectorAll('input')].some(i => i.value === 'Prova in diretta')") and pg.is_checked(".cats input[value=Dirette]"))
        pg.click("[data-tab=diretta]"); pg.wait_for_selector(".lvnew")
        pg.evaluate("window.YT = { Player: function (d, o) { this.getDuration = () => 90; this.getVideoData = () => ({ title: 'Titolo da YouTube', author: 'x' }); this.pauseVideo = this.mute = this.playVideo = () => {} } }")
        pg.get_by_role("button", name="Annuncio una data").click(); pg.get_by_label("Titolo della diretta").fill("Diretta annunciata"); pg.get_by_role("button", name="Annuncia la diretta").click()
        e1 = "nel futuro" in pg.inner_text(".lvnew > .msg"); pg.evaluate("(() => { const d = new Date(Date.now() + 5 * 3600e3), p = n => String(n).padStart(2, '0'); const i = document.querySelector('.lvnew input[type=datetime-local]'); i.value = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; i.dispatchEvent(new Event('input', { bubbles: true })) })()")
        pg.get_by_role("button", name="Annuncia la diretta").click(); pg.wait_for_selector(".lvnext")
        check(f"[{w}] studio: annuncio con data controllata", e1 and "Diretta annunciata" in pg.inner_text(".lvnext") and pg.evaluate("window.__STORE.has('programmate/c1')") and not largo())
        pg.get_by_label("Titolo della diretta").fill(""); pg.get_by_label("Link della diretta YouTube").fill("https://www.youtube.com/live/zyxwvutsrqp"); pg.wait_for_selector("text=puoi andare in onda", timeout=5000); tt = pg.input_value(".lvnew .fld input[maxlength]")
        pg.get_by_role("button", name="Avvia la diretta").click(); pg.wait_for_selector(".lvkeep")
        check(f"[{w}] studio: dal link titolo e via in onda, l'annuncio si toglie", tt == "Titolo da YouTube" and pg.evaluate("window.__STORE.get('lives/c1').vid") == "zyxwvutsrqp" and not pg.evaluate("window.__STORE.has('programmate/c1')") and not largo() and not errs, [tt, errs]); ctx.close()


def check_redazione(browser, base):
    """JH NEWS · redazione con un Firebase finto: elenco, scrittura, copia di sicurezza, conflitto, pubblicazione."""
    fake = open(os.path.join(ROOT, "tests/fake-firebase.js"), encoding="utf-8").read(); t = lambda d: {"$t": d * 864e5}
    art = lambda titolo, stato, d, **k: {"titolo": titolo, "occhiello": "", "sommario": "", "testo": "Testo.", "cat": "palermo", "autore": "Prova", "img": "", "imgCap": "", "vid": "", "fonti": "", "evidenza": False, "ultimora": False, "sponsor": "", "stato": stato, "created": t(d), "updated": t(d), "by": "ed1", **k}
    db = {"roles/ed1": {"role": "user", "news": True}, "articoli/a1": art("Notizia in pagina", "pubblicato", -2, pubAt=t(-2)), "articoli/a2": art("Bozza di prova", "bozza", -1)}
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h); errs = []
        ctx.route("**/firebasejs/**", lambda r: r.fulfill(status=200, body=fake, content_type="text/javascript", headers={"Access-Control-Allow-Origin": "*"}))
        ctx.route("**/js/jhtv-firebase-config.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body='window.JHTV_FIREBASE={apiKey:"x",authDomain:"x",projectId:"x"};'))
        ctx.route("**/gviz/tq?*sheet=Notizie*", lambda r: r.fulfill(status=200, content_type="text/csv", headers={"Access-Control-Allow-Origin": "*"}, body="Attiva,Data,Rubrica,Titolo,Sommario,Testo,Autore,Scadenza,Fonte,Link,Verifica,x,Pubblicata\nSI,20/12/2026,Palermo,Notizia dal foglio,S,T,Prova,,,,Verificata,,\n"))
        ctx.add_init_script("window.__DB=%s;window.__USER={uid:'ed1',displayName:'Prova',email:'prova@example.com'};" % json.dumps(db))
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
        largo = lambda: pg.evaluate("document.documentElement.scrollWidth") > w
        pg.goto(base + "/redazione.html"); pg.wait_for_selector(".rx-list li", timeout=10000)
        pg.locator(".rx-tabs button", has_text="Bozze").click()
        check(f"[{w}] redazione: elenco filtrato, si elimina solo una bozza", pg.locator(".rx-list li").count() == 1 and pg.get_by_role("button", name="Elimina").count() == 1 and not largo())
        pg.locator(".rx-tabs button", has_text="In pagina").click()
        check(f"[{w}] redazione: un articolo in pagina prima si ritira", pg.get_by_role("button", name="Elimina").count() == 0 and pg.get_by_role("button", name="Ritira").count() == 1)
        pg.locator(".rx-tabs button", has_text="Dal foglio").click()
        check(f"[{w}] redazione: le notizie del foglio si vedono ma non si modificano", "Notizia dal foglio" in pg.inner_text(".rx-list") and pg.locator(".rx-list .main").count() == 0)
        pg.click("text=Scrivi un articolo"); pg.wait_for_selector("#rx-titolo"); pg.get_by_role("button", name="Pubblica", exact=True).click()
        check(f"[{w}] redazione: titolo mancante segnalato e a fuoco", pg.evaluate("document.activeElement.id + document.activeElement.getAttribute('aria-invalid')") == "rx-titolotrue")
        pg.fill("#rx-titolo", "Titolo di prova nuovo"); pg.fill("#rx-testo", "Primo paragrafo.\n\nOrari"); pg.get_by_role("button", name="Sottotitolo", exact=True).click(); pg.wait_for_timeout(400)
        check(f"[{w}] redazione: formattazione e anteprima", pg.input_value("#rx-testo").endswith("\n\n## Orari") and pg.evaluate("document.querySelector('.rx-carta h2').textContent") == "Orari" and not largo())
        pg.go_back(); pg.wait_for_selector(".rx-sosp")
        check(f"[{w}] redazione: il tasto Indietro non perde il testo", "Titolo di prova nuovo" in pg.inner_text(".rx-sosp"))
        pg.click("text=Riprendi"); pg.wait_for_selector("#rx-titolo")
        check(f"[{w}] redazione: si riprende da dove si era", pg.input_value("#rx-titolo") == "Titolo di prova nuovo")
        pg.get_by_role("button", name="Salva bozza").click(); pg.wait_for_selector("text=Bozza salvata.")
        check(f"[{w}] redazione: dopo il salvataggio si resta nell'articolo", pg.locator("#rx-titolo").is_visible() and "#scrivi/" in pg.url and pg.evaluate("Object.keys(localStorage).filter(k => k.startsWith('jh_rx_')).length") == 0)
        pg.get_by_role("button", name="Pubblica", exact=True).click(); pg.wait_for_selector("text=Pubblicato: è già sul giornale.")
        stato = pg.evaluate("[...window.__STORE.values()].filter(x => x.titolo === 'Titolo di prova nuovo').map(x => x.stato + !!x.pubAt)")
        check(f"[{w}] redazione: pubblicato una volta sola", stato == ["pubblicatotrue"], stato)
        if w < 500:
            pg.locator(".rx-sw button", has_text="Anteprima").click()
            check("[390] redazione: anteprima a schermo intero", pg.locator(".rx-carta").is_visible() and pg.locator("#rx-titolo").is_hidden() and not largo())
        check(f"[{w}] redazione senza errori", not errs, errs[:2]); ctx.close()


def check_creator_pages(browser, base):
    """JH STUDIO e pagina del creator con un Firebase finto (tests/fake-firebase.js)."""
    fake = open(os.path.join(ROOT, "tests/fake-firebase.js"), encoding="utf-8").read(); D = 864e5; t = lambda d: {"$t": d * D}
    def v(i, title, st, d, views, **k): return {f"videos/{i}": {"owner": "cr1", "yt": i, "title": title, "description": "Vedi https://example.com/x", "categories": ["Documentari"], "status": st, "publishAt": t(d), "updated": t(d), "created": t(d), "views": views, "duration": 754, "rightsOk": True, **k}}
    db = {"roles/cr1": {"role": "creator"}, "channels/cr1": {"name": "Canale di Prova", "description": "Descrizione", "handle": "prova.uno", "logoUrl": "", "coverUrl": ""}, "handles/prova.uno": {"owner": "cr1"}}
    for x in (v("AAAAAAAAAA1", "Video uno", "approved", -2, 10), v("AAAAAAAAAA2", "Video due", "approved", -9, 90), v("AAAAAAAAAA3", "Video tre", "approved", -20, 20), v("AAAAAAAAAA4", "Video quattro", "approved", -30, 5), v("AAAAAAAAAA5", "Video rifiutato", "rejected", -3, 0, modNote="Musica non tua")): db.update(x)
    db["videos/AAAAAAAAAA2/comments/k"] = {"uid": "u", "name": "Prova", "photo": "", "text": "Commento di prova", "hidden": False, "created": t(-1)}
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h); errs = []
        ctx.route("**/firebasejs/**", lambda r: r.fulfill(status=200, body=fake, content_type="text/javascript", headers={"Access-Control-Allow-Origin": "*"}))
        ctx.route("**/js/jhtv-firebase-config.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body='window.JHTV_FIREBASE={apiKey:"x",authDomain:"x",projectId:"x"};'))
        ctx.add_init_script("window.__DB=%s;window.__USER={uid:'cr1',displayName:'Prova',email:'prova@example.com'};" % json.dumps(db))
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
        largo = lambda: pg.evaluate("document.documentElement.scrollWidth") > w
        pg.goto(base + "/jhstudio.html"); pg.wait_for_selector(".stcheck", timeout=10000)
        check(f"[{w}] STUDIO: il riepilogo dice cosa manca e quale video sistemare", "3 di 4" in pg.inner_text(".stcheck") and "Musica non tua" in pg.inner_text(".stfix") and not largo())
        pg.click(".tabs [data-tab=video]"); pg.locator(".stchips button", has_text="Rifiutato").click()
        check(f"[{w}] STUDIO: i video si filtrano per stato", pg.locator(".list .row").count() == 1)
        pg.get_by_role("button", name="＋ Aggiungi un video").click(); pg.click("text=Invia per la pubblicazione")
        check(f"[{w}] STUDIO: link mancante segnalato e a fuoco", pg.evaluate("document.activeElement.getAttribute('aria-invalid')") == "true")
        pg.get_by_label("Link del video YouTube").fill("https://youtu.be/BBBBBBBBBB1"); pg.locator("#vedit").get_by_label("Titolo").fill("Nuovo video")
        for c in ("Animazione", "Azione", "Avventura", "Commedia", "Storia"): pg.locator("#vedit .cats label", has_text=re.compile("^" + c + "$")).click()
        check(f"[{w}] STUDIO: dopo 5 categorie le altre si bloccano", pg.locator("#vedit .cats input:disabled").count() == 18 and not largo())
        pg.locator("#vedit label", has_text="Il video è mio").click(); pg.click("text=Invia per la pubblicazione"); pg.wait_for_selector("#vedit", state="detached", timeout=5000)
        check(f"[{w}] STUDIO: video inviato in revisione", pg.evaluate("window.__STORE.get('videos/BBBBBBBBBB1').status") == "review")
        pg.goto(base + "/jhstudio.html?x=1#statistiche"); pg.wait_for_selector(".kpis", timeout=10000); pg.wait_for_timeout(300)
        check(f"[{w}] STUDIO: statistiche complete anche aprendole dal link", "125" in pg.inner_text(".kpis"), pg.inner_text(".kpis"))
        pg.click(".tabs [data-tab=commenti]"); pg.wait_for_selector(".cmt", timeout=5000)
        check(f"[{w}] STUDIO: commenti di tutti i video insieme", "su «Video due»" in pg.inner_text(".cmts"))
        pg.locator(".cmt button", has_text="Rispondi").first.click(); pg.fill(".strisp textarea", "Grazie!"); pg.locator(".strisp button").click(); pg.wait_for_selector(".cmt em")
        r = pg.evaluate("[...window.__STORE].filter(([k]) => k.startsWith('videos/AAAAAAAAAA2/comments/')).map(x => x[1])")
        check(f"[{w}] STUDIO: rispondendo a un commento non è più da rispondere", len(r) == 2 and r[1]["text"] == "@Prova Grazie!" and r[1]["name"] == "Canale di Prova" and "Da rispondere 0" in pg.inner_text(".stchips"), r)
        if w < 500:
            check(f"[{w}] STUDIO: sul telefono le altre schede sono dietro «Altro»", not pg.is_visible(".tabs [data-tab=canale]")); pg.click(".stmore"); pg.click(".tabs [data-tab=canale]")
            check(f"[{w}] STUDIO: «Altro» apre e si richiude", pg.locator(".stcov button").count() == 4 and not pg.is_visible(".tabs [data-tab=canale]") and not largo())
        # tanti video insieme: doppioni fuori, uscite una alla settimana
        pg.click(".tabs [data-tab=video]"); pg.get_by_role("button", name="Aggiungine tanti").click()
        pg.fill("#vedit textarea", "https://youtu.be/CCCCCCCCCC1 https://youtu.be/CCCCCCCCCC2, https://youtu.be/AAAAAAAAAA1 https://youtu.be/CCCCCCCCCC1"); pg.locator("#vedit select").select_option("7")
        check(f"[{w}] STUDIO: più link insieme, senza doppioni", pg.locator(".stmolti li").count() == 3 and "già tra i tuoi" in pg.locator(".stmolti li").nth(2).inner_text() and pg.locator(".stbar .main").inner_text() == "Invia 2 video" and not largo())
        for i in (0, 1): pg.locator(".stmolti input").nth(i).fill(f"Serie {i + 1}")
        pg.locator(".stmolti li button").nth(2).click(); pg.locator("#vedit .cats label", has_text=re.compile("^Vlog$")).click(); pg.locator("#vedit label", has_text="I video sono miei").click(); pg.click(".stbar .main"); pg.wait_for_selector("#vedit", state="detached", timeout=5000)
        r = pg.evaluate("['CCCCCCCCCC1', 'CCCCCCCCCC2'].map(k => window.__STORE.get('videos/' + k)).map(x => [x.status, x.title, x.publishAt.ms])")
        check(f"[{w}] STUDIO: tanti video inviati, uno alla settimana", [x[:2] for x in r] == [["review", "Serie 1"], ["review", "Serie 2"]] and abs(r[1][2] - r[0][2] - 7 * D) <= 36e5 and "2 video inviati" in pg.inner_text("[role=tabpanel]"), r)
        # un video lasciato a metà si ritrova; il menu ha tutte le azioni
        pg.get_by_role("button", name="＋ Aggiungi un video").click(); pg.locator("#vedit").get_by_label("Titolo").fill("A metà"); pg.click(".tabs [data-tab=riepilogo]"); pg.click(".tabs [data-tab=video]"); pg.get_by_role("button", name="＋ Aggiungi un video").click()
        check(f"[{w}] STUDIO: il video lasciato a metà si ritrova", pg.locator("#vedit").get_by_label("Titolo").input_value() == "A metà"); pg.get_by_role("button", name="Annulla").click()
        pg.locator(".stmenu summary").first.click(); check(f"[{w}] STUDIO: menu del video", "Elimina" in pg.locator(".stmenu[open]").inner_text() and not largo()); pg.keyboard.press("Escape"); check(f"[{w}] STUDIO: Esc chiude il menu", pg.locator(".stmenu[open]").count() == 0)
        pg.goto(base + "/canale.html?c=cr1"); pg.wait_for_selector(".crc.feat", timeout=10000)
        pg.locator(".stchips button", has_text="Più visti").click()
        check(f"[{w}] canale: ultimo video in apertura e ordine «Più visti»", "Video uno" in pg.inner_text(".crc.feat") and "Video due" in pg.locator(".crgrid .crc").first.inner_text() and not largo())
        pg.locator(".chhead button", has_text="Segui").click()
        check(f"[{w}] canale: «Segui» si ricorda", pg.evaluate("JSON.parse(localStorage.getItem('jh_follow')).cr1") == "Canale di Prova")
        pg.goto(base + "/canale.html?v=AAAAAAAAAA1"); pg.wait_for_selector(".crmore .crc", timeout=10000); pg.locator("button", has_text="La mia lista").click()
        check(f"[{w}] video del creator: altri video, link cliccabili e salvataggio in lista", pg.locator(".crmore .crc").count() == 3 and pg.locator(".crdesc a[href='https://example.com/x']").count() == 1 and pg.evaluate("localStorage.getItem('jh_mylist')") == '["AAAAAAAAAA1"]' and not largo())
        if w > 500:
            pg.goto(base + "/index.html#home"); pg.wait_for_selector("#ph-segui", timeout=15000, state="attached")
            check("Home: riga «Dai creator che segui»", pg.locator("#ph-segui .phk").count() == 4)
        check(f"[{w}] pagine creator senza errori", not errs, errs[:2]); ctx.close()


def check_conversion(browser, base):
    """Pubblicità, Proponi, Lavora con noi: i moduli inviano (invio finto), formati, barra fissa, inviti nel sito."""
    for w, h in ((1280, 900), (390, 844)):
        ctx = make_ctx(browser, w, h)
        ctx.add_init_script("window.__leads=[]")
        pg, errs = open_page(ctx, base, "pubblicita")
        pg.wait_for_function("typeof window.jhSendLead === 'function'")  # prima il modulo vero, poi l'invio finto
        pg.evaluate("() => { window.jhSendLead = async (k, d) => { window.__leads.push([k, d]) } }")
        check(f"[{w}] pubblicità: invito principale in apertura", pg.locator(".advhero [data-advgo]").is_visible())
        check(f"[{w}] spazio «Il tuo spot qui» fuori dal video e nascosto fuori dalle pause",
              pg.evaluate("() => { const a = document.getElementById('adslot'); return !!a && a.hidden && !a.closest('#tv') && a.getAttribute('href') === '#pubblicita' }"))
        check(f"[{w}] pubblicità: numeri veri del catalogo", pg.locator("#advCat").is_visible() and int(pg.inner_text("#advCat b")) > 0)
        pg.click("#advuse"); check(f"[{w}] pubblicità: l'anteprima chiede prima il nome", pg.evaluate("document.activeElement.id") == "advn")
        pg.fill("#advn", "Attività di prova"); pg.fill("#advf", "Frase di prova"); pg.click('[data-advw="offerto"]'); pg.click('[data-advc="#1746a2"]')
        check(f"[{w}] pubblicità: l'anteprima segue nome, frase e posto", pg.inner_text("#advpn") == "Attività di prova" and pg.get_attribute("#advpv", "data-w") == "offerto" and pg.locator("#advpv em").is_visible())
        pg.click("#advuse"); pg.wait_for_timeout(600)
        check(f"[{w}] pubblicità: l'idea passa nel modulo", pg.input_value("#aaz") == "Attività di prova" and pg.input_value("#afor") == "Programma offerto da" and "Frase di prova" in pg.inner_text("#advidea")); pg.fill("#aaz", "")
        pg.click('[data-afmt="Serata speciale"]')
        pg.wait_for_timeout(600)
        check(f"[{w}] pubblicità: la scheda sceglie il formato nel modulo", pg.input_value("#afor") == "Serata speciale")
        pg.click("#asend")
        check(f"[{w}] pubblicità: campo mancante segnalato e messo a fuoco", pg.evaluate("document.activeElement.id") == "aaz"
              and "azienda" in pg.inner_text("#anote").lower())
        pg.fill("#aaz", "Bar di Prova"); pg.fill("#aref", "Mario Rossi"); pg.fill("#amail", "mario@example.com")
        pg.click("#asend")
        pg.wait_for_selector("#advdone:not([hidden])", timeout=5000)
        leads = pg.evaluate("window.__leads")
        check(f"[{w}] pubblicità: richiesta inviata come sponsor con il formato scelto",
              len(leads) == 1 and leads[0][0] == "sponsor" and leads[0][1]["area"] == "Serata speciale" and "Bar di Prova" in leads[0][1]["msg"] and "Idea: Offerto da, «Frase di prova», colore blu" in leads[0][1]["msg"], leads)
        check(f"[{w}] pubblicità: conferma con nome ed email", "mario@example.com" in pg.inner_text("#advdone"))
        pg.click("[data-advnew]")
        check(f"[{w}] pubblicità: «Invia un'altra richiesta» riapre il modulo", pg.locator("#aform").is_visible())
        pg.evaluate("() => { localStorage.removeItem('jh_adv_last'); window.jhSendLead = async () => { throw new Error('rete') } }")
        pg.fill("#aaz", "Bar"); pg.fill("#aref", "Mario"); pg.fill("#amail", "mario@example.com")
        pg.click("#asend"); pg.wait_for_timeout(300)
        check(f"[{w}] pubblicità: errore di invio spiegato, modulo ancora compilato",
              "riprova" in pg.inner_text("#anote").lower() and pg.input_value("#aaz") == "Bar")
        check(f"[{w}] pubblicità senza errori", not errs, errs[:2])
        pg.close()
        FINTO = "() => { window.__leads = []; window.jhSendLead = async (k, d) => { window.__leads.push([k, d]) } }"
        pg, errs = open_page(ctx, base, "rimozione")
        check(f"[{w}] contatti: #rimozione apre la pagina Contatti sul motivo giusto", pg.locator("#ctform").is_visible() and pg.input_value("#ctm") == "rimozione")
        pg.wait_for_function("typeof window.jhSendLead === 'function'"); pg.evaluate(FINTO)
        pg.click("#ctsend")
        check(f"[{w}] contatti: manca il video, campo segnalato e a fuoco", pg.evaluate("document.activeElement.id") == "ctlink" and pg.get_attribute("#ctlink", "aria-invalid") == "true")
        pg.fill("#ctlink", "https://jhtv.eu/guarda/abc.html"); pg.fill("#ctnome", "Prova"); pg.fill("#ctmail", "prova@example.com"); pg.fill("#ctmsg", "Messaggio di prova")
        pg.click("#ctsend")
        check(f"[{w}] contatti: senza consenso alla privacy non parte", pg.evaluate("window.__leads.length") == 0 and pg.evaluate("document.activeElement.id") == "ctok")
        pg.check("#ctok"); pg.click("#ctsend"); pg.wait_for_selector("#ctdone:not([hidden])", timeout=5000)
        l = pg.evaluate("window.__leads")
        check(f"[{w}] contatti: richiesta di rimozione inviata", len(l) == 1 and l[0][0] == "contatto" and l[0][1]["tipo"].startswith("Contatti · Togliere") and l[0][1]["link"].endswith("abc.html"), l)
        check(f"[{w}] contatti: conferma con le 48 ore", "48 ore" in pg.inner_text("#ctdone"))
        pg.click("[data-ctm=altro]"); pg.wait_for_timeout(300)
        check(f"[{w}] contatti: «altre richieste» riapre il modulo senza il campo video", pg.locator("#ctform").is_visible() and pg.locator("#ctlink").is_hidden())
        check(f"[{w}] contatti senza errori", not errs, errs[:2])
        pg.close()
        pg, errs = open_page(ctx, base, "lavora")
        pg.wait_for_function("typeof window.jhSendLead === 'function'"); pg.evaluate(FINTO)
        pg.click('[data-jr="Montaggio video"]'); pg.wait_for_timeout(500)
        check(f"[{w}] lavora: il ruolo toccato sceglie l'area", pg.input_value("#jarea") == "Montaggio video")
        pg.fill("#jnome", "Prova"); pg.fill("#jmail", "prova"); pg.click("#jsend")
        check(f"[{w}] lavora: email sbagliata segnalata e a fuoco", pg.evaluate("document.activeElement.id") == "jmail")
        pg.fill("#jmail", "prova@example.com"); pg.fill("#jmsg", "Testo di prova abbastanza lungo."); pg.check("#jage"); pg.check("#jok"); pg.click("#jsend")
        pg.wait_for_selector("#jdone:not([hidden])", timeout=5000)
        l = pg.evaluate("window.__leads"); check(f"[{w}] lavora: candidatura inviata", len(l) == 1 and l[0][0] == "candidatura" and l[0][1]["area"] == "Montaggio video", l)
        pg.close()
        pg, errs = open_page(ctx, base, "proponi")
        pg.evaluate("""() => { window.jhSendLead = async (k, d) => { window.__leads.push([k, d]) };
          window.YT = { Player: function (d, o) { this.getDuration = () => 1510; this.getVideoData = () => o.videoId === 'bloccatobbb' ? {} : { title: 'Storie dal mare (Documentario completo in italiano) #mare', author: 'Canale Prova' }; this.pauseVideo = this.mute = this.playVideo = () => {}; if (o.videoId === 'bloccatobbb') setTimeout(() => o.events.onError({ data: 150 }), 0) } } }""")
        pg.click("#psend"); check(f"[{w}] proponi: senza video si torna al link", pg.evaluate("document.activeElement.id") == "plink" and "incolla qui il link" in pg.inner_text("#pchk"))
        pg.fill("#plink", "https://youtu.be/bloccatobbb"); pg.wait_for_selector("#pchk.bad:has-text('incorporamento')", timeout=5000)
        check(f"[{w}] proponi: video non trasmettibile spiegato, niente «Continua»", pg.locator("#proponi [data-pgo]").is_hidden())
        pg.fill("#paut", "Nome scritto a mano"); pg.fill("#plink", "https://www.youtube.com/watch?list=x&v=zyxwvutsrqp"); pg.wait_for_selector("#pchk.ok", timeout=5000)
        check(f"[{w}] proponi: il controllo compila titolo e canale, non tocca il nome", [pg.input_value(k) for k in ("#ptit", "#paut", "#pcan")] == ["Storie dal mare", "Nome scritto a mano", "Canale Prova"] and "25 min" in pg.inner_text("#plook"), pg.input_value("#ptit"))
        check(f"[{w}] proponi: il video sta nel riquadro del controllo", pg.evaluate("(()=>{const a=document.querySelector('.prres .pl').getBoundingClientRect(),b=document.querySelector('.prres').getBoundingClientRect();return Math.abs(a.width-b.width)<2&&a.height>100&&a.top>=b.top-1&&a.bottom<=b.bottom})()"))
        check(f"[{w}] proponi: la pagina sta nello schermo", pg.evaluate("document.documentElement.scrollWidth") <= w)
        pg.click("#proponi [data-pgo]"); pg.wait_for_timeout(700); check(f"[{w}] proponi: «Continua» porta al modulo", pg.evaluate("document.activeElement.name") == "pfmt")
        pg.click("#psend"); check(f"[{w}] proponi: errore sul campo giusto", pg.evaluate("document.activeElement.id + document.activeElement.getAttribute('aria-invalid')") == "pdesctrue")
        pg.locator("#pform label", has_text="Docuserie").click(); pg.fill("#pdesc", "Una serie sulle storie di chi vive di mare."); pg.fill("#pmail", "prova@example.com"); pg.check("#prights"); pg.check("#page"); pg.click("#psend")
        pg.wait_for_selector("#pdone:not([hidden])", timeout=5000); l = pg.evaluate("window.__leads"); pg.wait_for_timeout(100)
        check(f"[{w}] proponi: proposta inviata con tutti i dati", len(l) == 1 and l[0][0] == "programma" and l[0][1]["link"] == "https://youtu.be/zyxwvutsrqp" and "Formato: Docuserie" in l[0][1]["msg"] and "ok, 25 min" in l[0][1]["msg"] and pg.evaluate("localStorage.jh_prop_draft") is None and "in valutazione" in pg.text_content("#pminel") and not errs, l or errs)
        pg.close()
        pg, errs = open_page(ctx, base, "chisiamo")
        check(f"[{w}] chi siamo: tutti e sette i canali", pg.locator("#chisiamo [data-cnow]").count() == 7)
        pg.close()
        if w > 500:
            pg, errs = open_page(ctx, base, "proponi")
            check("proponi: strada «Diventa Creator» verso il profilo", pg.get_attribute('#proponi a.pwc', "href") == "./?creator=1#profilo")
            pg.close()
            pg, errs = open_page(ctx, base, "home")
            check("home: inviti per sponsor e creator", pg.locator(".phcolab a[href='#pubblicita']").count() == 1 and pg.locator(".phcolab a[href='#proponi']").count() == 1)
            check("piè di pagina: collegamenti per sponsor e creator", pg.locator("footer .fcolab a[href='#pubblicita'], footer .fcolab a[href='#proponi']").count() == 2 and pg.locator("footer a[href='./news.html']").count() == 1)
            pg.close()
        ctx.close()

def main():
    check_boot_pages()
    srv =subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    base = f"http://localhost:{PORT}"
    try:
        with sync_playwright() as p:
            binary = os.environ.get("CHROMIUM_EXECUTABLE")
            b = p.chromium.launch(**({"executable_path": binary} if binary else {}))
            check_christmas_guide(b, base)
            check_profile(b, base)
            check_ondemand(b, base)
            check_home_notizie(b, base)
            check_pagine(b, base)
            check_admin(b, base)
            check_primo_accesso(b, base)
            check_accesso(b, base)
            check_servizio(b, base)
            check_generale(b, base)
            check_film(b, base)
            check_commedia(b, base)
            check_social(b, base)
            check_rosanero(b, base)
            check_temi(b, base)
            check_capodanno(b, base)
            check_avvisi(b, base)
            check_home(b, base)
            check_dirette(b, base)
            check_redazione(b, base)
            check_creator_pages(b, base)
            check_conversion(b, base)
            check_creator_link(b, base)
            check_palinsesto(b, base)
            check_community(b, base)
            check_retention(b, base)
            check_insieme(b, base)
            check_remote(b, base)
            check_tv(b, base)
            check_tv_auto(b, base)
            check_rawffame(b, base)
            check_news(b, base)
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
                    pg.click(".pftabs [data-pt=imp]")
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
