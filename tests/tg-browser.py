"""Verifica della Guida TV e della rotazione TG sul player reale, senza rete."""
import os, threading, http.server, functools
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
NEWS="Attiva,Data,Rubrica,Titolo,Sommario,Articolo,Firma,Scadenza,Fonte,Link,Verifica,Canale,Data verifica,Ticker,O,P\nSÌ,27/12/2026,Palermo · Cultura,Notizia verificata di prova,Informazioni per il pubblico,Testo della redazione,Redazione JH NEWS,,Comune,https://example.test,Verificata,JH NEWS,27/12/2026 06:30,SÌ,,"
# Manifesti fissati: i dati giornalieri del sito possono cambiare mentre il test
# sposta l'orologio (il quiz del giorno può essere pubblicato nel pomeriggio).
EMPTY={"version":1,"updatedAt":"2026-12-27T00:00:00Z","episodes":[]}
EP={"id":"2026-12-29-test","date":"2026-12-29","title":"Puntata di prova","duration":2113,"status":"published",
    "url":"./media/talk/2026-12-29-test.mp4","publishedAt":"2026-12-29T03:52:54Z","verifiedAt":"2026-12-29T03:52:54Z",
    "sources":[{"title":"Fonte di prova","url":"https://example.test/"}]}
TALK={"version":1,"updatedAt":EP["publishedAt"],"episodes":[EP]}
QZ={"id":"qz_20261229","date":"2026-12-29","title":"Quiz di prova","duration":904,"status":"published",
    "url":"./media/quiz/qz_20261229.mp4","poster":"./media/quiz/qz_20261229.jpg",
    "publishedAt":"2026-12-29T04:30:00Z","verifiedAt":"2026-12-29T04:29:00Z",
    "availableAt":"2026-12-29T20:00:00Z","cutoffAt":"2026-12-30T14:00:00Z"}
