"""Verifica pagina meteo e player con snapshot reale e orari controllati."""
import functools,http.server,os,threading,json
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SNAP=json.loads((ROOT/"media/meteo/latest.json").read_text())
T=datetime.fromisoformat(SNAP["retrieved"].replace("Z","+00:00"))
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
   if "raw.githubusercontent.com/jhcreator27/jh-tv/main/media/meteo/latest.json" in u:return r.fulfill(json=SNAP)
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=(ROOT/"tests/fixtures/libreria-reale.csv").read_text(),headers={"content-type":"text/csv"})
   if "media/tg/editions.json" in u:return r.fulfill(json={"version":1,"editions":[]})
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  page=ctx.new_page();errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  page.clock.set_fixed_time(T)
  page.goto(base+"/meteo.html",wait_until="domcontentloaded")
  page.wait_for_function("document.querySelectorAll('.mw-station').length>=9")
  assert "Palermo" in page.locator("#mw-grid").inner_text()
  assert "Enna" in page.locator("#mw-grid").inner_text() and "Dato puntuale non disponibile" in page.locator("#mw-grid").inner_text()
  assert page.locator("#mw-map svg").count()==1
  assert page.locator("#mw-mare").inner_text().find("Tirreno")!=-1
  assert page.locator("#mw-alert").inner_text().find("Protezione Civile")!=-1
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  page.locator("[data-mw-group=nord]").click();assert "Valle" in page.locator("#mw-grid").inner_text()
  page.locator("[data-mw-hour='6']").click();assert "tra 6 ore" in page.locator("#mw-map-heading").inner_text()
  page.locator("[data-mw-group=centro]").click();assert "Roma" in page.locator("#mw-grid").inner_text()
  page.locator("[data-mw-group=sud]").click();assert "Sardegna" in page.locator("#mw-grid").inner_text()
  assert not errs,errs
  page.screenshot(path=f"/tmp/jhweather-meteo-{w}.png",full_page=False)
  page.clock.set_fixed_time(T.astimezone(ZoneInfo("Europe/Rome")).replace(hour=22,minute=2,second=45,microsecond=0))
  page.goto(base+"/index.html?ch=jhtv&regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("typeof window.JHWeather!== 'undefined'")
  page.wait_for_function("window.__regia.lib()?.length>15")
  if page.locator("[data-go]").count():page.locator("[data-go]").first.click()
  page.wait_for_selector(".mw-broadcast",timeout=12000)
  assert page.locator(".mw-broadcast").inner_text().find("METEO")!=-1
  assert page.locator(".mw-broadcast").inner_text().find("DPC")!=-1
  assert not errs,errs
  print(f"OK {w}px: pagina, mappa, gruppi, ore, mare, DPC, niente overflow; meteo a fine finestra TG")
  ctx.close()
 b.close()
server.shutdown()
