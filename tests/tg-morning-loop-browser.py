"""Offline regression: real JHTV player and an original silent fixture.
No external media, no live site changes."""
import base64,functools,http.server,os,threading
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
DAY="2026-12-31"
TG={"version":1,"editions":[{"date":DAY,"slot":"mattina","file":DAY+"-mattina-060000.mp4","duration":6,"verifiedAt":DAY+"T05:30:00Z","title":"TG Mattina test","includesWeather":True}]}
TALK={"version":1,"updatedAt":DAY+"T05:35:00Z","episodes":[{"id":DAY+"-quotidiano","date":DAY,"title":"Test originale","duration":1986,"status":"published","url":"./media/talk/"+DAY+"-quotidiano.mp4","publishedAt":DAY+"T05:35:00Z","verifiedAt":DAY+"T05:34:00Z","premiereAt":DAY+"T06:30:00Z","firstTvCompletedAt":None,"sources":[{"title":"Test","url":"https://example.test/"}]}]}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
TEST_VIDEO=base64.b64decode("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAASMEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggR27AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAt3AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WI6jKJpPOqqA6cgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WI6jKJpPOqqA5nyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjA2LjAwMDAwMDAwMAAfQ7Z1QmjngQCjpIEAAIAwAgCdASogACAAAEcIhYWIhYSIAgIAB5DzycD+/6tQgKOVgQDIALEBAAUQrAAYABhYL/QACHAAo5WBAZAAsQEABRCsABgAGFgv9AAIcACjlYECWACxAQAFEKwAGAAYWC/0AAhwAKOVgQMgALEBAAUQrAAYABhYL/QACHAAo5WBA+gAsQEABRCsABgAGFgv9AAIcACjlYEEsACxAQAFEKwAGAAYWC/0AAhwAKOVgQV4ALEBAAUQEBRgAGFgv9AAIcAAo5WBBkAAsQEABRCsABgAGFgv9AAIcACjlYEHCACxAQAFEKwAGAAYWC/0AAhwAKOVgQfQALEBAAUQrAAYABhYL/QACHAAo5WBCJgAsQEABRCsABgAGFgv9AAIcACjlYEJYACxAQAFEKwAGAAYWC/0AAhwAKOVgQooALEBAAUQrAAYABhYL/QACHAAo5WBCvAAsQEABRCsABgAGFgv9AAIcACjlYELuACxAQAFEKwAGAAYWC/0AAhwAKOVgQyAALEBAAUQrAAYABhYL/QACHAAo5WBDUgAsQEABRCsABgAGFgv9AAIcACjlYEOEACxAQAFEBAUYABhYL/QACHAAKOVgQ7YALEBAAUQrAAYABhYL/QACHAAo5WBD6AAsQEABRCsABgAGFgv9AAIcACjlYEQaACxAQAFEKwAGAAYWC/0AAhwAKOVgREwALEBAAUQrAAYABhYL/QACHAAo5WBEfgAsQEABRCsABgAGFgv9AAIcACjlYESwACxAQAFEKwAGAAYWC/0AAhwAKOVgROIALEBAAUQrAAYABhYL/QACHAAH0O2deDnghRQo5WBAAAAsQEABRCsABgAGFgv9AAIcACjlYEAyACxAQAFEKwAGAAYWC/0AAhwAKOVgQGQALEBAAUQrAAYABhYL/QACHAAo5WBAlgAsQEABRAQFGAAYWC/0AAhwAAcU7trkbuPs4EAt4r3gQHxggGj8IED")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome",service_workers="block")
  def route(r):
   u=r.request.url
   if "media/tg/editions.json" in u:return r.fulfill(json=TG)
   if "media/tg/"+DAY+"-mattina-060000.mp4" in u:return r.fulfill(status=200,body=TEST_VIDEO,headers={"content-type":"video/webm"})
   if "media/talk/episodes.json" in u:return r.fulfill(json=TALK)
   if "media/talk/"+DAY+"-quotidiano.mp4" in u:return r.fulfill(status=200,body=TEST_VIDEO,headers={"content-type":"video/webm"})
   if "media/quiz/episodes.json" in u:return r.fulfill(json={"version":1,"updatedAt":DAY+"T05:00:00Z","episodes":[]})
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "gviz" in u and "sheet=Impostazioni" in u:return r.fulfill(status=200,body="Impostazione,Valore\nPalinsesto automatico,SÌ",headers={"content-type":"text/csv"})
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  page=ctx.new_page();errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  clock=lambda t:page.clock.set_fixed_time(datetime.fromisoformat(DAY+"T"+t+"+01:00"))
  clock("07:00:05");page.goto(base+"/index.html?ch=jhtv&regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.auto()&&window.__regia.lib()?.length>15&&window.JHTalk.byId('"+DAY+"-quotidiano')")
  plan=page.evaluate("window.__regia.build(new Date(2026,11,31,7),'jhtv')")
  assert next(row for row in plan if row[4]=="tg:mattina" and row[5]==420)[6]==1800
  page.evaluate("document.querySelector('[data-go]')?.click()")
  v=page.locator("#tv video.tg-news-video");v.wait_for(state="visible",timeout=20000)
  page.wait_for_function("document.querySelector('#tv video')?.readyState>=2")
  assert v.evaluate("v=>v.loop&&v.duration===6")
  v.evaluate("v=>v.__loopMarker=true")
  # Real HTMLVideoElement, not mocked: native boundary from ~5s to beginning,
  # stays the exact same element and does not show static graphic.
  page.wait_for_function("document.querySelector('#tv video')?.currentTime<3")
  assert v.evaluate("v=>v.__loopMarker&&v.loop&&!v.error")
  page.wait_for_timeout(6500)
  assert v.evaluate("v=>v.__loopMarker&&v.loop&&!v.error")
  assert page.locator("#tv .tg-news-card").count()==0
  clock("07:30:00");page.wait_for_function("document.querySelector('#oaT').textContent.includes('Test originale')")
  assert page.locator("#tv video.tg-news-video[loop]").count()==0
  assert not errs,errs
  print(f"PASS {w}px: replica nativa in video, nessuna scheda, uscita al Talk")
  ctx.close()
 b.close()
server.shutdown()