QUIZ={"version":1,"updatedAt":QZ["publishedAt"],"episodes":[QZ]}
def first_film(page, plan, start):
 sera=next(p for p in plan if p[3] and 1200<=p[5]<1330 and p[6]>300 and not str(p[4]).startswith("quiz:"))
 assert abs(sera[5]-start)<1e-6 and sera[8]==0,sera
 i=plan.index(sera)
 stop=next(p for p in plan[i+1:] if str(p[4]).startswith("tg:"))
 dopo=next(p for p in plan[i+1:] if p[3]==sera[3] and p[8]>0)
 assert abs(sera[5]+sera[6]/60-stop[5])<1e-6 and dopo[8]==sera[6] and abs(dopo[5]-stop[5]-stop[6]/60)<1e-6,(sera,stop,dopo)
 segs=[p for p in plan if p[3]==sera[3]]
 expected=page.evaluate("v=>window.__regia.lib().find(x=>x.vid===v).dur",sera[3])
 assert sum(p[6] for p in segs)==expected and all(b[8]==a[8]+a[6] for a,b in zip(segs,segs[1:])),segs
 return sera,stop,dopo
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome")
  auto="NO"; talk=EMPTY; quiz=EMPTY
  def route(r):
   u=r.request.url
   if "media/talk/episodes.json" in u:return r.fulfill(json=talk)
   if "media/quiz/episodes.json" in u:return r.fulfill(json=quiz)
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
  page.evaluate("document.querySelector('[data-go]')?.click()")
  page.wait_for_function("document.querySelector('.tg-news-card')")
  page.wait_for_function("window.__jhnews.arts().length>0")
  # Il servizio grafico mostra una notizia verificata o l'avviso onesto durante il caricamento.
  assert "JH NEWS" in page.locator("#tv").inner_text() or "JH NEWS" in page.locator("#tv").inner_html()
  assert not errs,errs
  # Diretta TV: il film della sera è intero, si sa quando c'è il TG e si può continuare senza pausa
  auto="SÌ";page.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T12:40:00+01:00"));page.goto(base+"/index.html?regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.auto()&&window.__regia.build(null,'jhtv').some(p=>p[3]&&p[5]>1200)")
  P=page.evaluate("window.__regia.build(null,'jhtv')")
  tg=next(p for p in P if p[4]=="tg:sera" and p[5]==1200)
  assert tg[6]==180 and not any(str(p[4]).startswith("talk:") for p in P)
  first_film(page,P,1203) # senza puntata: inizia appena termina il TG
  # Con una puntata disponibile: tutto il Talk (non tagliato), poi film con offset 0.
  talk=TALK
  page.reload(wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.auto()&&window.JHTalk.byId('2026-12-29-test')&&window.__regia.build(null,'jhtv').some(p=>p[4]==='talk:2026-12-29-test'&&p[5]===1203)")
  P=page.evaluate("window.__regia.build(null,'jhtv')")
  tg=next(p for p in P if p[4]=="tg:sera" and p[5]==1200)
  t=next(p for p in P if p[4]=="talk:"+EP["id"] and p[5]==1203)
  assert tg[6]==180 and t[5]==tg[5]+tg[6]/60 and t[6]==EP["duration"] and t[8]==0,(tg,t)
  sera,stop,dopo=first_film(page,P,t[5]+t[6]/60);titolo=sera[1].replace("🎄 ","")
  ora=lambda m:f"2026-12-29T{int(m)//60:02d}:{int(m)%60:02d}:30+01:00"
  page.clock.set_fixed_time(datetime.fromisoformat(ora(sera[5]+4)));page.reload(wait_until="domcontentloaded");page.wait_for_function("window.__regia.auto()&&window.JHTalk.byId('2026-12-29-test')");page.wait_for_selector(".oatg")
  assert titolo in page.locator("#oaT").inner_text() and "c'è il TG" in page.locator(".oatg").inner_text() and "replica" not in page.locator("#oaUp").inner_text()
  assert page.locator("#onair [data-tg-pause=upcoming]").count()==1
  assert "Ripresa" in page.locator("#onair .jh-tg-steps").inner_text()
  assert page.locator("#onair [data-oa=salta]").count()==0
  assert page.locator("#sl [data-tg-pause=upcoming]").count()>0
  assert page.locator("#erow .eb").count()<60 and "replica" not in page.locator("#erow").inner_text().lower()
  page.clock.set_fixed_time(datetime.fromisoformat(ora(stop[5]+1)));page.reload(wait_until="domcontentloaded");page.wait_for_function("window.__regia.auto()&&window.JHTalk.byId('2026-12-29-test')");page.wait_for_selector("[data-oa=salta]")
  assert "riprende alle "+dopo[0] in page.locator(".oatg").inner_text() and page.locator(".oatg > p").is_visible() and page.locator(".oatg .jh-tg-head").is_visible()
  assert page.locator("#onair [data-tg-pause=paused]").count()==1
  assert page.locator("#onair .jh-tg-steps [aria-current=step]").count()==1
  assert int(page.locator("[data-oa=salta]").get_attribute("data-off"))==dopo[8]
  assert "Stesso punto" in page.locator("#onair .jh-tg-steps").inner_text()
  assert page.locator("#onair .jh-tg-pausa").bounding_box()["width"]<=w
  resume=page.locator("[data-oa=salta]")
  if w<760:
   # Un vero focus e scroll verticale, nessun click forzato: il bersaglio
   # deve essere libero tra il player fissato e la navigazione inferiore.
   resume.focus()
   resume.evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
   page.wait_for_function("""()=>{const e=document.querySelector('[data-oa=salta]'),r=e?.getBoundingClientRect();return !!r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}""",timeout=5000)
   assert resume.evaluate("e=>e===document.activeElement")
  resume.click();page.wait_for_function("location.hash.startsWith('#guarda/')")

  assert page.evaluate("v=>JSON.parse(localStorage.getItem('jh_od'))[v].t",sera[3])>=dopo[8]-1
  assert page.evaluate("document.documentElement.scrollWidth")<=w and not errs,errs
  # Il quiz pubblicato è un terzo caso esplicito, non un dato dinamico nascosto.
  quiz=QUIZ
  page.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T12:40:00+01:00"))
  # La navigazione precedente è #guarda/... sullo stesso documento; una query
  # diversa forza il caricamento del nuovo manifesto, senza attendere il polling.
  page.goto(base+"/index.html?regia=1&quiz_fixture=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.auto()&&window.__regia.build(null,'jhtv').some(p=>p[4]==='quiz:qz_20261229')")
  P=page.evaluate("window.__regia.build(null,'jhtv')")
  t=next(p for p in P if p[4]=="talk:"+EP["id"] and p[5]==1203)
  qz=next(p for p in P if p[4]=="quiz:"+QZ["id"])
  assert t[6]==EP["duration"] and abs(qz[5]-t[5]-t[6]/60)<1e-6 and qz[6]==QZ["duration"] and qz[8]==0,(t,qz)
  first_film(page,P,qz[5]+qz[6]/60)
  assert not errs,errs
  print(f"OK {w}px: Guida TG, player JH NEWS, film intero con/senza Talk e quiz, ripresa esatta, nessun errore JavaScript")
  ctx.close()
 b.close()
server.shutdown()
