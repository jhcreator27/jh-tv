# JH NEWS · il quotidiano online di JH TV

- **Portale**: `news.html` (identità propria: carta chiara, titoli con grazie, nero/oro, rosso per diretta e ultim'ora). Codice `js/jhnews.js`, stile `css/jhnews.css`, parti comuni `js/jhnews-comune.js`.
- **Pagine** (nell'indirizzo): prima pagina `news.html` · sezione `#sezione/palermo` · articolo `#articolo/ID` · ricerca `#cerca/parole` · `#archivio` · `#video` · `#diretta`.
- **Sezioni**: Palermo, Sicilia, Italia, Europa, Mondo, Politica, Economia, Cronaca, Sport, Cultura, Tecnologia, Spettacolo.
- **Ultim'ora**: articoli con «Ultim'ora» nelle ultime 24 ore, nella striscia rossa; tutto si aggiorna in tempo reale (Firestore onSnapshot).
- **Diretta**: il televisore di JH TV sul canale JH NEWS dentro la pagina (`index.html?ch=news&embed=1#diretta`, modalità che mostra solo il player).
- **Video notizie**: articoli con un video YouTube.
- **Pubblicità**: spazi `top`, `mid`, `side`. Banner venduti in `js/jhtv-firebase-config.js` (`window.JHNEWS_ADS`); senza banner compare l'invito verso la pagina Pubblicità di JH TV. Contenuti sponsorizzati: campo «Sponsorizzato da» nell'articolo (etichetta ben visibile).
- **Redazione**: `redazione.html` (`js/jhnews-redazione.js`): nuovo articolo, modifica, anteprima, bozza, pubblica, ritira, elimina. Accesso: admin e chi ha «Redattore JH NEWS» (Admin → Account).
- **Dati**: Firestore `articoli` (regole: il pubblico legge solo `stato == "pubblicato"`; scrive solo la redazione). Il portale legge gli ultimi 500 pubblicati.
- **Condivisione**: ogni notizia ha una pagina pubblica `jhtv.eu/notizie/<id>.html` con titolo, foto e testo (`tools/pagine-notizie.mjs`, azione GitHub «Pagine dei titoli», ogni ora dalle 7 a mezzanotte). Finché la pagina non è pronta, `404.html` porta all'articolo nel portale. Per le notizie della Regia l'id nasce dal titolo: cambiare il titolo cambia il link.
- **Testo della Regia**: riga vuota = nuovo paragrafo; righe con `- ` = elenco; righe con `|` = tabella; `## ` = sottotitolo; `> ` = citazione.
- **Menu**: mostra solo le sezioni con almeno una notizia; tutte restano nel piè di pagina.
