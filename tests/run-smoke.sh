#!/usr/bin/env bash
# Aggiorna la versione del service worker e poi esegue la suite di smoke test.
# Eseguirla prima di ogni commit.
set -e
cd "$(dirname "$0")/.."
python3 tools/sw-version.py
python3 tests/smoke.py
node tests/palinsesto.test.js
python3 tests/apex-campagna.py
python3 tests/canale-animazione.py
node tests/libreria-script.test.js
node tests/apps-script-prepara.test.js
python3 tests/regia-catalogo.py
