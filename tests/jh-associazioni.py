"""Verifica vetrina e pagina associazione con dati immaginari iniettati solo in test."""
import os,sys,importlib.util,subprocess,time,json
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec=importlib.util.spec_from_file_location('smoke',os.path.join(ROOT,'tests','smoke.py'));sm=importlib.util.module_from_spec(spec);spec.loader.exec_module(sm)
demo=json.load(open(os.path.join(ROOT,'tests/fixtures/associazioni-demo.json')))
p=9390;server=subprocess.Popen([sys.executable,'-m','http.server',str(p)],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
 with sync_playwright() as pw:
  binary=os.environ.get('CHROMIUM_EXECUTABLE')
  b=pw.chromium.launch(**({'executable_path':binary,'args':['--no-sandbox','--disable-gpu']} if binary else {}))
  sm.check_boot_pages();assert not sm.failures,sm.failures
  for w,h in [(1440,1000),(390,844)]:
   c=sm.make_ctx(b,w,h)
   c.add_init_script('window.JHTV_ASSOCIAZIONI='+json.dumps(demo)+';window.JHTV_ASSOCIAZIONI_DEMO=true;')
   pg,err=sm.open_page(c,f'http://localhost:{p}','associazioni')
   assert pg.locator('.jha-card').count()==3
   assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
   if os.environ.get('JHA_SCREEN_DIR'):
    name='desktop' if w>500 else 'smartphone';d=os.environ['JHA_SCREEN_DIR'];pg.screenshot(path=f'{d}/JH-Associazioni-{name}.png')
    pg.locator('#jha-grid').scroll_into_view_if_needed();pg.screenshot(path=f'{d}/JH-Associazioni-elenco-{name}.png')
   pg.locator('[data-jha-cat="Cultura"]').click();assert pg.locator('.jha-card').count()==1
   pg.locator('[data-jha-cat="Tutte"]').click();pg.fill('#jha-search','Mani');assert pg.locator('.jha-card').count()==1
   pg.fill('#jha-search','');pg.locator('a[href="#associazioni/orizzonte-cultura-demo"]').click();pg.locator('h2',has_text='Orizzonte Cultura').wait_for()
   assert pg.locator('.jha-projects article').count()==2
   assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
   if os.environ.get('JHA_SCREEN_DIR'):
    pg.screenshot(path=f'{d}/JH-Associazioni-profilo-{name}.png')
    pg.locator('.jha-projects').scroll_into_view_if_needed();pg.screenshot(path=f'{d}/JH-Associazioni-progetti-{name}.png')
   pg.locator('[data-jha-follow]').click();assert pg.locator('[data-jha-follow]').get_attribute('aria-pressed')=='true'
   pg.reload();pg.locator('[data-jha-follow][aria-pressed=true]').wait_for()
   pg.locator('#associazioni .apxnav a[href="#associazioni"]').click();pg.locator('#jha-grid').wait_for()
   pg.locator('[data-jha-cat="Seguite"]').click();assert pg.locator('.jha-card').count()==1
   pg.goto(f'http://localhost:{p}/#originals');pg.locator('#originals').wait_for();assert pg.locator('#associazioni').is_hidden()
   assert not err,err
   c.close();print('OK',w,'ricerca, filtri, profili, Segui persistente, Originals invariato')
   c=sm.make_ctx(b,w,h);pg,err=sm.open_page(c,f'http://localhost:{p}','associazioni')
   assert pg.locator('.jha-card').count()==0 and pg.locator('.jha-empty').is_visible() and pg.locator('.jha-demo').count()==0
   assert not err,err
   c.close();print('OK',w,'produzione vuota: nessuna associazione fittizia')
  b.close()
finally:server.terminate()
