# Diretta Rosanero
Canale grafico autonomo dedicato alla prima squadra maschile del Palermo FC. Non altera i palinsesti di JH TV o JH NEWS. Il collegamento nella lista Diretta TV si mostra 15 minuti prima del calcio d'inizio o mentre lo stato del feed è live, e si nasconde al termine o in caso di rinvio. La pagina diretta rimane consultabile fuori onda per vedere il prossimo appuntamento.

Il feed pubblico documentato SportScore viene interrogato dal browser, senza chiavi e con attribuzione visibile. Si controlla il calendario giornaliero e, nel canale, il dettaglio partita; l'intervallo in diretta è di circa un minuto. Non viene stimato il minuto di gioco: si espone quello restituito dal feed. Non si caricano loghi, foto, video, audio, quote o telecronache di terzi. I messaggi di cronaca sono generati dai soli eventi strutturati forniti dal feed; assenza di dati non equivale a zero eventi. Se la rete cade, il canale segnala dati non aggiornati.

Fonti: https://sportscore.com/developers/football-api/ e https://sportscore.com/developers/terms/. Il livello gratuito non garantisce continuità del servizio; l'attribuzione resta obbligatoria. La pagina è indipendente e non affiliata al club.

L'audio usa sintesi vocale del dispositivo e richiede una voce italiana maschile riconosciuta e attivazione volontaria dall'utente. Se non presente, resta la cronaca scritta; non si sceglie in automatico una voce femminile. Nessuna trasmissione di immagini della partita.

Test: `node tests/rosanero.test.js`. Prima pubblicazione: API verificata sul calendario Modena–Palermo del 27/12/2026, ore 12:30 italiane; rendering desktop e smartphone testato con dati simulati, collegamento temporaneo e scomparsa alla fine verificati in browser. Verifica effettiva in gara ancora da svolgere.
