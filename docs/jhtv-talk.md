# JH TALK SHOW — pubblicazione e palinsesto

- Una puntata originale per data italiana. Durata effettiva del file: da 1800 a 3600 secondi (consigliati 30–40 minuti). Pubblicazione pianificata prima delle 07:30.
- In JH TV: 07:30, 12:33, 20:03, 23:05, dopo le finestre principali TG; il Talk ha precedenza sulle repliche ogni mezz'ora, mai sui quattro TG principali. Il mattino resta informativo fino alle 09:00 quando il Talk finisce. I film ripartono all'offset previsto; una puntata che incrocia mezzanotte continua senza essere replay del giorno seguente. JH NEWS: 21:00, una sola trasmissione.
- Se la puntata non è disponibile o non pubblicata prima dell'orario, quel passaggio non viene inserito: nessun replay sostitutivo, nessuna riscrittura retroattiva. Quando un video pubblicato risulta inaccessibile, viene mostrato un messaggio onesto fino al termine della finestra.
- Archivio On Demand: /talk.html; il file va conservato sul server o in media/talk e non è soggetto alla pulizia giornaliera di media/tg.
- Prima della pubblicazione verificare voce, durata esatta, assenza watermark e accessibilità del file HTTPS/direct MP4, con supporto Range per seek; verificare che playback arrivi alla fine. Non inserire URL di pagina/Drive privato né filename fittizi.
- Aggiornare solo media/talk/episodes.json dopo upload, verifica pubblica e controllo diritti/fonti. Non sostituire una puntata già trasmessa e non ripubblicare retroattivamente; mantenere gli episodi precedenti. Manifest version 1:

```json
{
  "version": 1,
  "updatedAt": "2026-12-28T03:30:00Z",
  "episodes": [
    {
      "id": "2026-12-28-quotidiano",
      "date": "2026-12-28",
      "title": "Titolo della puntata",
      "description": "Sommario",
      "duration": 2137,
      "status": "published",
      "url": "https://jhtv.eu/talk-archive/2026-12-28-quotidiano.mp4",
      "verifiedAt": "2026-12-28T03:29:00Z",
      "publishedAt": "2026-12-28T03:30:00Z",
      "sources": [{"title":"Ente / fonte verificata","url":"https://www.example.org/"}]
    }
  ]
}
```

URL ammessi: media/talk/<data>-<nome>.mp4 (relativo), https://jhtv.eu/media/talk/...mp4, https://jhtv.eu/talk-archive/...mp4. Il manifesto non contiene file video, credenziali o dati personali. I timestamp UTC sono utilizzati per stabilire se una puntata era disponibile prima della fascia in ora italiana.

## Pagina del programma (`talk.html`) e capitoli
- Pagina: `talk.html` + `js/jhtv-talk-pagina.js` + `css/jhtv-talk-pagina.css`. I dati e la validazione restano in `js/jhtv-talk.js`, usato anche dal player della diretta.
- Ogni puntata può avere `"chapters": [{"t": 5, "title": "Palermo: servizi e fiducia"}, …]`: `t` in secondi interi, crescenti, dentro la durata. Danno l'elenco «I temi della puntata», la ricerca dei temi e i link a un punto preciso (`talk.html#ID&t=484`).
- `tools/talk-render.py` li calcola da solo dai temi dei turni e li stampa alla fine (`chapters` nel JSON): **copiarli nel manifesto quando si pubblica la puntata**. Senza capitoli la pagina funziona lo stesso, ma senza elenco dei temi.
- Gli orari di «Oggi in TV» sono in `ORARI` (js/jhtv-talk-pagina.js): se cambiano le finestre in `js/main/01-informazione.js`, cambiare anche quelli; la prova `tests/talk-sistema.test.js` lo controlla.
