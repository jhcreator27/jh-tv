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

## Playlist YouTube «JH TV» → palinsesto
Il palinsesto legge la Libreria, non la playlist: un video aggiunto solo su YouTube non va in onda finché non ha la sua riga.
Il collegamento è nello stesso script: menu del foglio **JH TV → Collega la playlist al palinsesto**. La prima volta importa tutto ciò che manca, poi controlla ogni ora.
- La playlist è quella nella scheda Impostazioni («Playlist JH TV (link)»).
- Serve il servizio **YouTube Data API v3** (editor → Servizi → +). Con la pubblicazione automatica lo aggiunge `prepara.js`.
- Stessi controlli e doppioni degli altri inserimenti. Le righe senza link si completano se canale e durata (o titolo) coincidono.
- Va in onda da solo ciò che YouTube segna come concesso in licenza dal titolare (`licensedContent`) o che viene dai canali JH. Il resto entra con Attivo = NO e il motivo nelle Note: si mette SÌ dopo aver controllato.
- Titolo, categoria e fascia sono proposte automatiche: si correggono nel foglio.
- Togliere un video dalla playlist non lo toglie dalla Libreria: per quello c'è Attivo = NO.

## Titoli mandati in chat: stessa logica
Quando un titolo arriva in chat non si scrive più la riga a mano: si leggono le schede Libreria e Richieste diritti e si passa da
`node tools/apps-script/aggiungi.js libreria.json richieste.json '{"title":…,"channel":…,"category":"Mistero, Crime","duration":"1:24:40","url":…}'`.
Usa le stesse funzioni dello script della Regia (`Libreria.gs`): stessi controlli, stessi doppioni (stesso video, o stesso titolo dallo stesso canale), stessa riga.
Facoltativi: `fascia`, `tipo` (es. Originals), `label` (es. «Film giallo» → «Film giallo · da Canale»), `note`, `studio` (es. APEX FRAME), `own`, `creator`.
Se non passa i controlli esce con il motivo e non si scrive nulla. Le categorie devono essere quelle della scheda Categorie.
Senza `fascia` viene scelta dalla categoria principale: Film cristiani → Fede; Documentari, Storia, Guerra e politica → Documentari e report; Animazione, Kids → Ragazzi e giovani; Fantasy, Fantascienza → Film fantasy; il resto → Film.
Richieste diritti: il titolo si aggiunge alla riga del canale ancora «Da inviare»; se la richiesta è già partita o il canale è nuovo, nasce una riga nuova.

## Test
`node tests/libreria-script.test.js` (logica dello script) e `python3 tests/regia-catalogo.py` (modulo della Regia). Entrambi in `tests/run-smoke.sh`.
