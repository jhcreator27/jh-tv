"""Cinefumetto News: browser test of real player, guide, and embargo. Isolated fixture."""
import functools,http.server,os,threading,json
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
MAN=json.loads((ROOT/"media/formats/episodes.json").read_text())
ID="cinefumetto-news-avengers-doomsday-2027-01-01"
E=next(e for e in MAN["episodes"] if e["id"]==ID)
assert E["duration"]==1500
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome",service_workers="block")
  phase="premiere"
  def route(r):
   u=r.request.url
   if "media/formats/episodes.json" in u:
    m=json.loads(json.dumps(MAN))
    # Since a recovery is published after the original premiere, explicitly
    # model each historical snapshot rather than serve future updatedAt into
    # a clock that predates it. This keeps the original embargo test intact.
    v=next(x for x in m["episodes"] if x["id"]==ID)
    v.update(firstTvCompletedAt=None,availableAt=None,rightsOnDemand=False)
    if phase=="premiere":
     m["updatedAt"]="2027-01-01T13:44:08.888Z"
     v.pop("recoveryAt",None)
    else:
     m["updatedAt"]="2027-01-02T20:43:30Z"
     v["recoveryAt"]="2027-01-03T15:04:00Z"
     if phase=="complete":
      m["updatedAt"]="2027-01-03T15:29:01Z"
      v.update(firstTvCompletedAt="2027-01-03T15:29:00.500Z",availableAt="2027-01-03T15:29:00.500Z",rightsOnDemand=True)
    return r.fulfill(json=m)
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "media/tg/editions.json" in u:return r.fulfill(json={"version":1,"updatedAt":"2027-01-01T10:00:00Z","editions":[]})
   if "media/talk/episodes.json" in u:return r.fulfill(json={"version":1,"updatedAt":"2027-01-01T10:00:00Z","episodes":[]})
   if "media/quiz/episodes.json" in u:return r.fulfill(json={"version":1,"updatedAt":"2027-01-01T10:00:00Z","episodes":[]})
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route);pg=ctx.new_page()
  pg.clock.set_fixed_time(datetime.fromisoformat("2027-01-02T20:50:00+01:00"))
  pg.goto(base+"/index.html?regia=1#format/cinefumetto-news",wait_until="domcontentloaded")
  pg.wait_for_function("document.querySelector('#fp-status')?.textContent.includes('Prima TV') && window.__regia.lib()?.length>15")
  assert pg.locator("#fp-name").inner_text()=="CINEFUMETTO NEWS"
  assert pg.locator("#fp-episodes .fp-episode").count()==0
  assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  assert pg.evaluate(f"window.__regia.build(new Date(2027,0,2,12),'jhtv').some(p=>p[4]==='fmt:{ID}'&&p[5]===1275&&p[6]===1500)")
  assert not pg.evaluate(f"window.__regia.build(new Date(2027,0,3,12),'news').some(p=>p[4]==='fmt:{ID}')")
  phase="recovery"
  pg.clock.set_fixed_time(datetime.fromisoformat("2027-01-03T15:55:00+01:00"))
  pg.reload(wait_until="domcontentloaded")
  pg.wait_for_function(f"window.__regia?.build(new Date(2027,0,3,12),'jhtv')?.some(p=>p[4]==='fmt:{ID}'&&p[5]===964&&p[6]===1508)")
  assert pg.locator("#fp-episodes .fp-episode").count()==0
  assert not pg.evaluate(f"window.__regia.build(new Date(2027,0,3,12),'news').some(p=>p[4]==='fmt:{ID}')")
  assert pg.evaluate(f"window.__regia.build(new Date(2027,0,2,12),'jhtv').some(p=>p[4]==='fmt:{ID}'&&p[5]===1275&&p[6]===1500)")
  phase="complete"
  pg.clock.set_fixed_time(datetime.fromisoformat("2027-01-03T16:40:00+01:00"))
  # Same URL plus hash can be treated as same-document navigation; reload to
  # force a fresh manifest request after the fixture's verified completion.
  with pg.expect_response(lambda response: "media/formats/episodes.json" in response.url and response.url.startswith(base)) as resp:
   pg.reload(wait_until="domcontentloaded")
  response=resp.value
  actual_manifest=response.json()
  assert next(e for e in actual_manifest["episodes"] if e["id"]==ID)["rightsOnDemand"] is True
  try:
   pg.wait_for_selector(f'[data-fpnative="{ID}"]')
  except Exception:
   print("CINE_DIAGNOSTIC",pg.evaluate("""()=>({now:new Date(Date.now()).toISOString(),hash:location.hash,status:document.querySelector('#fp-status')?.textContent,episodes:document.querySelector('#fp-episodes')?.innerText,plan:window.__regia?.build(new Date(2027,0,3,12),'news')?.filter(p=>String(p[4]).startsWith('fmt:'))})"""),flush=True)
   raise
  assert pg.evaluate(f"window.__regia.build(new Date(2027,0,3,12),'news').some(p=>p[4]==='fmt:{ID}'&&p[5]===1020&&p[6]===1508)")
  pg.locator(f'[data-fpnative="{ID}"]').click()
  pg.wait_for_function("document.querySelector('#fpvideo').readyState>=2",timeout=12000)
  assert abs(pg.locator("#fpvideo").evaluate("(v)=>v.duration")-1500)<1
  assert pg.locator("#fp-player").is_visible()
  assert pg.locator("#fp-episodes details a").get_attribute("href").endswith(".txt")
  ctx.close()
 b.close()
server.shutdown()
print("PASS browser Cinefumetto News: guida, embargo, replay News e MP4 reale mobile/desktop")
