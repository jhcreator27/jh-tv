"""Esercita il settimo canale senza rete e senza video di terzi."""
import smoke as s
import subprocess, sys, time, os
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright
C=s.CSV.rstrip()+"\nInchiesta autorizzata,JH TV,https://youtu.be/CRIMEOWN001,0:04:34,Film,Normale,SI,,Crime,Produzione propria,,JH STUDIOS,20/12/2026,,,\nInchiesta non verificata,Test,https://youtu.be/CRIMEBAD001,0:09:00,Film,Normale,SI,,Crime,Da verificare,,Test,20/12/2026,,,\n"
server=subprocess.Popen([sys.executable,"-m","http.server",str(s.PORT)],cwd=s.ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(**({"executable_path":os.environ["CHROMIUM_EXECUTABLE"]} if os.environ.get("CHROMIUM_EXECUTABLE") else {}))
  for w,h in [(1280,900),(390,844)]:
   c=s.make_ctx(b,w,h,C); page=c.new_page(); errs=[]
   page.on("pageerror",lambda e: errs.append(str(e)))
   page.clock.set_fixed_time(datetime.fromisoformat("2027-01-02T10:08:00+01:00"))
   page.goto(f"http://localhost:{s.PORT}/index.html?ch=crime#jhtv",wait_until="domcontentloaded")
   page.wait_for_function("document.querySelectorAll('#gnow .gn').length===7",timeout=12000)
   s.check(f"[{w}] settimo canale JH Crime", "JH Crime" in page.title() and page.locator('#jhtv .epgh h2').inner_text().find("JH Crime")>=0)
   # La griglia riordina il canale selezionato al primo posto e raggruppa i programmi brevi.
   # L’elenco mostra invece i titoli effettivi; sui telefoni è la vista obbligatoria.
   if w>600:
    grid=page.locator('#gview [data-gv="grid"]')
    if grid.is_visible():
     grid.click();page.wait_for_timeout(400)
     s.check(f"[{w}] sette righe e canale 7",page.locator("#egrid .erow").count()==7 and "7" in page.get_by_role("button",name="Guarda JH Crime in diretta").inner_text())
   listing=page.locator('#gview [data-gv="list"]')
   if listing.is_visible():listing.click()
   page.wait_for_selector("#sl",state="visible",timeout=12000)
   s.check(f"[{w}] elenco sul canale 7",page.get_by_role("tab",name="7 JH Crime").get_attribute("aria-selected")=="true" and page.locator("#sl li").count()>3)
   content=page.locator("#sl").inner_text()
   s.check(f"[{w}] solo titoli autorizzati","Inchiesta autorizzata" in content and "Inchiesta non verificata" not in content and "Replica" in content and "Programmazione in avvio" in content)
   page.goto(f"http://localhost:{s.PORT}/index.html?ch=crime#top",wait_until="domcontentloaded")
   page.wait_for_timeout(1500)
   if page.locator("#tv [data-go]").count():page.locator("#tv [data-go]").first.click()
   page.wait_for_selector("#tv .idn",timeout=10000)
   s.check(f"[{w}] schermata attesa senza YouTube", "programmazione in avvio" in page.locator("#tv .idn").inner_text().lower() and not page.locator("#ytp").count())
   page.keyboard.press("6");page.wait_for_timeout(800)
   s.check(f"[{w}] zapping: ritorno a Commedia", "ch=commedia" in page.url and "ch-commedia" in page.evaluate("document.documentElement.className"))
   s.check(f"[{w}] senza errori JS",not errs, errs[:5])
   c.close()
  # Esterni: player nativo e documento senza pubblicità, anche entrando da un altro canale.
  E=C+"Documentario Nova Lectio,Documentario da Nova Lectio,https://youtu.be/KFZrOQ0jH5g,0:31:44,Documentari e report,Normale,SI,,Crime,Da verificare,,,,,,\n"
  for w,h in [(1280,900),(390,844)]:
   c=s.make_ctx(b,w,h,E); page=c.new_page(); errs=[]
   page.on("pageerror",lambda e: errs.append(str(e)))
   page.clock.set_fixed_time(datetime.fromisoformat("2027-01-02T10:08:00+01:00"))
   page.goto(f"http://localhost:{s.PORT}/index.html?ch=crime&regia=1#jhtv",wait_until="domcontentloaded")
   page.wait_for_function("window.__regia.lib()?.some(x=>x.vid==='KFZrOQ0jH5g')")
   s.check(f"[{w}] nessuno script AdSense nel documento Crime",page.locator("script[src*='adsbygoogle']").count()==0)
   plan=page.evaluate("window.__regia.build(new Date(2027,0,2,12),'crime')")
   ext=next(x for x in plan if x[3]=="KFZrOQ0jH5g")
   page.clock.set_fixed_time(datetime.fromisoformat("2027-01-02T00:00:00+01:00")+timedelta(seconds=ext[5]*60+3))
   page.evaluate("""() => {window.YT={Player:function(id,config){window.crimeTestConfig=config;const host=document.getElementById(id);if(host){const f=document.createElement('iframe');f.id=id;f.title='Video player di YouTube';host.replaceWith(f)}return {destroy(){},getPlayerState(){return 1},getDuration(){return 1904},getCurrentTime(){return 3}}}}; }""")
   page.goto(f"http://localhost:{s.PORT}/index.html?ch=crime#top",wait_until="domcontentloaded")
   page.evaluate("""() => {window.YT={Player:function(id,config){window.crimeTestConfig=config;const host=document.getElementById(id);if(host){const f=document.createElement('iframe');f.id=id;f.title='Video player di YouTube';host.replaceWith(f)}return {destroy(){},getPlayerState(){return 1},getDuration(){return 1904},getCurrentTime(){return 3}}}}; }""")
   page.wait_for_timeout(1500)
   if page.locator("#tv [data-go]").count():page.locator("#tv [data-go]").first.click()
   page.wait_for_selector("#tv.crime-embed",timeout=12000)
   s.check(f"[{w}] embed nativo senza sovrapposizioni",page.locator("#tv .shield, #tv .pctl, #tv .tvbug:not(.crime-player-mark)").count()==0 and page.locator("script[src*='adsbygoogle']").count()==0)
   page.wait_for_selector("#tv iframe",timeout=12000)
   mark=page.locator("#tv .crime-player-mark"); frame=page.locator("#tv iframe")
   m,f=mark.bounding_box(),frame.bounding_box()
   s.check(f"[{w}] logo Crime come canali tematici, fuori dall'iframe",bool(m and f and m["y"]+m["height"]<=f["y"]+1 and m["x"]+m["width"]<=f["x"]+f["width"]+1 and m["x"]>=f["x"]+f["width"]/2 and mark.inner_text()=="CRIME"),[m,f])
   s.check(f"[{w}] logo autentico e controlli YouTube nativi",mark.locator("img").get_attribute("src")=="logo-bug.png" and page.evaluate("window.crimeTestConfig.playerVars.controls===1 && window.crimeTestConfig.playerVars.fs===1"))
   page.keyboard.press("6");page.wait_for_url("**/?ch=commedia#top",timeout=12000)
   s.check(f"[{w}] il logo Crime non compare in Commedia",page.locator("#tv .crime-player-mark").count()==0)
   s.check(f"[{w}] senza errori JS",not errs, errs[:5])
   c.close()
  b.close()
finally:
 server.kill()
if s.failures: sys.exit(1)
