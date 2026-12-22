# Dirette dei creator

- **Chi**: solo i creator approvati (ruolo creator o admin), dalla scheda **Diretta** di JH STUDIO.
- **Il video**: la diretta YouTube del creator (pubblica o non in elenco, con incorporamento attivo). JH TV non ospita video: mostra il lettore ufficiale.
- **Avvio**: titolo + link → documento Firestore `lives/{uid}` (nome e logo dal canale). In Diretta TV compare il canale temporaneo «In diretta dai creator» con LIVE (`js/jhtv-live-list.js`); chi lo tocca apre `live.html?c=uid` con video e chat.
- **Durante**: lo studio conferma ogni minuto (`beat`). Il creator può cambiare il titolo e moderare la chat. Chi ha un account Google scrive in chat (`lives/{uid}/chat`, max 300 caratteri, uno ogni 3 secondi).
- **Fine**: «Termina la diretta» cancella il documento → il canale sparisce subito. Se lo studio viene chiuso o perde la connessione, il canale sparisce da solo dopo 3 minuti senza conferma; il documento rimasto si cancella alla prossima apertura della scheda Diretta.
- Regole: `firebase/firestore.rules` (`match /lives`). Test: `firebase/tests/rules.test.mjs` e `firebase/tests/e2e.mjs`.
