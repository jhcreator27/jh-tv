# Speciale 2026 — integrazione privata, priva di media

Nessun file video o manifest di messa in onda viene pubblicato con questo patch. Il bootstrap distribuito è `null`, quindi non crea alcuna voce di palinsesto. La release resta inattiva se manca il manifest o se anche uno dei veri MP4 non supera la verifica preventiva. Dopo una release valida, un MP4 che diventa indisponibile durante la trasmissione produce un cartello di errore nel suo slot; non si torna al cinema a metà Speciale. Non abilita commenti, On Demand o YouTube.

## Collocazione esatta, ora italiana

- 31 dicembre, canale generalista: Presepe 21:00, contenuto 1674 s; riserva protetta fino 21:28:09 (15 s tecnici). Se il Presepe non è validato e realmente in palinsesto alle 21, lo Speciale non viene inserito.
- 21:28:09 – 23:59:50: **9101 s** di budget per file sequenziali e margini. Ogni file dura `ceil(durationMs/1000)` secondi di contenuto; fra file 2 s tecnici, ultimo file 14 s + eventuale residuo massimo 15 s. Per 5 file la somma delle durate intere deve essere compresa fra 9064 e 9079 s; per 4 fra 9066 e 9081 s. Master QC confermati (durate ms): 1831816 / 2449277 / 2499957 / 2298855, totale effettivo 9079.905 s, ceil 9081 s. Start dei quattro blocchi: 21:28:09, 21:58:43, 22:39:35, 23:21:17; chiusura 23:59:50. La riserva finale è 14 s, non un taglio. Protezione Presepe 15 s invariata. Non tagliare audio/video per rientrare; sostituire o togliere/aggiungere solo segmenti editoriali completi e ricontrollare tutti i file. Il residuo breve è una grafica di attesa/finale, non una replica o una dichiarazione falsa di contenuto.
- 23:59:50 – 00:00: conto alla rovescia autentico esistente. Slot dedicato di 10 s evita avviare un film a -10. Il normale player Capodanno continua a gestire la festa; fallback mostra il conteggio in secondi calcolato dall'ora reale.
- Soltanto su JH TV generalista vengono sospesi i TG replica in sovrapposizione e TG Riepilogo 23:00 + Talk 23:05, quando lo Speciale ha manifest valido e non confligge con quiz/dirette esterne. Gli altri canali e le quattro edizioni negli altri giorni restano invariati. Film congelati nel motore già esistente e ripresi all'offset esatto nella notte. Nessuna autorizzazione a tagliare o sovrascrivere una diretta esterna o il quiz. Se lo spostamento preserale di La Sfida non è stato integrato e il quiz collide, lo Speciale resta inattivo.

## Manifest da preparare soltanto con master effettivi

File `media/speciale2026/episodes.json`. Prima pubblicare/verificare i blocchi video su percorso esatto; poi pubblicare il manifest. Diritti e approvazione devono essere veri, ciascun `verifiedAt` e `sha256` derivati dal QC reale. La pipeline pubblica in ordine. JSON schematico (segnaposto NON sono un manifest valido):

```json
{
  "version": 1,
  "id": "speciale-2026",
  "date": "2026-12-31",
  "status": "published",
  "rightsLinear": true,
  "assetPreflight": {"method": "HEAD+Range", "checkedAt": "<ISO UTC dopo verifica di tutti i file>", "count": "<numero intero di file>"},
  "updatedAt": "<ISO UTC>",
  "publishedAt": "<ISO UTC>",
  "approvedAt": "<ISO UTC>",
  "verifiedAt": "<ISO UTC>",
  "startAt": "2026-12-31T20:28:09Z",
  "endAt": "2026-12-31T22:59:50Z",
  "chapters": [
    {
      "id": "sp2026-01",
      "title": "<titolo blocco reale>",
      "url": "media/speciale2026/sp2026-01.mp4",
      "durationMs": "<intero da ffprobe>",
      "bytes": "<intero reale <= 80000000>",
      "sha256": "<64 cifre esadecimali effettive>",
      "verifiedAt": "<ISO UTC>",
      "rightsLinear": true
    }
  ]
}
```

IDs consecutivi `sp2026-01` ...; durata effettiva non inventata e arrotondata per eccesso solo nell'orario; hash distinti e file ciascuno ≤80 MB (80.000.000 byte; rispettare anche limiti di trasferimento più restrittivi). Nessuna ripetizione del master. I blocchi possono includere capitoli editoriali e promo legittimi al loro interno. Non aggiungere URL esterni. `updatedAt` e `publishedAt` devono essere attuali e non futuri; non pubblicare durante lo special già in corso.

