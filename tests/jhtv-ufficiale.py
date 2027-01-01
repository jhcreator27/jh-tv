"""Verifica il nuovo profilo ufficiale con catalogo simulato e nessuna scrittura esterna."""
import os, sys, importlib.util, subprocess, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec=importlib.util.spec_from_file_location("smoke", os.path.join(ROOT,"tests","smoke.py"))
sm=importlib.util.module_from_spec(spec); spec.loader.exec_module(sm)
csv=sm.CSV.rstrip()+"\n"+"\n".join([
"Captain Sicilia – Episodio 1,Test,https://www.youtube.com/watch?v=OFFICIAL001,0:00:49,Film,Originals,SI,,Animazione,Proprio,,JH STUDIOS,20/12/2026",
"APEX FRAME – Prova,Test,https://www.youtube.com/watch?v=APEXTEST001,0:05:00,Film,Originals,SI,,Cortometraggi,Proprio,,APEX FRAME,20/12/2026",
"RAWFFAME – Prova,Test,https://www.youtube.com/watch?v=RAWFTEST001,0:05:00,Film,Originals,SI,,Cortometraggi,Proprio,,RAWFFAME,20/12/2026",
"Prova terzi,Test,https://www.youtube.com/watch?v=THIRDTEST01,0:05:00,Film,Originals,SI,,Cortometraggi,Proprio,,Altro Studio,20/12/2026"])
port=9380; server=subprocess.Popen([sys.executable,"-m","http.server",str(port)],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
 with sync_playwright() as p:
  binary=os.environ.get("CHROMIUM_EXECUTABLE")
  b=p.chromium.launch(**({"executable_path":binary,"args":["--no-sandbox","--disable-gpu"]} if binary else {}))
  for w,h in ((1280,900),(390,844)):
   ctx=sm.make_ctx(b,w,h,csv_text=csv)
   pg,err=sm.open_page(ctx,f"http://localhost:{port}","originals")
   pg.locator('a.ogcasa[href="#jhtv-ufficiale"]').click()
   pg.locator("#jhtv-ufficiale").wait_for()
   assert pg.locator("#apexframe").is_hidden() and pg.locator("#rawffame").is_hidden()
   # La pagina ufficiale deve esporre tutti e soli i format approvati,
   # inclusi Sicilia, una storia da riscoprire e il documentario Sotto la stessa stella.
   expected=["jh-talk-show","la-sfida","jh-wrestling-show","batticuore-rosanero",
             "terra-di-promesse","atlante-delle-maree","cinefumetto-news","jh-review-harry-potter","sotto-la-stessa-stella","sicilia-storia",
             "dentro-la-creativita","captain-sicilia","officina-mente","cos-e-l-amore","il-vespro"]
   formats=pg.locator("#jhoffformats a[data-format-card]").evaluate_all("(xs)=>xs.map(x=>x.dataset.formatCard)")
   assert sorted(formats)==sorted(expected),formats
   pg.locator('#jhofflibrary [data-jhoffod="OFFICIAL001"]').wait_for()
   assert pg.locator('#jhofflibrary button').count()==1
   assert pg.locator('#jhofflibrary em').inner_text()=='49 sec'
   pg.click("#jhofffol"); assert pg.get_attribute("#jhofffol","aria-pressed")=="true"
   pg.reload(); pg.locator("#jhofffol[aria-pressed=true]").wait_for()
   pg.click("#jhofffol"); assert pg.get_attribute("#jhofffol","aria-pressed")=="false"
   pg.locator('#jhoffformats a[data-format-card="dentro-la-creativita"]').click()
   pg.locator('#jhformat').wait_for()
   assert pg.evaluate("location.hash")=="#format/dentro-la-creativita"
   pg.locator('#fp-promo').click()
   assert pg.locator("#odm.on").count() and pg.locator("#odp").get_attribute("src")=="orig_dentro_la_creativita.mp4"
   pg.locator("#odx").click()
   pg.locator('#jhformat a.apxback[href="#originals"]').click()
   pg.locator('#originals').wait_for()
   assert not err,err
   print("OK",w,"navigazione, catalogo esclusivo, Segui, promo, ritorno agli Originals")
   ctx.close()
  b.close()
finally: server.terminate()
