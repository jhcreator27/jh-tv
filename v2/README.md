# JHTV 2.0 — prima versione di sviluppo

Anteprima separata in `/v2/`. Il sito attuale al livello principale rimane operativo e non viene sostituito. Le pagine Diretta, Guida TV, News, Originals e le schede video già esistenti sono raggiungibili dai link della nuova interfaccia. Non è ancora un nuovo player o flusso televisivo centralizzato.

## Avvio in locale

Richiede Node.js 24 o superiore (nessuna dipendenza npm esterna).

```sh
cd v2
npm test
npm start
```

Aprire http://localhost:3000/v2/. Database SQLite persistente in `v2/data/jhtv.sqlite`, escluso da Git. È una base autonoma a basso costo; PostgreSQL e NestJS restano possibili passi di produzione, non sono inclusi in questo rilascio.

## Migrazione dei dati

Esportare **soltanto** la scheda pubblica Libreria di JHTV in CSV. Dal repository:

```sh
node v2/server/import.mjs /percorso/libreria.csv
```

Sono richieste le intestazioni Titolo, link, Attivo, Diritti. Vengono accettati contenuti esplicitamente attivi e con indicazione di diritti compatibile; i casi bloccati, solo TV, non autorizzati, scaduti o da verificare vengono esclusi. La regola è solo un filtro prudenziale, non una verifica legale dei diritti. L'importazione sostituisce logicamente il catalogo attivo in una transazione; non elimina i preferiti. Prima di importare eseguire un backup del database. Nel frontend statico, se il backend non è raggiungibile, viene tentata la lettura della libreria pubblica; non vengono inventati contenuti.

Per importare programmi già verificati, usare:

```sh
node v2/server/schedule-import.mjs /percorso/palinsesto.json
```

Formato: array di oggetti con `channel_id` (jhtv, azione, news, avventura), `video_id` (presente nel catalogo), `starts_at` e `ends_at` in ISO 8601 con offset o Z. Rifiuta sovrapposizioni e video non attivi. Non genera automaticamente il palinsesto, che rimane gestito dal sito attuale.

## API

- GET /v2/api/health, catalog, channels, schedule, me
- POST /v2/api/register, login, logout
- GET /v2/api/favorites
- PUT/DELETE /v2/api/favorites/:videoId

Autenticazione mediante password scrypt e sessione persistente, token casuale conservato in forma hash, cookie HttpOnly/SameSite Strict e scadenza. Le richieste di modifica richiedono l'origine configurata. Preferiti locali senza account; preferiti nel database con login.

## Produzione: non ancora autorizzata

Il server è pensato per sviluppo e staging: non esporre direttamente al pubblico senza HTTPS, backup e ripristino verificati, verifica email, recupero password, limiti distribuiti, audit di sicurezza, gestione privacy e moderazione. In modalità NODE_ENV=production la registrazione è disabilitata salvo JHTV_REGISTRATION=true e JHTV_ORIGIN deve essere HTTPS. Configurare anche PORT, HOST, JHTV_DB. Non inserire mai file del database o credenziali nel repository.

Il backend richiede un servizio Node persistente: GitHub Pages/hosting statico non possono eseguirlo. Non è stato eseguito alcun deploy. Per la prossima fase: hosting backend, migrazione Libreria reale, migrazione e test del motore TV, player, CMS editoriale, gestione diritti, analytics, integrazione pubblicità e account.
