# Pubblicazione automatica: regole Firebase e script della Regia

Niente più copia e incolla. A ogni aggiornamento su `main`:

| Cosa cambia | Azione GitHub | Cosa fa |
|---|---|---|
| `firebase/firestore.rules`, `firebase/firestore.indexes.json` (e le pagine account) | «Regole Firebase e prova account» | prova le regole e l'account completo; **solo se tutto passa** pubblica regole e indici sul progetto `jhtv-ba214` |
| `tools/apps-script/Libreria.gs` | «Script della Regia (Libreria)» | prova lo script, scarica il progetto Apps Script, sostituisce la Libreria, pubblica una nuova versione **sullo stesso link** della web app |

Finché le chiavi non sono configurate le prove girano lo stesso e la pubblicazione viene saltata con un avviso giallo: nulla si rompe.

Lo script della Regia:
- toglie le vecchie copie della Libreria incollate a mano (anche se il file si chiama `Codice.gs`) e lascia intatti gli altri file del progetto;
- se trova un altro file con funzioni dallo stesso nome (es. un'altra `doGet`) si ferma senza toccare niente e lo scrive nel registro dell'azione.

## Configurazione (una volta sola)

Tutto si inserisce in GitHub → repository `jh-tv` → **Settings → Secrets and variables → Actions**.

### 1. Firebase: chiave di servizio (`FIREBASE_SERVICE_ACCOUNT`)
1. Apri [console.cloud.google.com/iam-admin/serviceaccounts?project=jhtv-ba214](https://console.cloud.google.com/iam-admin/serviceaccounts?project=jhtv-ba214) → **Crea account di servizio**, nome `github-pubblica-regole`.
2. Ruoli (solo questi, così la chiave non può leggere i dati degli utenti):
   - **Amministratore regole Firebase** (Firebase Rules Admin)
   - **Amministratore indici Cloud Datastore** (Cloud Datastore Index Admin)
   - **Consumer utilizzo servizi** (Service Usage Consumer)
3. Apri l'account → **Chiavi → Aggiungi chiave → JSON**: si scarica un file.
4. In GitHub: **Secrets → New repository secret**, nome `FIREBASE_SERVICE_ACCOUNT`, valore = tutto il contenuto del file. Poi cancella il file dal telefono o dal computer.

### 2. Script della Regia
1. Attiva l'API: [script.google.com/home/usersettings](https://script.google.com/home/usersettings) → «API Google Apps Script» su **On**.
2. ID dello script: foglio «JH TV Regia» → Estensioni → Apps Script → ⚙️ Impostazioni progetto → **ID script**. In GitHub: **Variables → New repository variable**, nome `APPS_SCRIPT_ID`.
3. Accesso (serve un computer con Node.js, una volta sola): nel terminale `npx @google/clasp@3 login`, accedi con l'account proprietario del foglio. Si crea il file `.clasprc.json` nella tua cartella utente (Windows: `C:\Users\<nome>\.clasprc.json`). In GitHub: **Secrets → New repository secret**, nome `CLASPRC_JSON`, valore = tutto il contenuto del file.

Le Apps Script non accettano chiavi di servizio, per questo serve l'accesso del tuo account. Per revocarlo: [myaccount.google.com/permissions](https://myaccount.google.com/permissions) → «clasp» → Rimuovi accesso.

### 3. Prova
GitHub → **Actions** → scegli l'azione → **Run workflow**. Nel registro, alla fine:
- Firebase: `Deploy complete!`
- Regia: `Pronto: Libreria aggiornata` e poi l'ID della pubblicazione aggiornata.

## Se qualcosa va storto
- **Permission denied / 403** (Firebase): manca uno dei tre ruoli. Il registro dice quale permesso.
- **User has not enabled the Apps Script API**: punto 2.1.
- **invalid_grant** (Regia): l'accesso è stato revocato o la password cambiata. Rifai il punto 2.3 e aggiorna il segreto.
- **contiene già doGet…**: nel progetto Apps Script c'è un altro script con funzioni dallo stesso nome. Rinominale o spostale, poi rilancia.

Mai incollare le chiavi in un file del repository: solo nei Secrets.
