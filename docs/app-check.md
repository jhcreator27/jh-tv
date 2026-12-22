# Anti-spam dei moduli: Firebase App Check (gratuito, senza captcha)

App Check fa sì che il database accetti solo richieste che arrivano dal sito vero (jhtv.eu), non da robot che chiamano Firebase direttamente. Usa reCAPTCHA v3, invisibile: nessun quiz per le persone.

## Attivazione (una volta)
1. **Chiave reCAPTCHA v3**: console Firebase → progetto jhtv-ba214 → **App Check** → App web → **reCAPTCHA v3** → «crea una chiave» (porta a google.com/recaptcha/admin: tipo **v3 basato su punteggio**, domini `jhtv.eu`). Ti dà:
   - **chiave del sito** (pubblica) → va in `js/jhtv-firebase-config.js` (`window.JHTV_APPCHECK_KEY`);
   - **chiave segreta** → incollala solo nella console Firebase, nella schermata di App Check. Mai nel sito.
2. Pubblica il sito con la chiave del sito e lascia passare **2–3 giorni**: in App Check → API → Cloud Firestore guarda le «Richieste verificate». Devono essere quasi tutte verificate.
3. Solo allora tocca **Applica** (Enforce) su Cloud Firestore. Da quel momento le richieste senza App Check vengono rifiutate.

## Da sapere
- Applicare App Check vale per tutto Firestore: moduli Pubblicità e Proponi, account, JH STUDIO, Admin, dirette, promemoria. Per questo si applica solo dopo aver visto che le richieste del sito risultano verificate.
- L'azione GitHub «Promemoria» e i test usano accessi da server o emulatori: non sono toccati da App Check.
- Senza chiave (`JHTV_APPCHECK_KEY = ""`) il sito funziona come prima.
