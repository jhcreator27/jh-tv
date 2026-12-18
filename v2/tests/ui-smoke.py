"""Browser smoke test (requires Playwright + Chromium), no remote dependencies."""
import os, subprocess, tempfile, time, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as d:
    env=dict(os.environ,JHTV_DB=str(Path(d)/'db.sqlite'),PORT='39872')
    csv=Path(d)/'lib.csv'
    csv.write_text('Titolo,link,Attivo,Diritti,Tipo,Categorie\nFilm di prova,ABCDEFGHIJK,SI,Propri,Normal,Avventura\n',encoding='utf-8')
    subprocess.run(['node','v2/server/import.mjs',str(csv)],cwd=ROOT,env=env,check=True)
    proc=subprocess.Popen(['node','v2/server/main.mjs'],cwd=ROOT,env=env)
    try:
        time.sleep(0.7)
        with sync_playwright() as p:
            b=p.chromium.launch(headless=True,executable_path=shutil.which("chromium") or None)
            page=b.new_page(viewport={'width':1440,'height':900})
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.route('https://i.ytimg.com/**',lambda route: route.fulfill(status=200,content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="#303036"/></svg>'))
            page.goto('http://localhost:39872/v2/')
            page.get_by_text('Catalogo collegato al database JHTV.').wait_for()
            page.locator('nav').get_by_text('On Demand').click()
            page.get_by_role('button',name='Aggiungi alla lista: Film di prova').click()
            page.get_by_role('link',name='La mia lista').click()
            page.get_by_text('Film di prova').wait_for()
            page.get_by_role('button',name='Area personale').click()
            page.get_by_role('button',name='Crea un account').click()
            page.get_by_label('Email').fill('browser@example.com')
            page.get_by_label('Password').fill('ExamplePassword123')
            page.get_by_role('button',name='Registrati').click()
            page.get_by_text('browser@example.com').wait_for()
            page.get_by_role('button',name='Chiudi').click()
            page.locator('nav').get_by_text('On Demand').click()
            page.get_by_role('button',name='Aggiungi alla lista: Film di prova').click()
            page.get_by_role('link',name='La mia lista').click()
            page.get_by_text('Film di prova').wait_for()
            page.reload()
            page.get_by_text('Film di prova').wait_for()
            page.locator('nav').get_by_text('Diretta TV').click()
            assert page.locator('.channel').count()==4
            page.set_viewport_size({'width':390,'height':844})
            page.locator('nav').get_by_text('Home').click()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert not errors, errors
            if os.environ.get('JHTV_SCREENSHOT'): page.screenshot(path=os.environ['JHTV_SCREENSHOT'],full_page=True)
            b.close()
            print('UI smoke: OK (desktop, mobile, navigazione, autentica, preferiti persistenti)')
    finally:
        proc.terminate();proc.wait()
