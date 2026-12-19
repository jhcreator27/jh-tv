# Account JH TV, JH STUDIO e pannello Admin (Firebase)

Tutto è già nel sito ma resta **spento** finché `js/jhtv-firebase-config.js` contiene `null`.

## Cosa c'è
- **Account personale** (accesso con Google, dal Profilo): lista e cronologia sincronizzate tra dispositivi, «mi piace» e commenti sui video dei creator, richiesta per diventare Creator.
- **Account Creator** (dopo l'approvazione): **JH STUDIO** (`jhstudio.html`) per canale (logo, copertina, descrizione, informazioni), video aggiunti con il **link YouTube** (titolo, descrizione, categorie; la miniatura è quella di YouTube), programmazione dell'uscita, stato di pubblicazione, statistiche, gestione dei commenti.
- **Admin** (`admin.html`): richieste Creator, moderazione dei video (ogni video passa da qui prima di uscire), canali, account, ruoli e sospensioni.
- **Pagine pubbliche** (`canale.html?c=…`, `canale.html?v=…`) e fila «Dai creator di JH TV» nell'On Demand.

## Sicurezza
I permessi stanno nelle regole `firebase/firestore.rules`, non nell'interfaccia. Ogni video ha come nome il proprio ID YouTube: lo stesso video non entra due volte.
Sono provati a ogni modifica dall'azione GitHub «Regole Firebase e prova account»: 22 test delle regole
e una prova completa nel browser con gli emulatori (dalla richiesta Creator alla sospensione).

## Attivazione (una volta, circa 15 minuti)
1. Vai su console.firebase.google.com → **Aggiungi progetto** (es. `jhtv`).
2. **Authentication** → Inizia → metodo **Google** → Attiva. In *Impostazioni → Domini autorizzati* aggiungi `jhtv.eu`.
3. **Firestore Database** → Crea database (modalità produzione, regione `europe-west`).
4. Pubblica regole e indici: con Firebase CLI dalla cartella `firebase/`: `npx firebase deploy --only firestore --project <id>`
   (oppure copia `firestore.rules` nella scheda *Regole* della console e crea gli indici di `firestore.indexes.json`).
   Dopo la prima volta si pubblicano da soli a ogni modifica, se le prove passano: vedi `docs/pubblicazione-automatica.md`.
   Non serve Storage né il piano Blaze: basta il piano gratuito Spark.
5. **Impostazioni progetto → Le tue app → Web** → registra l'app e copia l'oggetto `firebaseConfig`.
6. Incollalo in `js/jhtv-firebase-config.js`: `window.JHTV_FIREBASE = { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", appId: "..." };`
7. Primo amministratore: accedi una volta su jhtv.eu, poi in Firestore crea il documento `roles/<il tuo UID>` con `role: "admin"` e `suspended: false` (l'UID è in Authentication → Utenti).

## Limiti noti
- Le visualizzazioni sono contate una volta per sessione del browser: indicative, non certificate.
- Eliminazione dell'account da parte dell'utente: oggi va chiesta alla redazione (i dati personali si cancellano dalla console).
- I video restano su YouTube: devono essere pubblici o non in elenco, con l'incorporamento consentito.
- Logo e copertina del canale sono link https a immagini già online.
