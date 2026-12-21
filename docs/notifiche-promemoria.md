# Notifiche dei promemoria (anche a sito chiuso)

Chi tocca «promemoria» su un programma riceve una notifica 5 minuti prima, anche con JH TV chiusa.

## Come funziona
1. Al tocco il browser chiede il permesso per le notifiche (`js/jhtv-push.js`).
2. Il sito salva in Firestore, raccolta `promemoria`, l'indirizzo di consegna del browser, l'orario, il titolo e il canale. Nessun nome o email. Il documento non è leggibile dal sito; si cancella togliendo il promemoria.
3. L'azione GitHub **Promemoria** (`.github/workflows/promemoria.yml`) gira ogni 5 minuti: invia le notifiche in arrivo (`tools/push/invia.mjs`) e cancella i documenti inviati o scaduti da oltre 15 minuti.
4. Il service worker (`sw.js`) mostra la notifica; toccandola si apre il canale in diretta.

GitHub può ritardare le azioni programmate di qualche minuto: la notifica può arrivare a programma appena iniziato, e il testo lo dice («È iniziato da 3 min»).

## Configurazione (una volta sola)
1. Apri **jhtv.eu/tools/chiavi-notifiche.html** e tocca «Crea le chiavi».
   - Chiave privata → GitHub → jh-tv → Settings → Secrets and variables → Actions → **New repository secret** `VAPID_PRIVATE_KEY`.
   - Chiave pubblica → va in `js/jhtv-firebase-config.js` (`window.JHTV_PUSH_KEY`). È pubblica.
   Non rigenerarle: le iscrizioni esistenti smetterebbero di funzionare.
2. Account di servizio per leggere i promemoria: console.cloud.google.com/iam-admin/serviceaccounts?project=jhtv-ba214 → Crea account di servizio `github-promemoria`, ruolo **Utente Cloud Datastore** (Cloud Datastore User) → Chiavi → Aggiungi chiave → JSON. Su GitHub: secret **`FIREBASE_PUSH_ACCOUNT`** = tutto il contenuto del file. Poi cancella il file.
3. Prova: GitHub → Actions → Promemoria → Run workflow. Nel registro: «Promemoria: N inviati…».

Finché le chiavi mancano l'azione si salta con un avviso giallo e i promemoria funzionano come prima (solo a sito aperto).
