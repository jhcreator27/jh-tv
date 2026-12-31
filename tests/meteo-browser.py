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
  page.wait_for_function("document.querySelectorAll('#mw-grid [data-mw-citta]').length>=9")
  tx=lambda s:page.locator(s).inner_text()
  assert tx("#mw-citta")=="Palermo" and "°" in tx("#mw-adesso") and "Tramonto" in tx("#mw-adesso")
  assert page.locator("#mw-ore li").count()==24 and page.locator("#mw-giorni li").count()>=5
  # alba e tramonto di Palermo a fine dicembre: circa 7:20 e 16:50
  s=page.evaluate("[...document.querySelectorAll('#mw-adesso dd')].map(x=>x.textContent)");assert s[2][:2]=="7:" and s[3][:3] in ("16:","17:"),s
  assert "Per Enna non c" in tx("#mw-grid")
  assert page.locator("#mw-map svg").count()==1 and "Tirreno" in tx("#mw-mare") and "Protezione Civile" in tx("#mw-alert")
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  page.locator("[data-mw-group=nord]").click();assert "Valle" in tx("#mw-grid")
  page.locator("[data-mw-hour='6']").click();assert "all" in tx("#mw-map-heading")
  page.locator("[data-mw-group=centro]").click();assert "Lazio" in tx("#mw-grid")
  page.locator("#mw-grid [data-mw-citta=roma]").click();assert "Roma" in tx("#mw-citta") and "citta=roma" in page.url
  page.reload(wait_until="domcontentloaded");page.wait_for_function("document.querySelector('#mw-citta').textContent.includes('Roma')&&document.querySelectorAll('#mw-grid li').length")
  assert page.locator("[data-mw-group=centro]").get_attribute("aria-pressed")=="true"
  page.locator("#mw-sel").select_option("cagliari");assert "Sardegna" in tx("#mw-grid") and tx("#mw-citta")=="Cagliari"
  # mappa da tastiera
  page.locator("#mw-map [data-mw-citta=napoli]").focus();page.keyboard.press("Enter");assert tx("#mw-citta")=="Napoli"
  # allerta: il colore segue il bollettino, la Sicilia si cita solo se c'è
  page.evaluate("""()=>{const d=JHWeather.snapshot(),k=JHWeather.dateKey();d.alerts={title:'Prova',days:{[k]:'ALLERTA ARANCIONE: Calabria. ALLERTA GIALLA: Sicilia'}};document.dispatchEvent(new CustomEvent('jh-weather-update'))}""")
  assert "Allerta arancione" in tx("#mw-alert") and "anche la Sicilia" in tx("#mw-alert") and "arancione" in page.locator("#mw-alert").get_attribute("class")
  # senza dati recenti non si inventa nulla
  page.evaluate("""()=>{const p=JHWeather.snapshot().stations.find(x=>x.id==='napoli');p.issued='2026-01-01T00:00:00Z';delete p.observation;document.dispatchEvent(new CustomEvent('jh-weather-update'))}""")
  assert "non ci sono dati recenti" in tx("#mw-adesso") and "non disponibili" in tx("#mw-ore")
  # la città scelta arriva nella testata di JH NEWS
  page.goto(base+"/news.html",wait_until="domcontentloaded");page.wait_for_function("/Campania \\d+°/.test(document.querySelector('[data-meteo]').textContent)")
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  assert not errs,errs
  page.screenshot(path=f"/tmp/jhweather-meteo-{w}.png",full_page=False)
  page.clock.set_fixed_time(T.astimezone(ZoneInfo("Europe/Rome")).replace(hour=20,minute=2,second=45,microsecond=0))  # TG Sera: resta anche nelle serate con programmi speciali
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
