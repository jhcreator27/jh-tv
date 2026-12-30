"""Verifica delle pagine originali dall'entry point reale, senza reti o scritture esterne."""
import functools,http.server,os,threading,json
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text().rstrip()+"\n"+"\n".join([
"Captain Sicilia – Episodio 1,Test,https://www.youtube.com/watch?v=OFFICIAL001,0:00:49,Film,Originals,SI,,Animazione,Proprio,,JH STUDIOS,20/12/2026",
"Captain Sicilia – Bozza,Test,https://www.youtube.com/watch?v=DRAFTTEST01,0:00:49,Film,Originals,NO,,Animazione,Proprio,,JH STUDIOS,20/12/2026",
"Captain Sicilia – Non autorizzato,Test,https://www.youtube.com/watch?v=THIRDTEST01,0:00:49,Film,Originals,SI,,Animazione,Da verificare,,Studio diverso,20/12/2026",
"Captain Sicilia – Solo TV,Test,https://www.youtube.com/watch?v=TVONLYTEST1,0:00:49,Film,Originals,SI,,Animazione,Proprio solo TV,,JH STUDIOS,20/12/2026",
"Captain Sicilia – In futuro,Test,https://www.youtube.com/watch?v=FUTURETEST1,0:00:49,Film,Originals,SI,,Animazione,Proprio,,JH STUDIOS,31/12/2026",
])
# Manteniamo il manifest pubblicato di Talk e Quiz per testare gli asset effettivi,
# iniettando soltanto un episodio Talk in bozza o in futuro e un manifest di sviluppo sintetico.
T=json.loads((ROOT/"media/talk/episodes.json").read_text())
# Il browser viaggia al 29/12: il manifest reale può essere aggiornato
# il giorno successivo. Ricostruisci lo snapshot disponibile a quell'ora,
# senza allentare validate() né modificare i manifest di produzione.
T["episodes"]=[e for e in T["episodes"] if e["id"] in {"2026-12-28-quotidiano","2026-12-29-quotidiano"}]
assert len(T["episodes"])==2, "Fixture: mancano gli episodi storici autorizzati"
T["updatedAt"]="2026-12-29T19:00:00Z"
T["episodes"].sort(key=lambda e:e["date"])
T["episodes"].extend([
  {**T["episodes"][-1],"id":"2026-12-29-bozza","title":"TALK NON PUBBLICATO","status":"draft"},
  {**T["episodes"][-1],"id":"2026-12-30-futuro","date":"2026-12-30","title":"TALK FUTURO","publishedAt":"2026-12-30T00:00:00Z","verifiedAt":"2026-12-30T00:00:00Z"}
])
Q=json.loads((ROOT/"media/quiz/episodes.json").read_text())
Q["episodes"]=[e for e in Q["episodes"] if e["id"]=="qz_20261229"]
assert len(Q["episodes"])==1, "Fixture: manca la puntata storica del quiz"
Q["updatedAt"]="2026-12-29T19:00:00Z"
future=dict(id="jh-wrestling-show-test",format="jh-wrestling-show",date="2026-12-29",title="EPISODIO FUTURO DA NON MOSTRARE",description="Da non mostrare",status="published",approvedAt="2026-12-29T15:00:00Z",verifiedAt="2026-12-29T14:00:00Z",publishedAt="2026-12-29T16:00:00Z",availableAt="2026-12-30T08:00:00Z",duration=120,url="media/formats/jh-wrestling-show/jh-wrestling-show-test.mp4")
N={"version":1,"updatedAt":"2026-12-29T16:00:00Z","episodes":[
 future,
 {**future,"id":"jh-wrestling-show-draft","title":"BOZZA NON PUBBLICA","status":"draft","availableAt":"2026-12-29T16:00:00Z","url":"media/formats/jh-wrestling-show/jh-wrestling-show-draft.mp4"},
 {**future,"id":"jh-wrestling-show-noapproval","title":"SENZA APPROVAZIONE","approvedAt":None,"availableAt":"2026-12-29T16:00:00Z","url":"media/formats/jh-wrestling-show/jh-wrestling-show-noapproval.mp4"},
 {**future,"id":"jh-wrestling-show-external","title":"URL ESTERNO","availableAt":"2026-12-29T16:00:00Z","url":"https://example.test/preview.mp4"},
 {**future,"id":"batticuore-rosanero-approved","format":"batticuore-rosanero","title":"PUNTATA APPROVATA DI PROVA","description":"Pubblicazione di prova","availableAt":"2026-12-29T16:00:00Z","url":"media/formats/batticuore-rosanero/batticuore-rosanero-approved.mp4"},
]}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome",service_workers="block")
  def route(r):
   u=r.request.url
   if "media/talk/episodes.json" in u:return r.fulfill(json=T)
   if "media/quiz/episodes.json" in u:return r.fulfill(json=Q)
   if "media/formats/episodes.json" in u:return r.fulfill(json=N)
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "media/tg/editions.json" in u:return r.fulfill(json={"version":1,"editions":[]})
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  page=ctx.new_page();errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  page.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T20:30:00+01:00"))
  page.goto(base+"/index.html?regia=1#originals",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15 && window.JHTalk.byId('2026-12-29-quotidiano') && document.querySelectorAll('#og-formats [data-format-card]').length===14")
  assert page.locator("#og-formats [data-format-card]").count()==14
  assert page.locator('#og-formats a[data-format-card="sicilia-storia"]').count()==1
  page.locator('#og-formats a[data-format-card="jh-talk-show"]').click()
  page.wait_for_selector("#jhformat:not(.pgoff)")
  assert page.locator("#originals").is_hidden() and page.locator("#fp-name").inner_text()=="JH TALK SHOW"
  assert page.locator("#fp-episodes .fp-episode").count()==2
  assert "TALK NON PUBBLICATO" not in page.locator("#fp-episodes").inner_text()
  assert "TALK FUTURO" not in page.locator("#fp-episodes").inner_text()
  assert page.locator("#fp-episodes details").count()==2
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  page.locator('[data-fpnative="2026-12-29-quotidiano"]').click()
  page.wait_for_function("document.querySelector('#fpvideo').readyState>=2",timeout=12000)
  assert abs(page.locator("#fpvideo").evaluate("(v)=>v.duration")-2113)<3
  assert page.locator("#fp-player").is_visible()
  page.locator("#jhformat .apxback").click()
  # Il link modifica l'hash; fpStop() si esegue nell'evento hashchange.
  # Aspettiamo la chiusura effettiva, non soltanto il cambio di pagina visibile.
  page.wait_for_function("location.hash==='#originals' && document.querySelector('#fp-player').hidden && !document.querySelector('#fpvideo').hasAttribute('src')",timeout=5000)
  assert page.locator("#fp-player").is_hidden()
  assert page.locator("#fpvideo").get_attribute("src") is None
  page.goto(base+"/index.html?regia=1#ondemand",wait_until="domcontentloaded")
  page.wait_for_selector('#od-format-shelf [data-format-card="la-sfida"]')
  assert page.locator("#od-format-shelf [data-format-card]").count()==14
  page.locator('#od-format-shelf [data-format-card="la-sfida"]').click()
  page.wait_for_selector("#jhformat:not(.pgoff)")
  assert page.locator("#fp-name").inner_text()=="LA SFIDA"
  assert page.locator("#fp-episodes .fp-episode").count()==0
  assert "Puntata 01" not in page.locator("#fp-episodes").inner_text()
  assert page.locator("#fp-player").is_hidden()
  assert not page.locator('#home-format-episodes [data-episode-card="qz_20261229"]').count()
  assert not page.locator('#od-format-episodes [data-episode-card="qz_20261229"]').count()
  page.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T21:05:00+01:00"))
  # Entrambe le nuove vetrine: ingresso Home prima e dopo embargo, senza schede in preparazione.
  # set_fixed_time cambia l'ora, non esegue i timer saltati: una nuova
  # navigazione carica il catalogo all'ora simulata, anziché solo cambiare hash.
  page.goto(base+"/index.html?regia=1&embargo_fixture=after#home",wait_until="domcontentloaded")
  page.wait_for_selector('#home-format-episodes [data-episode-card="2026-12-29-quotidiano"]')
  page.wait_for_selector('#home-format-episodes [data-episode-card="qz_20261229"]')
  assert page.locator('#home-format-episodes [data-episode-card="qz_20261229"]').count()==1
  assert page.locator('#home-format-episodes [data-episode-card="batticuore-rosanero-approved"]').count()==1
  assert not page.locator('#home-format-episodes [data-episode-card="jh-wrestling-show-test"]').count()
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  page.locator('#home-format-episodes [data-episode-card="2026-12-29-quotidiano"]').click()
  page.wait_for_selector("#fp-player:not([hidden])")
  assert page.url.endswith("#format/jh-talk-show/2026-12-29-quotidiano")
  page.goto(base+"/index.html?regia=1#ondemand",wait_until="domcontentloaded")
  page.wait_for_selector('#od-format-episodes [data-episode-card="qz_20261229"]')
  page.locator('#od-format-episodes [data-episode-card="qz_20261229"]').click()
  page.wait_for_selector("#odm.watch video#odp")
  assert page.locator("#wquiz-cta").is_visible()
  page.locator("#wquiz-comment").click()
  assert page.locator("#wctx").evaluate("(e)=>document.activeElement===e")
  # Anche dopo il timer del focus iniziale del dialogo, non perdere la textarea.
  page.wait_for_timeout(350)
  assert page.locator("#wctx").evaluate("(e)=>document.activeElement===e")
  assert page.locator("#wsoc").is_hidden()
  page.goto(base+"/index.html?regia=1#format/la-sfida",wait_until="domcontentloaded")
  # Verifica il deep-link pubblico e il player esistente, incluso il modulo commenti.
  page.reload(wait_until="domcontentloaded")
  page.wait_for_selector('[data-fpwatch="qz_20261229"]',timeout=12000)
  page.locator('[data-fpwatch="qz_20261229"]').click()
  page.wait_for_selector("#odm.watch video#odp",timeout=10000)
  assert page.locator("#wch2").is_visible()
  assert "qz_20261229" in page.url
  page.locator("#odx").click()
  page.wait_for_function("location.hash==='#format/la-sfida'")
  assert page.locator("#jhformat").is_visible()
  # Format in preparazione: nessun accesso a bozza, futuro o risorsa non autorizzata.
  page.goto(base+"/index.html?regia=1#format/jh-wrestling-show",wait_until="domcontentloaded")
  page.wait_for_selector("#fp-name")
  page.wait_for_timeout(1200)
  assert page.locator("#fp-name").inner_text()=="JH WRESTLING SHOW"
  assert page.locator("#fp-episodes .fp-episode").count()==0 and "In preparazione" in page.locator("#fp-status").inner_text()
  assert not page.locator("[data-fpnative]").count()
  assert page.locator("#fp-promo").is_hidden()
  page.goto(base+"/index.html?regia=1#format/batticuore-rosanero",wait_until="domcontentloaded")
  page.wait_for_selector('[data-fpnative="batticuore-rosanero-approved"]')
  assert page.locator("#fp-episodes .fp-episode").count()==1
  # Libreria: autorizzazione, blocco e pubblicazione futura, e stesso ID della produzione propria.
  page.goto(base+"/index.html?regia=1#format/captain-sicilia",wait_until="domcontentloaded")
  page.wait_for_selector('[data-fpwatch="OFFICIAL001"]')
  assert page.locator("#fp-episodes .fp-episode").count()==1
  assert page.locator("#fp-promo").is_visible()
  page.locator("#fp-promo").click()
  assert page.locator("#odm.on").count() and page.locator("#odp").get_attribute("src")=="orig_captain_sicilia.mp4"
  page.locator("#odx").click()
  assert page.locator("#jhformat").is_visible()
  # Slug non valido, niente pagina vuota; layout senza overflow.
  page.goto(base+"/index.html?regia=1#format/non-esistente",wait_until="domcontentloaded")
  page.wait_for_selector("#originals:not(.pgoff)")
  assert page.locator("#jhformat").is_hidden()
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  assert not errs,errs
  print(f"OK {w}px: 12 pagine, entrata Originals/On Demand, Talk verificato, quiz prima/dopo embargo e commenti, archivi futuri protetti, Libreria, deep-link")
  ctx.close()
 b.close()
server.shutdown()
