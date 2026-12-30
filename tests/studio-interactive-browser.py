"""Actual live page fixture, no real Firebase or JHTV traffic; verify choice placement."""
import functools,http.server,os,threading,re
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
DAY="2026-12-30"
EP={"id":DAY+"-quotidiano","date":DAY,"title":"Test Talk","duration":1986,"status":"published","url":"https://jhtv.eu/media/talk/"+DAY+"-quotidiano.mp4","publishedAt":DAY+"T03:00:00Z","verifiedAt":DAY+"T03:00:00Z","premiereAt":DAY+"T06:30:00Z","firstTvCompletedAt":DAY+"T07:04:00Z","sources":[{"title":"Test","url":"https://example.test/"}]}
SNAP={"version":1,"updatedAt":DAY+"T07:04:00Z","episodes":[EP]}
Q={"id":"qz_20261230","date":DAY,"title":"La Sfida prova","duration":913,"status":"published","url":"media/quiz/"+DAY+".mp4","poster":"media/quiz/"+DAY+".jpg","publishedAt":DAY+"T16:00:00Z","verifiedAt":DAY+"T15:59:00Z","availableAt":DAY+"T20:00:00Z","cutoffAt":"2026-12-31T16:00:00Z"}
QS={"version":1,"updatedAt":DAY+"T16:00:00Z","episodes":[Q]}
# Media file in this fixture is existing user-provided #01; override only declared duration
# so the browser exercises the real linear player and timed controls without the unreleased #02 asset.
F="""(()=>{
const duration=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,"duration");
Object.defineProperty(HTMLMediaElement.prototype,"duration",{configurable:true,get(){return this.dataset?.talkId==="qz_20261230"?913:duration.get.call(this)}});
const stamp=s=>({toMillis:()=>Date.parse(s)});
const gate={startAt:stamp('2026-12-30T19:36:06Z'),endAt:stamp('2026-12-30T19:51:19Z'),availableAt:stamp('2026-12-30T20:00:00Z'),cutoffAt:stamp('2026-12-31T16:00:00Z'),enabled:true,mode:'choices',overlayEnabled:true};
const nt=x=>({toMillis:()=>x});
let newsGate={format:'jh-news',startAt:nt(0),endAt:nt(4102444800000),enabled:true,overlayEnabled:false,selected:'',selectedAt:null};
const newsGateListeners=new Set(),newsFeedListeners=new Set();let newsMembers=[];
const newsSnap=()=>({exists:()=>true,data:()=>newsGate,metadata:{fromCache:false,hasPendingWrites:false}});
window.__newsRevoke=()=>{newsGate={...newsGate,enabled:false};for(const f of newsGateListeners)f(newsSnap())};
const newsFeedSnap=()=>({docs:newsMembers,metadata:{fromCache:false}});
window.__newsEmit=()=>{newsMembers=[data('newsapproved',{nickname:'Redazione',text:'Commento approvato',city:'',session:nt(0),at:nt(Date.now())}),data('newspending',{nickname:'Fake',text:'Commento non approvato',city:'',session:nt(0),at:nt(Date.now())},true)];for(const f of newsFeedListeners)f(newsFeedSnap())};
window.__newsState=()=>({gate:newsGateListeners.size,feed:newsFeedListeners.size,approved:newsMembers.length});
let members=[],listener=null;const records=new Map(),ts=()=>({toMillis:()=>Date.now()});
const data=(id,v,pending=false)=>({id,data:()=>v,metadata:{hasPendingWrites:pending}});
const gateSnap={exists:()=>true,data:()=>gate,metadata:{fromCache:false}};
window.__studioWrites=[];window.__studioEmit=(nick,letter,pending)=>{members.push(data('other'+members.length,{nickname:nick,letter,question:'01',at:ts()},pending));listener?.({docs:members,metadata:{fromCache:false}})};
const fs={doc:(b,...p)=>p.length?{path:p.join('/')}:{id:'AbCdEfGhIjKlMnOpQrSt',path:b.path+'/AbCdEfGhIjKlMnOpQrSt'},collection:(b,...p)=>({path:p.join('/')}),query:r=>r,where:()=>0,limit:()=>0,orderBy:()=>0,limitToLast:()=>0,
getDocFromServer:async r=>r.path==='studioLive/jhnews'?newsSnap():r.path==='quizLive/qz_20261230'?gateSnap:{exists:()=>records.has(r.path),data:()=>records.get(r.path)},
Timestamp:{fromMillis:nt},serverTimestamp:()=>ts(),onSnapshot:(r,o,f)=>{
if(r.path==='studioLive/jhnews'){newsGateListeners.add(f);setTimeout(()=>{if(newsGateListeners.has(f))f(newsSnap())},0);return()=>newsGateListeners.delete(f)}
if(r.path==='studioLive/jhnews/approved'){newsFeedListeners.add(f);setTimeout(()=>{if(newsFeedListeners.has(f))f(newsFeedSnap())},0);return()=>newsFeedListeners.delete(f)}
if(r.path.endsWith('/votes')){listener=f;setTimeout(()=>f({docs:members,metadata:{fromCache:false}}),0)}else if(r.path.endsWith('/quizVotes'))setTimeout(()=>f({docs:[],metadata:{fromCache:false}}),0);else setTimeout(()=>f(gateSnap),0);return()=>{}},
writeBatch:()=>{const ops=[];return{set:(r,d)=>ops.push([r,d]),commit:async()=>{if(window.__studioReject)throw Error('offline');for(const [r,d] of ops){records.set(r.path,d);window.__studioWrites.push(r.path);if(r.path.includes('/votes/'))members.push(data(r.path.split('/').pop(),d))}listener?.({docs:members,metadata:{fromCache:false}})}}}};
const h=(tag,p={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(p||{})){if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)};e.append(...kids.flat().filter(x=>x!=null));return e};
window.__studioFixture={h,fill:(e,...a)=>e.replaceChildren(...a.filter(x=>x!=null)),fb:async()=>({fs,db:{},auth:{currentUser:{uid:'Alice'}},au:{onAuthStateChanged:(a,f)=>{setTimeout(()=>f(a.currentUser),0);return()=>{}}}}),signInButton:()=>h("button",{},'Accedi')};
})();"""
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def send_head(self):
  # GitHub Pages supports HTTP Range; SimpleHTTPRequestHandler does not.
  # A real native seek requires range support in this isolated media fixture.
  self.range_len=None
  path=self.translate_path(self.path)
  header=self.headers.get("Range","")
  m=re.fullmatch(r"bytes=(\d+)-(\d*)",header)
  if not (m and path.endswith(".mp4") and os.path.isfile(path)):
   return super().send_head()
  f=open(path,"rb");size=os.fstat(f.fileno()).st_size
  start=int(m.group(1));end=min(size-1,int(m.group(2))) if m.group(2) else size-1
  if start>end:
   f.close();self.send_response(416);self.send_header("Content-Range",f"bytes */{size}");self.end_headers();return None
  f.seek(start);self.range_len=end-start+1
  self.send_response(206);self.send_header("Content-Type","video/mp4")
  self.send_header("Accept-Ranges","bytes");self.send_header("Content-Range",f"bytes {start}-{end}/{size}")
  self.send_header("Content-Length",str(self.range_len));self.end_headers();return f
 def copyfile(self,source,outputfile):
  if self.range_len is None:return super().copyfile(source,outputfile)
  while self.range_len:
   data=source.read(min(65536,self.range_len))
   if not data:return
   outputfile.write(data);self.range_len-=len(data)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
