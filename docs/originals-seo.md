# JHTV SEO — Originals e On Demand

Il generatore `tools/pagine-originals.mjs`, richiamato da `tools/pagine-titoli.mjs`, crea l'indice dell'archivio Originals e le pagine dedicate alle puntate pubbliche. Il modulo Quiz è in `tools/pagine-quiz-originals.mjs`. Il workflow delle pagine pubblica anche la cartella `originals/` e aggiorna la sitemap generale una volta completata la produzione dei file.

Le pagine contengono titolo, descrizione, data, durata, capitoli e fonti pubbliche (quando disponibili), video nativo con controlli e senza autoplay, canonical univoco e dati strutturati coerenti con il contenuto visibile. I link da Home e catalogo utilizzano indirizzi HTML reali. Il player interattivo esistente continua a funzionare sulle URL precedenti.

**Diritti e prima TV:** i titoli Originals già pubblicati con diritti chiari rimandano alle schede canonical `/guarda/`, senza pagine duplicate. Nuove puntate Talk/Quiz richiedono pubblicazione verificata, diritti On Demand e approvazione all'indicizzazione espliciti, prima TV conclusa veramente e file esistente. Le puntate pubbliche legacy del 28/29 dicembre (Talk) e 29 dicembre (Quiz) hanno identificativi e metadati verificati. Non vengono indicizzate puntate in embargo o in preparazione. Nessuna risposta privata o commento Quiz viene copiato; la partecipazione avviene sulla pagina On Demand ufficiale.

I poster dedicati del Talk sono frame reali del titolo estratti dal video già pubblicato, quando ffmpeg è disponibile. Senza poster reale viene omesso il markup VideoObject; rimangono il video visibile e TVEpisode. Le vecchie pagine generate ritirate vengono rimosse; una collisione con una pagina non generata interrompe il processo.

**Verifica QA:** `node tests/originals-seo.test.mjs`, `node tests/quiz-originals-seo.test.mjs`, `node tests/seo-sitemap.test.mjs`. Verifica anche il manifest reale, gli URL canonical e la rimozione dall'indice delle puntate non pubblicate. Google decide autonomamente indicizzazione, posizione e rich results; il risultato può essere verificato tramite Search Console.

Riferimenti: https://developers.google.com/search/docs/appearance/video ; https://developers.google.com/search/docs/appearance/structured-data/video .