Il generatore di **release** `tools/speciale2026-bootstrap.mjs` verifica localmente codec H264 720p25/AAC 48k stereo, SHA256, bytes e durata; poi HEAD di ogni file realmente disponibile al pubblico e Range 206 esatto con primi 64 byte uguali al file locale. Se un solo controllo fallisce, non crea manifest o bootstrap. Usa il manifest Presepe già pubblicato/verificato. Non scarica integralmente i file remoti e non carica nulla. L'operatore deve anche verificare il trasferimento integrale e la decodifica/sincronia e QA editoriale reale; HEAD/Range parziale non dimostra l'intero SHA remoto.

Il sito carica `js/jhtv-speciale2026-bootstrap.js` **prima** del bundle principale; nella release con file verificati include lo snapshot immutabile Speciale e solo la riga reale Presepe (il manifest completo del documentario continua a caricarsi normalmente). Nessuna attesa HEAD sui dispositivi, nessun accesso a GitHub raw con snapshot valido. Fallback senza snapshot: GET locale breve 2.2 s, raw solo se necessario, GET Presepe locale breve se non ancora nota. Durante l'incertezza a Speciale già in orario solo cartello neutro di aggiornamento del palinsesto, senza fingere programma; se manifest assente/non valido resta programmazione ordinaria, non si attiva tardivamente dopo un esito negativo. Quando lo Speciale inizia, congelare la scelta e non ricalcolare le sue finestre per aggiornamenti concorrenti. Il service worker non intercetta HEAD, MP4, Range o JSON; cache bust dell'HTML/script è esplicito tramite generatore sw-version.

Il player verifica durata reale dei blocchi entro 0.4 s del dichiarato e avvia il solo MP4 nativo; se mancante/corrotto, cartello di errore nel proprio slot, poi il prossimo blocco valido, mai ripetizione o film di rimpiazzo. Pre-carica unicamente il prossimo blocco (`preload=metadata`, auto soltanto negli ultimi 20 s quando non è in modalità risparmio dati); riutilizza il video pronto. Questa soluzione riduce gli stacchi, non garantisce assenza di stall su ogni rete e hardware. Se un blocco non supera osservazione effettiva, non segnalarlo come trasmesso interamente.

## QA e rilascio

1. `node tests/speciale2026-bootstrap.test.mjs`: preflight completo, 404/Range ignorato e byte errati fail-closed, bootstrap senza rete, fallback rapido, ingresso a metà e congelamento. `node tests/speciale2026.test.js`: manifest, budget, 80MB, hash, HEAD, fallimenti, palinsesto reale da fixture Libreria, 5 altri canali, 31/12 e 1/1, TG23, quiz/Talk, continuità film, native player (mock media events), preload successivo, countdown. `node tests/presepe-premiere.test.js` e `node tests/talk-recovery-buffer.test.js`: regressioni principali. `bash tests/run-smoke.sh`/CI browser completa, dopo integrare l'eventuale PR preserale del quiz e rigenerare `node tools/build-main.js; python3 tools/sw-version.py`.
2. Verificare su copie autorizzate di tutti i master: codec H.264 / AAC, MP4 compatibile browser/TV, dimensioni, bytes, durata, SHA256, decodifica integrale, raccordi, niente parole/video tagliati o duplicati, spot coerenti; nessuna chiave/bozza su GitHub. Caricare i soli MP4 verificati (nessun manifest ancora), attendere disponibilità reale sul sito, rinominare i file locali `sp2026-01.mp4` ecc. e costruire un draft con i valori effettivi. Eseguire, in checkout isolato, senza pubblicare:

```sh
node tools/speciale2026-bootstrap.mjs --draft /percorso/bozza-effettiva.json \
  --formats media/formats/episodes.json --assets-dir /percorso/master-nominati \
  --manifest-out media/speciale2026/episodes.json \
  --bootstrap-out js/jhtv-speciale2026-bootstrap.js --base https://jhtv.eu/
node tools/build-main.js
python3 tools/sw-version.py
node tests/speciale2026-bootstrap.test.mjs
node tests/speciale2026.test.js
```

Il timestamp finale `publishedAt`/`updatedAt` e `assetPreflight.checkedAt` viene impostato solo dopo il completamento QA remoto; il generatore non inventa `approvedAt`, `verifiedAt` o metadata di ogni MP4. Se l'URL CDN non è pronto o l'ora è già oltre la prima TV, si ferma (niente release).
3. Verificare browser desktop e mobile su branch preview con `Range` (206), seek, transizioni reali tra file al secondo, nessuna pausa anomala/avvio prematuro, logo, audio e countdown. Prova cambio canale e ritorno non fa scattare overlay, TG23 resta su News. Verificare la coda film sul 1 gennaio e l'archivio Presepe separato. Non cambiare gates utente/Firebase/quiz commenti.
4. Coordinare release con PR preserale, non unire su main se CI non verde o manca parte del master. Prima della pubblicazione confermare l'intero manifesto a partire dagli asset reali. Se qualcosa non è disponibile o verificato, lasciare il normale palinsesto. Nessun servizio a pagamento. Nessuna attivazione automatica On Demand né conferma di prima TV sulla sola base dell'orario.
