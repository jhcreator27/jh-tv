"""Entry-point browser test: simulate observed HTMLMediaElement drift, no remote media."""
import base64, functools, http.server, os, threading
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
import json
LIVE=json.loads((ROOT/"media/talk/episodes.json").read_text())
EP="2026-12-30-quotidiano"
# Snapshot for the historic recovery before first TV was confirmed; the
# production manifest can (and must) retain the actual completion afterward.
actual=next(e for e in LIVE["episodes"] if e["id"]==EP)
pending={**actual,"firstTvCompletedAt":None}
for key in ("rightsOnDemand","indexApproved","approvedAt"):pending.pop(key,None)
legacy=[e for e in LIVE["episodes"] if e["date"]<actual["date"]]
SNAP={**LIVE,"updatedAt":"2026-12-30T12:08:18Z","episodes":[*legacy,pending]}
assert len(legacy)==2 and SNAP["episodes"][:2]==legacy
# Original silent test fixture: 32x32 black, 5 frames, generated locally.
TEST_VIDEO=base64.b64decode("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwH/////////EU2bdKtNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEj7AEAAAAAAABoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAaQAAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WI7K4/W3MabwucgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QCYloA4JCwgSC6gSCagQJVsIRVuYEBElTDZ9dzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3OyY8CLY8WI7K4/W3MabwtnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHgfQ7Z1QIXngQCjpIEAAIAwAgCdASogACAAAEcIhYWIhYSIAgIAB5DzycD+/6tQgKOVgQAoALEBAAUQrAAYABhYL/QACHAAo5WBAFAAsQEABRCsABgAGFgv9AAIcACjlYEAeACxAQAFEKwAGAAYWC/0AAhwAKOVgQCgALEBAAUQrAAYABhYL/QACHAA")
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
   if "media/talk/episodes.json" in u:return r.fulfill(json=SNAP)
   if "media/talk/2026-12-30-quotidiano.mp4" in u:return r.fulfill(status=200,body=TEST_VIDEO,headers={"content-type":"video/webm"})
   if "media/tg/editions.json" in u:return r.fulfill(json={"version":1,"editions":[]})
   if "media/quiz/episodes.json" in u:return r.fulfill(json={"version":1,"updatedAt":"2026-12-30T00:00:00Z","episodes":[]})
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "gviz" in u and "sheet=Impostazioni" in u:return r.fulfill(status=200,body="Impostazione,Valore\nPalinsesto automatico,SÌ",headers={"content-type":"text/csv"})
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  # Browser with mock media clock: preserve DOM/event behaviour without waiting 33 minutes.
  ctx.add_init_script("""(() => {
    const m=HTMLMediaElement.prototype, d=Object.getOwnPropertyDescriptor(m,"duration"), t=Object.getOwnPropertyDescriptor(m,"currentTime"), play=m.play;
    const target=v=>v.dataset.talkId==="2026-12-30-quotidiano";
    Object.defineProperty(m,"duration",{configurable:true,get(){return target(this)?1985.693:d.get.call(this)}});
    Object.defineProperty(m,"currentTime",{configurable:true,get(){return target(this)?(this.__simTime||0):t.get.call(this)},set(s){if(target(this))this.__simTime=s;else t.set.call(this,s)}});
    m.play=function(){return target(this)?Promise.resolve():play.call(this)};
  })()""")
  page=ctx.new_page();errs=[];page.on("pageerror",lambda e:errs.append(str(e)))
  clock=lambda t:page.clock.set_fixed_time(datetime.fromisoformat("2026-12-30T"+t+"+01:00"))
  clock("20:02:59");page.goto(base+"/index.html?ch=jhtv&regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.auto()&&window.__regia.lib()?.length>15&&window.JHTalk.byId('"+EP+"')")
  assert page.evaluate("window.JHTalk.canOnDemand(window.JHTalk.byId('"+EP+"'))")==False
  plan=page.evaluate("window.__regia.build(new Date(2026,11,30,12),'jhtv')")
  assert [(row[5],row[6]) for row in plan if row[4]=="talk:"+EP]==[(450,1986),(753,1986),(1203,2001)]
  assert all(a[5]+a[6]/60<=c[5]+.02 for a,c in zip(plan,plan[1:]))
  page.evaluate("document.querySelector('[data-go]')?.click()")
  clock("20:03:00");sel="video[data-talk-id='"+EP+"']";page.wait_for_selector(sel)
  page.locator(sel).evaluate("(v)=>{v.__original=true;v.dispatchEvent(new Event('loadedmetadata'))}")
  assert page.locator(sel).evaluate("v=>v.currentTime")==0
  clock("20:36:06");page.locator(sel).evaluate("v=>v.currentTime=1979.217855")
  page.wait_for_timeout(800);assert page.locator(sel).evaluate("v=>v.__original===true")
  clock("20:36:13");page.locator(sel).evaluate("v=>{v.currentTime=1985.693;v.dispatchEvent(new Event('ended'))}")
  page.wait_for_timeout(800);assert page.locator(sel).evaluate("v=>v.__original===true")
  assert page.locator(".talk-tv-error").count()==0
  clock("20:36:21");page.wait_for_selector(sel,state="detached")
  assert page.evaluate("window.JHTalk.canOnDemand(window.JHTalk.byId('"+EP+"'))")==False
  # The same public page shows the scheduled retry while the archive remains embargoed.
  clock("19:58:00");page.goto(base+"/talk.html",wait_until="domcontentloaded")
  page.wait_for_function("window.JHTalk.byId('"+EP+"')")
  page.wait_for_function("document.querySelector('#tk-on').innerText.includes('Recupero programmato')")
  assert page.locator("#tk-on li").nth(2).inner_text().find("Recupero programmato")!=-1
  assert page.locator(".talk-episode").count()==2
  assert not errs,errs
  print(f"OK {w}px: recupero 20:03, drift registrato, video finale non sostituito fino 20:36:21; guida e OD embargo")
  ctx.close()
 b.close()
server.shutdown()

