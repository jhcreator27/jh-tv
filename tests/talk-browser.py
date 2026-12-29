"""JH TALK SHOW: entry point reale, fixture locale senza rete o video di terzi."""
import functools,http.server,os,threading
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
EP={"id":"2026-12-28-test","date":"2026-12-28","title":"Puntata di prova","description":"Approfondimento simulato","duration":2137,"status":"published","url":"https://jhtv.eu/media/talk/2026-12-28-test.mp4","publishedAt":"2026-12-28T03:30:00Z","verifiedAt":"2026-12-28T03:30:00Z","sources":[{"title":"Fonte di prova","url":"https://example.test/"}]}
EP["chapters"]=[{"t":5,"title":"Primo tema"},{"t":300,"title":"Secondo tema"},{"t":700,"title":"Scuola"}]
IERI={**EP,"id":"2026-12-27-ieri","date":"2026-12-27","title":"Puntata di ieri","url":"https://jhtv.eu/media/talk/2026-12-27-ieri.mp4","publishedAt":"2026-12-27T03:30:00Z","verifiedAt":"2026-12-27T03:30:00Z","chapters":[{"t":5,"title":"Apertura"},{"t":580,"title":"Viabilità e percorsi"}]}
SNAP={"version":1,"updatedAt":"2026-12-28T03:30:00Z","episodes":[EP,IERI]}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome")
  def route(r):
   u=r.request.url
   if "media/talk/episodes.json" in u:return r.fulfill(json=SNAP)
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "media/tg/editions.json" in u:return r.fulfill(json={"version":1,"editions":[]})
   if u.startswith(base):return r.continue_()
   # Non si scaricano film o servizi: simuliamo anche un file Talk temporaneamente mancante.
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  page=ctx.new_page();errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  page.clock.set_fixed_time(datetime.fromisoformat("2026-12-28T12:33:15+01:00"))
  page.goto(base+"/talk.html",wait_until="domcontentloaded")
  page.wait_for_selector(".talk-episode");tx=lambda q:page.locator(q).inner_text()
  assert page.locator(".talk-episode").count()==2 and "Puntata di prova" in tx(".talk-episode >> nth=0") and tx("#tk-title")=="Puntata di prova"
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  piccoli=page.evaluate("[...document.querySelectorAll('main button,main select,main input,.tk-top a')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<44&&!b.closest('.talk-error')).map(b=>b.textContent||b.id)")
  assert not piccoli,piccoli
  # oggi in TV: alle 12:33 la puntata è in onda, le 07:30 sono passate
  assert "In onda adesso" in tx("#tk-on li >> nth=1") and "Già andata" in tx("#tk-on li >> nth=0") and page.locator("#tk-on li").count()==5
  # il video parte solo quando lo si chiede; un file mancante si spiega e si può riprovare
  assert page.locator("#talk-player video").get_attribute("src") is None and page.locator("#tk-chapters button").count()==3
  page.locator("#tk-big").click();assert page.locator("#talk-player video").get_attribute("src")==EP["url"]
  page.wait_for_selector(".talk-error:not([hidden])")
  # ricerca dei temi senza accenti, su tutte le puntate; il risultato apre l'altra puntata
  page.locator("#tk-q").fill("viabilita");assert page.locator("#talk-list button").count()==1 and "Viabilità" in tx("#talk-list")
  page.locator("#talk-list button").click();assert tx("#tk-title")=="Puntata di ieri" and page.url.endswith("#2026-12-27-ieri")
  page.locator("#tk-q").fill("zzz");assert "Nessun tema" in tx("#talk-list")
  with page.expect_download() as dl:page.locator("#tk-cal").click()
  ics=Path(dl.value.path()).read_text();assert "DTSTART;TZID=Europe/Rome:20261228T200300" in ics and "RRULE:FREQ=DAILY" in ics
  # link a un punto preciso e ripresa da dove si era rimasti
  page.goto(base+"/talk.html?a#2026-12-27-ieri&t=600",wait_until="domcontentloaded");page.wait_for_selector("#tk-chapters button")
  assert "10:00" in tx("#tk-bigt") and page.locator("#tk-chapters [aria-current]").inner_text().endswith("Viabilità e percorsi")
  page.evaluate("localStorage.setItem('jh_talk',JSON.stringify({'2026-12-28-test':725}))")
  page.goto(base+"/talk.html?b",wait_until="domcontentloaded");page.wait_for_selector(".talk-episode")
  assert tx("#tk-bigt")=="Riprendi da 12:05" and "Riprendi da 12:05" in tx(".talk-episode >> nth=0")
  page.goto(base+"/index.html?ch=jhtv&regia=1#ondemand",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15 && window.JHTalk.byId('2026-12-28-test')")
  assert page.locator("a.talk-odlink").is_visible()
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  page.goto(base+"/index.html?ch=jhtv&regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15 && window.JHTalk.byId('2026-12-28-test')")
  plan=page.evaluate("window.__regia.build(new Date(2026,11,28,12),'jhtv')")
  assert [x[5] for x in plan if str(x[4]).startswith("talk:")]==[450,753,1203,1385]
  page.evaluate("document.querySelector('[data-go]')?.click()")
  page.wait_for_selector(".talk-tv-error",timeout=12000)
  assert "Puntata temporaneamente non disponibile" in page.locator(".talk-tv-error").inner_text()
  page.clock.set_fixed_time(datetime.fromisoformat("2026-12-28T21:00:15+01:00"))
  page.goto(base+"/index.html?ch=news&regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15 && window.JHTalk.byId('2026-12-28-test')")
  plan=page.evaluate("window.__regia.build(new Date(2026,11,28,21),'news')")
  assert [x[5] for x in plan if str(x[4]).startswith("talk:")]==[1260]
  page.evaluate("document.querySelector('[data-go]')?.click()")
  page.wait_for_selector(".talk-tv-error",timeout=12000)
  assert not errs,errs
  print(f"OK JH TALK {w}px: archivio, On Demand, guida JH TV e JH NEWS, fallback file mancante, nessun errore JavaScript")
  ctx.close()
 b.close()
server.shutdown()
