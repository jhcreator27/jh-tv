# Regia → Libreria (catalogo)

La Libreria (foglio Google «JH TV Regia», scheda Libreria) è il database della piattaforma:
il sito la legge dal vivo per palinsesto automatico, On Demand, canali tematici e Regia.

Il modulo «＋ Aggiungi un video» della Regia scrive nella Libreria tramite un'app web Google
(`tools/apps-script/Libreria.gs`). Ogni scrittura si conferma in una finestra di Google
con il proprio account: nessuna password o chiave sta nel sito.

## Cosa fa
- **Aggiungi**: controlla i duplicati (stesso video YouTube, oppure stesso titolo dallo stesso canale), poi aggiunge la riga con Attivo = SI e la data di oggi. Le colonne si trovano per nome.
- **Contenuti di terzi**: Diritti = «Da verificare» e una riga in «Richieste diritti» con Stato «Da inviare». Con «Produzione propria»: Diritti = «Proprio».
- **Modifica**: aggiorna titolo, canale, categoria, durata e link; le altre colonne (Trama, Cast, Anno…) restano.
- **Rimuovi**: Attivo = NO. La riga non viene mai cancellata; «Riattiva» la rimette in onda.
- On Demand e Regia vedono il cambio al prossimo aggiornamento del foglio (di solito pochi minuti); il palinsesto automatico lo usa dal giorno successivo.

## Attivazione (una sola volta)
1. Apri il foglio «JH TV Regia» → Estensioni → Apps Script.
2. Crea un file `Libreria.gs` e incolla il contenuto di `tools/apps-script/Libreria.gs`.
3. Distribuisci → Nuova distribuzione → tipo «App web». Esegui come: **Me**. Chi ha accesso: **Solo io**.
4. Autorizza l'accesso al foglio e copia l'indirizzo che finisce con `/exec`.
5. Incollalo in `regia.html` nel campo `<meta name="jhtv-libreria-app-url" content="…">`.

Senza indirizzo il modulo continua a salvare solo bozze nel browser.

Aggiornamenti successivi dello script: automatici a ogni modifica di `tools/apps-script/Libreria.gs`, stesso indirizzo `/exec` (vedi `docs/pubblicazione-automatica.md`).

## Test
`node tests/libreria-script.test.js` (logica dello script) e `python3 tests/regia-catalogo.py` (modulo della Regia). Entrambi in `tests/run-smoke.sh`.
