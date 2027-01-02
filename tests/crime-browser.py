"""Esercita il settimo canale senza rete e senza video di terzi."""
import smoke as s
import subprocess, sys, time, os
from datetime import datetime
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
   page.locator("#jhtv").get_by_text("Griglia",exact=True).click();page.wait_for_timeout(400)
   s.check(f"[{w}] settima riga",page.locator("#erow7 .eb").count()>3)
   s.check(f"[{w}] solo titoli autorizzati","Inchiesta autorizzata" in page.locator("#erow7").text_content() and "Inchiesta non verificata" not in page.locator("#erow7").text_content())
   page.goto(f"http://localhost:{s.PORT}/index.html?ch=crime#top",wait_until="domcontentloaded")
   page.wait_for_timeout(1500)
   if page.locator("#tv [data-go]").count():page.locator("#tv [data-go]").first.click()
   page.wait_for_selector("#tv .idn",timeout=10000)
   s.check(f"[{w}] schermata attesa senza YouTube", "programmazione in avvio" in page.locator("#tv .idn").inner_text().lower() and not page.locator("#ytp").count())
   page.keyboard.press("6");page.wait_for_timeout(800)
   s.check(f"[{w}] zapping: ritorno a Commedia", "ch=commedia" in page.url and "ch-commedia" in page.evaluate("document.documentElement.className"))
   s.check(f"[{w}] senza errori JS",not errs, errs[:5])
   c.close()
  b.close()
finally:
 server.kill()
if s.failures: sys.exit(1)
