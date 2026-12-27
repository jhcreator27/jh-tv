"""Verifica della voce Moren nella pagina vera usando dati sportivi simulati."""
import json,os,subprocess,sys,time
from pathlib import Path
from playwright.sync_api import sync_playwright
from smoke import make_ctx
import rosanero_dati as D
ROOT=Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'media/rosanero/moren-v1.json').read_text())['clips']
port=9859
server=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(.6)
try:
 with sync_playwright() as p:
  binary=os.environ.get('CHROMIUM_EXECUTABLE'); b=p.chromium.launch(**({'executable_path':binary} if binary else {}))
  for width,height in [(1280,900),(390,844)]:
   ctx=make_ctx(b,width,height)
   data=D.risposte('live');m=data['match']['match'];goal=m['incidents'].pop();m['away_score']=1
   state={'fase':'live','dati':data};D.instrada(ctx,state)
   # Instrumentation in isolated test browser only; use actual native audio decoding/playback.
   ctx.add_init_script("window.__audioStarts=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__audioStarts.push(args);return start.apply(this,args)};")
   pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
   pg.goto(f'http://localhost:{port}/rosanero.html');pg.wait_for_selector('#score:has-text("1 – 1")')
   pg.click('#speak');pg.wait_for_function("document.querySelector('#speak').getAttribute('aria-pressed')==='true' && window.__audioStarts.length>0")
   assert 'Moren' in pg.inner_text('#voiceInfo')
   # First welcome clip is decoded and started; new goal triggers the actual goal clip.
   assert abs(pg.evaluate('window.__audioStarts[0][1]')-manifest['welcome'][0])<0.03
   m['incidents'].append(goal);m['away_score']=2
   pg.evaluate("Date.now=(f=>()=>f()+120000)(Date.now);document.dispatchEvent(new Event('visibilitychange'))")
   pg.wait_for_selector('#score:has-text("1 – 2")'); pg.wait_for_function('(x)=>window.__audioStarts.some(a=>Math.abs(a[1]-x)<.03)',arg=manifest['goal-pal'][0],timeout=30000)
   pg.click('#speak');assert pg.get_attribute('#speak','aria-pressed')=='false'
   assert not errs,errs;assert pg.evaluate('document.documentElement.scrollWidth')<=width
   print(f'OK {width}px: Moren attivata, audio decodificato, annuncio gol reale nella simulazione, stop.',flush=True);ctx.close()
  b.close()
finally:
 server.terminate()
