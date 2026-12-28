"""Verifica della Guida TV e della rotazione TG sul player reale, senza rete."""
import os, threading, http.server, functools
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
NEWS="Attiva,Data,Rubrica,Titolo,Sommario,Articolo,Firma,Scadenza,Fonte,Link,Verifica,Canale,Data verifica,Ticker,O,P\nSÌ,27/12/2026,Palermo · Cultura,Notizia verificata di prova,Informazioni per il pubblico,Testo della redazione,Redazione JH NEWS,,Comune,https://example.test,Verificata,JH NEWS,27/12/2026 06:30,SÌ,,"
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome")
  auto="NO"
  def route(r):
   u=r.request.url
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "gviz" in u and "sheet=Notizie" in u:return r.fulfill(status=200,body=NEWS,headers={"content-type":"text/csv"})
   if "gviz" in u and "sheet=Impostazioni" in u:return r.fulfill(status=200,body="Impostazione,Valore\nPalinsesto automatico,"+auto,headers={"content-type":"text/csv"})
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  page=ctx.new_page();errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  page.clock.set_fixed_time(datetime.fromisoformat("2026-12-27T12:30:01+01:00"))
  page.goto(base+"/index.html?regia=1#jhtv",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15")
  plan=page.evaluate("window.__regia.build(new Date(2026,11,27,12),'jhtv')")
  windows=[(s[5],s[6]) for s in plan if str(s[4]).startswith("tg:")]
  assert windows==[(420,7200),(750,180),(1200,180),(1260,180),(1290,180),(1320,180),(1350,180),(1380,300),(1410,300)],windows
  domani=page.evaluate("window.__regia.build(new Date(2026,11,28,12),'jhtv')")
  assert [s[5] for s in domani if str(s[4]).startswith("tg:")] == list(range(0,1440,30))
  assert all(a[5]+a[6]/60<=b[5]+1e-7 for a,b in zip(domani,domani[1:]))
  assert any("TG Giorno" in x[1] for x in plan)
  assert page.locator("#erow").inner_text().find("TG Giorno")!=-1
  assert not errs,errs
  page.goto(base+"/index.html?ch=news#top",wait_until="domcontentloaded")
  page.wait_for_function("document.querySelector('.tg-news-card')||document.querySelector('[data-go]')")
  if page.locator("[data-go]").count():page.locator("[data-go]").first.click()
  page.wait_for_function("document.querySelector('.tg-news-card')")
  page.wait_for_function("window.__jhnews.arts().length>0")
  # Il servizio grafico mostra una notizia verificata o l'avviso onesto durante il caricamento.
  assert "JH NEWS" in page.locator("#tv").inner_text() or "JH NEWS" in page.locator("#tv").inner_html()
  assert not errs,errs
  # Diretta TV: il film della sera è intero, si sa quando c'è il TG e si può continuare senza pausa
  auto="SÌ";page.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T12:40:00+01:00"));page.goto(base+"/index.html?regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.auto()&&window.__regia.build(null,'jhtv').some(p=>p[3]&&p[5]>1200)")
  P=page.evaluate("window.__regia.build(null,'jhtv')");sera=next(p for p in P if p[3] and 1200<=p[5]<1330 and p[6]>300)
  assert 1200<sera[5]<1212 and sera[8]==0,sera
  i=P.index(sera);stop=next(p for p in P[i+1:] if str(p[4]).startswith("tg:"));dopo=next(p for p in P[i+1:] if p[3]==sera[3] and p[8]>0);titolo=sera[1].replace("🎄 ","")
  ora=lambda m:f"2026-12-29T{int(m)//60:02d}:{int(m)%60:02d}:30+01:00"
  page.clock.set_fixed_time(datetime.fromisoformat(ora(sera[5]+4)));page.reload(wait_until="domcontentloaded");page.wait_for_selector(".oatg")
  assert titolo in page.locator("#oaT").inner_text() and "c'è il TG" in page.locator(".oatg").inner_text() and "replica" not in page.locator("#oaUp").inner_text()
  assert page.locator("#erow .eb").count()<60 and "replica" not in page.locator("#erow").inner_text().lower()
  page.clock.set_fixed_time(datetime.fromisoformat(ora(stop[5]+1)));page.reload(wait_until="domcontentloaded");page.wait_for_selector("[data-oa=salta]")
  assert "riprende alle "+dopo[0] in page.locator(".oatg").inner_text() and page.locator(".oatg p").is_visible()
  page.locator("[data-oa=salta]").click();page.wait_for_function("location.hash.startsWith('#guarda/')")
  assert page.evaluate("v=>JSON.parse(localStorage.getItem('jh_od'))[v].t",sera[3])>=dopo[8]-1
  assert page.evaluate("document.documentElement.scrollWidth")<=w and not errs,errs
  print(f"OK {w}px: Guida TG, player JH NEWS e nessun errore JavaScript")
  ctx.close()
 b.close()
server.shutdown()
