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
  done=False
  def route(r):
   u=r.request.url
   if "media/formats/episodes.json" in u:
    m=json.loads(json.dumps(MAN))
    if done:
     m["updatedAt"]="2027-01-02T20:40:01Z"
     v=next(x for x in m["episodes"] if x["id"]==ID)
     v.update(firstTvCompletedAt="2027-01-02T20:40:00.500Z",availableAt="2027-01-02T20:40:00.500Z",rightsOnDemand=True)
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
  done=True
  pg.clock.set_fixed_time(datetime.fromisoformat("2027-01-03T16:00:00+01:00"))
  pg.goto(base+"/index.html?regia=1#format/cinefumetto-news",wait_until="domcontentloaded")
  pg.wait_for_selector(f'[data-fpnative="{ID}"]')
  assert pg.evaluate(f"window.__regia.build(new Date(2027,0,3,12),'news').some(p=>p[4]==='fmt:{ID}'&&p[5]===1020&&p[6]===1500)")
  pg.locator(f'[data-fpnative="{ID}"]').click()
  pg.wait_for_function("document.querySelector('#fpvideo').readyState>=2",timeout=12000)
  assert abs(pg.locator("#fpvideo").evaluate("(v)=>v.duration")-1500)<1
  assert pg.locator("#fp-player").is_visible()
  assert pg.locator("#fp-episodes details a").get_attribute("href").endswith(".txt")
  ctx.close()
 b.close()
server.shutdown()
print("PASS browser Cinefumetto News: guida, embargo, replay News e MP4 reale mobile/desktop")
