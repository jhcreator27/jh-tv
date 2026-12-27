# JH NEWS · sistema informativo JHTV

Orari Europe/Rome. JH TV generalista: 07:00–09:00 TG Mattina, 12:30 TG Giorno
(3 min), 20:00 TG Sera (3 min), 23:00 TG Riepilogo (5 min). Le finestre sono
fisse, includono eventuali titoli/servizi grafici di completamento. Il
palinsesto dei film usa un orologio virtuale: si congela durante il TG e il
player riprende dalla posizione calcolata della porzione interrotta. I titoli
successivi slittano; quelli ritardati oltre mezzanotte vengono recuperati nella notte successiva
prima del TG Mattina, senza duplicare la rotazione. Le dirette esterne restano all'orario reale, e un TG ha
precedenza quando c'è sovrapposizione. Gli altri canali non cambiano.
JH NEWS: 96 finestre consecutive di 15 minuti; il contenuto è la più recente
edizione video del giorno e la rotazione dei servizi grafici verificati
della Regia. Nessun programma generico o playlist-film sul canale news.

La redazione legge e verifica le notizie pubblicate in Regia, con priorità
Palermo/Sicilia. Per le nuove rubriche si può usare la forma
`Palermo · Cronaca`, `Sicilia · Ambiente`, `Italia · Scienza`,
`Europa · Economia`, `Mondo · Attualità`: l'articolo compare in entrambe
le sezioni, senza duplicare la riga. `EDIZIONE STRAORDINARIA` nella rubrica
marca un aggiornamento straordinario verificato.

Produzione video esterna: Google Vids, voce maschile Moren, conduttore
virtuale con studio nero/oro, no musica protetta né end card Google,
verifica audio/video e fonti prima dell'esportazione. Il file MP4 e il
manifesto pubblico `media/tg/editions.json` sono il contratto di messa in
onda. Nessun file privato, bozza o link non verificato va pubblicato.
Preparare il commit atomico via `tools/tg-pubblica.py`, vedi --help;
verificare la distribuzione dal dominio (HTTP 200 e Content-Type video/mp4).
In caso di errore di rete o nessuna edizione valida la diretta passa alle
notizie grafiche verificate; non finge di avere un video né ripropone uno
del giorno precedente. La routine mantiene solo il media del giorno sul
sito e pulisce le vecchie edizioni dal tree corrente, non cancella le
notizie o le revisioni di Git. In Git la cronologia binaria continua a
occupare spazio: evitare video grandi, valutare storage dedicato per
l'archiviazione/trasmissione a lungo termine.

Il player legge il manifesto ogni minuto. Il servizio non è una messa in
onda garantita al secondo in assenza di rete: la riproduzione è nel
browser e la pubblicazione/produzione dipende dalle verifiche e dalle
disponibilità di Google Vids. Non cambiare permessi, credenziali o regole
Firebase per questo flusso.

Test: `node tests/tg-sistema.test.js`, `python3 tests/tg-browser.py`
(con Chromium disponibile) e suite del progetto.
