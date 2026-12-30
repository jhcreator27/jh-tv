#!/usr/bin/env bash
# Aggiorna la versione del service worker e poi esegue la suite di smoke test.
# Su GitHub gira da sola a ogni modifica (azione «Smoke test del sito», .github/workflows/smoke.yml).
# Eseguirla prima di ogni commit.
set -e
cd "$(dirname "$0")/.."
node tools/build-main.js
python3 tools/sw-version.py
node tests/hourly-spot.test.js
node tests/datasaver-fixture.test.js
node tests/ondemand-focus.test.js
node tests/smart-tv-auto.test.js
node tests/seo-brand.test.js
python3 tests/smoke.py
node tests/palinsesto.test.js
node tests/cinema-rotazione.test.js
node tests/rosanero.test.js
node tests/tg-sistema.test.js
node tests/tg-retry.test.js
node tests/talk-sistema.test.js
node tests/talk-embargo.test.js
python3 tests/tg-browser.py
python3 tests/meteo-browser.py
python3 tests/talk-browser.py
node tests/format-pages.test.js
node tests/presepe-premiere.test.js
node tests/quiz-watch-comment.test.js
node tests/quiz-live-ui.test.js
node tests/studio-interactive-ui.test.js
python3 tests/studio-interactive-browser.py
python3 tests/format-pages-browser.py
python3 tests/apex-campagna.py
python3 tests/jhtv-ufficiale.py
python3 tests/jh-associazioni.py
python3 tests/canale-animazione.py
node tests/libreria-script.test.js
node tests/apps-script-prepara.test.js
node tests/main-parti.test.js
node tests/colonne.test.js
python3 tests/regia-catalogo.py
node tests/push.test.mjs
node tests/errori.test.js
node tests/pagine-titoli.test.mjs
node tests/pagine-notizie.test.mjs
node tests/originals-seo.test.mjs
node tests/quiz-originals-seo.test.mjs
node tests/seo-sitemap.test.mjs
node tests/social-lingua.test.mjs
