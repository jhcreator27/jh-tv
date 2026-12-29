"""Regia reale e player originale locale, backend/Firebase simulati. Nessun contatore esterno."""
from pathlib import Path
import functools,http.server,threading,json,os
from datetime import datetime
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
CSV=(ROOT/"tests/fixtures/libreria-reale.csv").read_text()
DEMO="https://script.google.com/macros/s/JHTV_TEST_ONLY/exec"
AT=int(datetime.fromisoformat("2026-12-29T18:20:00+01:00").timestamp()*1000)
DATA={"ok":True,"at":AT,"ttlSeconds":150,"coverage":"consent_only","current":{"live":3,"ondemand":2,"total":5,"channels":{"jhtv":2,"azione":1,"news":0,"avventura":0,"animazione":0,"commedia":0}},"saturated":False,"start":"2026-12-27","daily":[{"day":"2026-12-27","total":2,"live":1,"ondemand":1},{"day":"2026-12-29","total":5,"live":3,"ondemand":2}]}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
target=Path(os.environ["AUDIENCE_PREVIEW_DIR"]) if os.environ.get("AUDIENCE_PREVIEW_DIR") else None
if target:target.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"])
 for mobile in [False,True]:
  context=browser.new_context(viewport={"width":390 if mobile else 1280,"height":844 if mobile else 950},timezone_id="Europe/Rome",service_workers="block")
  sent=[];state={"active":False,"allow":True}
  def route(r):
   u=r.request.url
   if u==DEMO:
    req=json.loads(r.request.post_data);sent.append(req)
    return r.fulfill(json=(DATA if state["allow"] else {"ok":False,"code":"forbidden"}) if req["op"]=="stats" else {"ok":True},headers={"access-control-allow-origin":"*"})
   if "gviz" in u and "sheet=Libreria" in u:return r.fulfill(status=200,body=CSV,headers={"content-type":"text/csv"})
   if state["active"] and "/js/jhtv-audience-config.js" in u:
    return r.fulfill(content_type="application/javascript",body=f"window.JHTV_AUDIENCE_ENDPOINT={json.dumps(DEMO)};")
   if state["active"] and "/js/jhtv-fb.js" in u:
    return r.fulfill(content_type="application/javascript",body="export async function fb(){return {auth:{},au:{onAuthStateChanged(a,cb){cb({getIdToken:async()=> 'TEST_ONLY_TOKEN'})}}}}; export async function signIn(){};export function loginErr(){return 'Test'};")
   if u.startswith(base):return r.continue_()
   return r.fulfill(status=404,body="")
  context.route("**/*",route)
  page=context.new_page()
  page.goto(base+"/regia.html#audience",wait_until="domcontentloaded")
  page.wait_for_function("document.querySelector('#aud-status').textContent.includes('misurazione non attiva')")
  assert page.locator("#p_audience").is_visible()
  assert page.locator("#aud-total").inner_text()=="—" and page.locator("#aud-login").is_hidden()
  assert not sent
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  if target:page.locator("#p_audience").screenshot(path=str(target/f"regia-pubblico-non-attivo-{'mobile' if mobile else 'desktop'}.png"))
  state["active"]=True
  page.reload(wait_until="domcontentloaded")
  page.wait_for_function("document.querySelector('#aud-total').textContent==='5'")
  assert page.locator("#aud-live").inner_text()=="3" and page.locator("#aud-od").inner_text()=="2"
  assert page.locator("#aud-peak").inner_text()=="5" and page.locator("#aud-change").inner_text()=="+3"
  assert page.locator(".aud-col.missing").count()==28 and page.locator(".aud-col.measured").count()==2
  page.select_option("#aud-range","7");assert page.locator(".aud-col").count()==7
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  if target:
   page.evaluate("""document.querySelector('#aud-title').textContent='ANTEPRIMA · DATI SIMULATI (non reali)'""")
   page.locator("#p_audience").screenshot(path=str(target/f"regia-pubblico-demo-{'mobile' if mobile else 'desktop'}.png"))
  state["allow"]=False
  page.click("#aud-refresh")
  page.wait_for_function("document.querySelector('#aud-status').textContent.includes('Accesso riservato')")
  assert page.locator("#aud-total").inner_text()=="—" and page.locator(".aud-col").count()==0
  context.close()
 # Player HTML5 reale: archivio Talk, opt-in, time advancing, stop e revoca. 
 context=browser.new_context(viewport={"width":1280,"height":900},timezone_id="Europe/Rome",service_workers="block")
 state={"active":True,"allow":True};sent=[]
 context.route("**/*",route)
 page=context.new_page()
 page.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T21:05:00+01:00"))
 page.goto(base+"/talk.html",wait_until="domcontentloaded")
 page.wait_for_selector("#talk-player:not([hidden])")
 page.locator("#tk-big").click()
 page.wait_for_function("document.querySelector('#talk-player video').currentTime>1")
 page.wait_for_timeout(5000)
 assert sent==[],sent
 page.locator("[data-audience-yes]").click()
 page.wait_for_function("document.querySelector('[data-audience-status]').textContent.includes('attiva')")
 page.wait_for_timeout(10000)
 beats=[s for s in sent if s["op"]=="beat"]
 assert len(beats)==1 and beats[0]["mode"]=="ondemand" and beats[0]["channel"]=="",sent
 assert set(beats[0])=={"op","id","seq","mode","channel"}
 page.locator("[data-audience-no]").click()
 page.wait_for_timeout(1000)
 assert sent[-1]["op"]=="stop" and sent[-1]["id"]==beats[0]["id"]
 prior=len(sent);page.wait_for_timeout(4500);assert len(sent)==prior
 context.close()
 browser.close()
server.shutdown()
print("Regia desktop/mobile: N/D, aggregati simulati, grafico, autorizzazione server negata; riproduzione Talk reale con opt-in/revoca: prove superate.")