module=(ROOT/"js/jhtv-originals-interactive.js").read_text().replace('const F=await import("./jhtv-fb.js"+new URL(import.meta.url).search);','const F=window.__studioFixture;')
assert "const F=window.__studioFixture;" in module
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for w,h in [(1280,900),(390,844)]:
  ctx=b.new_context(viewport={"width":w,"height":h},timezone_id="Europe/Rome",service_workers="block")
  ctx.add_init_script(F)
  def route(r):
   u=r.request.url
   if "js/jhtv-originals-interactive.js" in u:return r.fulfill(status=200,body=module,content_type="application/javascript")
   if "media/quiz/episodes.json" in u:return r.fulfill(json=QS)
   if "media/talk/episodes.json" in u:return r.fulfill(json=SNAP)
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if "media/tg/editions.json" in u:return r.fulfill(json={"version":1,"editions":[]})
   if u.startswith(base+"/media/quiz/"+DAY+".mp4"):return r.continue_(url=base+"/media/quiz/2026-12-29-dinamica.mp4")
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  ctx.route("**/*",route)
  page=ctx.new_page();page.clock.set_fixed_time(datetime.fromisoformat(DAY+"T20:38:31+01:00"))
  page.goto(base+"/index.html?ch=jhtv&regia=1#top",wait_until="domcontentloaded")
  page.wait_for_function("window.__regia.lib()?.length>15 && window.__regia.build(new Date(2026,11,30,20),'jhtv').some(x=>String(x[4]).startsWith('quiz:'))")
  # The real page may already auto-start the generalist channel at this URL.
  # A visible panel is only valid if the matching native quiz is playing now.
  if page.locator("#studio-interactive").is_visible():
   assert page.evaluate("window.jhStudioLiveContext()?.id === 'qz_20261230' && !!document.querySelector(\"video[data-talk-id='qz_20261230']\")")
  if page.locator("video[data-talk-id='qz_20261230']").count()==0:
   page.evaluate("document.querySelector('[data-go]')?.click()")
  page.wait_for_selector("video[data-talk-id='qz_20261230']",timeout=15000)
  try:
   page.wait_for_selector("#studio-interactive .studio-choices button",timeout=12000)
  except Exception:
   print("FIXTURE_DIAGNOSTIC",page.evaluate("""()=>({context:window.jhStudioLiveContext?.(),now:Date.now(),panel:document.querySelector('#studio-interactive').innerText,video:[...document.querySelectorAll('video[data-talk-id]')].map(v=>({id:v.dataset.talkId,t:v.currentTime,d:v.duration,ready:v.readyState,network:v.networkState,paused:v.paused,error:v.error?.message})),expected:[Date.parse('2026-12-30T19:36:06Z'),Date.parse('2026-12-30T19:51:19Z'),Date.parse('2026-12-30T20:00:00Z'),Date.parse('2026-12-31T16:00:00Z')]})"""))
   raise
  assert page.locator("#studio-interactive .studio-choices button").all_text_contents()==["A","B","C"]
  assert page.locator("#studio-interactive").bounding_box()["y"]>=page.locator("#tvbox").bounding_box()["y"]+page.locator("#tvbox").bounding_box()["height"]-1
  page.locator('#studio-interactive input[placeholder="Il tuo nickname"]').fill("Alice")
  page.locator("#studio-interactive .studio-choices button").first.click()
  page.wait_for_function("window.__studioWrites.includes('quizUsers/Alice/quizVotes/qz_20261230_01')")
  page.wait_for_selector("#studio-overlay",timeout=5000)
  assert "Alice" in page.locator("#studio-overlay").inner_text() and "A" in page.locator("#studio-overlay").inner_text()
  assert page.locator("video[data-talk-id='qz_20261230']").count()==1
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  page.clock.set_fixed_time(datetime.fromisoformat(DAY+"T21:05:00+01:00"))
  page.wait_for_selector("#studio-interactive",state="hidden",timeout=3000);assert page.locator("#studio-overlay").is_hidden()
  page.evaluate("document.activeElement?.blur()")
  page.keyboard.press("3")
  page.wait_for_function("window.jhStudioLiveContext()?.id === 'jhnews'")
  page.wait_for_function("!document.querySelector('#studio-interactive .studio-news-feed').hidden && !document.querySelector('#studio-interactive').hidden",timeout=5000)
  page.wait_for_selector('#studio-interactive input[placeholder="Scrivi un commento"]',timeout=5000)
  page.locator('#studio-interactive input[placeholder="Il tuo nickname"]').fill("Alice")
  page.locator('#studio-interactive input[placeholder="Scrivi un commento"]').fill("Bel programma")
  page.locator("#studio-interactive button",has_text="Invia alla redazione").click()
  page.wait_for_function("window.__studioWrites.some(x=>x.startsWith('studioLive/jhnews/studioSubmissions/'))")
  assert page.locator("#studio-interactive .studio-news-feed").inner_text()==""
  page.wait_for_function("window.__newsState().feed === 1",timeout=5000)
  page.evaluate("window.__newsEmit()")
  try:
   page.wait_for_function("document.querySelector('#studio-interactive .studio-news-feed').innerText.includes('Commento approvato')",timeout=5000)
  except Exception:
   print("NEWS_FIXTURE_DIAGNOSTIC",page.evaluate("""()=>({context:window.jhStudioLiveContext?.(),state:window.__newsState(),note:document.querySelector('#studio-interactive').innerText,feed:document.querySelector('#studio-interactive .studio-news-feed').outerHTML,now:Date.now()})"""))
   raise
  assert "non approvato" not in page.locator("#studio-interactive .studio-news-feed").inner_text()
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  page.clock.set_fixed_time(datetime.fromisoformat("2026-12-31T07:01:00+01:00"))
  assert page.evaluate("window.jhStudioLiveContext()?.id === 'jhnews'")
  assert page.locator("#studio-interactive").is_visible()
  page.evaluate("window.__newsRevoke()")
  page.wait_for_function("document.querySelector('#studio-interactive .studio-news-feed').hidden",timeout=3000)
  page.evaluate("document.activeElement?.blur()")
  page.keyboard.press("2")
  page.wait_for_selector("#studio-interactive",state="hidden",timeout=3000)
  ctx.close();print(f"OK studio interactive {w}px: scelte sotto video, overlay confermato, tre lettere reali, nessuna pausa e rimozione alla fine del gioco; JH NEWS invio moderato, giorno nuovo, revoca e uscita canale")
 b.close()
server.shutdown()
