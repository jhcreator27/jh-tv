"""Private actual entry-point test with mocked sources and locally served original quiz."""
import functools,http.server,os,threading
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
DAY="2026-12-29"
EP={"id":DAY+"-quotidiano","date":DAY,"title":"Puntata test","description":"Test","duration":2113,"status":"published","url":"https://jhtv.eu/media/talk/"+DAY+"-quotidiano.mp4","publishedAt":DAY+"T03:00:00Z","verifiedAt":DAY+"T03:00:00Z","sources":[{"title":"Fonte test","url":"https://example.test/"}]}
SNAP={"version":1,"updatedAt":DAY+"T03:00:00Z","episodes":[EP]}
Q={"id":"qz_20261229","date":DAY,"title":"Puntata 01 · 18 domande","duration":965,"status":"published","url":"media/quiz/"+DAY+".mp4","poster":"media/quiz/"+DAY+".jpg","publishedAt":DAY+"T16:00:00Z","verifiedAt":DAY+"T15:59:00Z","availableAt":DAY+"T19:55:00Z","cutoffAt":"2026-12-30T19:00:00Z"}
QS={"version":1,"updatedAt":DAY+"T16:00:00Z","episodes":[Q]}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome",service_workers="block")
  def route(r):
   u=r.request.url
   if "media/quiz/episodes.json" in u:return r.fulfill(json=QS)
   if "media/talk/episodes.json" in u:return r.fulfill(json=SNAP)
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "media/tg/editions.json" in u:return r.fulfill(json={"version":1,"editions":[]})
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  page=ctx.new_page();errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  page.clock.set_fixed_time(datetime.fromisoformat(DAY+"T20:40:00+01:00"))
  page.goto(base+"/index.html?ch=jhtv&regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15 && window.JHTalk.byId('2026-12-29-quotidiano') && window.__regia.build(new Date(2026,11,29,20),'jhtv').some(x=>String(x[4]).startsWith('quiz:'))")
  plan=page.evaluate("window.__regia.build(new Date(2026,11,29,20),'jhtv')")
  assert len([x for x in plan if str(x[4]).startswith("quiz:")])==1
  assert len([x for x in page.evaluate("window.__regia.build(new Date(2026,11,29,20),'news')") if str(x[4]).startswith("quiz:")])==0
  page.evaluate("document.querySelector('[data-go]')?.click()")
  page.wait_for_selector("video[data-talk-id='qz_20261229']",timeout=15000)
  page.wait_for_function("document.querySelector('video[data-talk-id=qz_20261229]')?.readyState>=2",timeout=12000)
  assert page.locator("video[data-talk-id='qz_20261229']").evaluate("(v)=>Math.abs(v.duration-965)<3")
  page.clock.set_fixed_time(datetime.fromisoformat(DAY+"T21:05:00+01:00"))
  page.goto(base+"/index.html?ch=jhtv&regia=1#ondemand",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15")
  page.locator("#odq").fill("LA SFIDA")
  page.wait_for_selector("[data-od='qz_20261229']",timeout=15000)
  page.locator("[data-od='qz_20261229']").click()
  page.wait_for_selector("#odm.watch video#odp",timeout=10000)
  assert page.locator("#wch2").is_visible()
  assert "qz_20261229" in page.url
  assert page.locator("#odyt").get_attribute("hidden") is not None
  assert page.locator("#wcsend").inner_text() in ("Commenti in arrivo a breve","Invia le 18 risposte")
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  assert not errs,errs
  print(f"OK LA SFIDA {w}px: live native verified source, exact playlist, JH NEWS excluded, On Demand native player, existing moderated form visible, no horizontal overflow or JavaScript errors")
  ctx.close()
 b.close()
server.shutdown()
