# JH TALK SHOW — pubblicazione e palinsesto

- Una puntata originale per data italiana. Durata effettiva del file: da 1800 a 3600 secondi (consigliati 30–40 minuti). Pubblicazione pianificata prima delle 07:30.
- In JH TV: 07:30, 12:33, 20:03, 23:05, dopo le finestre principali TG; il Talk ha precedenza sulle repliche ogni mezz'ora, mai sui quattro TG principali. Il mattino resta informativo fino alle 09:00 quando il Talk finisce. I film ripartono all'offset previsto; una puntata che incrocia mezzanotte continua senza essere replay del giorno seguente. JH NEWS: 21:00, una sola trasmissione.
- Se la puntata non è disponibile o non pubblicata prima dell'orario, quel passaggio non viene inserito: nessun replay sostitutivo, nessuna riscrittura retroattiva. Quando un video pubblicato risulta inaccessibile, viene mostrato un messaggio onesto fino al termine della finestra.
- Archivio On Demand: /talk.html; il file va conservato sul server o in media/talk e non è soggetto alla pulizia giornaliera di media/tg. Per le puntate dal 30 dicembre il manifesto deve distinguere preparazione/trasmissione/recupero, come indicato sotto.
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

## Prima TV verificata e On Demand (dal 30 dicembre 2026)

Le puntate legacy del 28 e 29 dicembre senza questi campi restano immutate. Ogni nuova puntata deve avere i campi aggiuntivi:

- `premiereAt`: timestamp UTC ISO nello stesso giorno italiano della puntata e corrispondente a una delle finestre JH TV generaliste (07:30, 12:33, 20:03, 23:05). La pubblicazione tecnica del file deve precederla.
- `firstTvCompletedAt`: **null** durante la preparazione e fino alla verifica operativa della trasmissione integrale sulla generalista. Dopo il riscontro, registrare il timestamp UTC ISO effettivo, non l'orario teorico calcolato dall'inizio e dalla durata. Aggiornare solo il manifesto, senza sostituire file o identità della puntata.

Se manca la conferma, il motore inserisce solo la prima TV generalista; non abilita repliche, JH NEWS alle 21 né l'On Demand. Una conferma tardiva non riscrive le finestre precedenti. Valori mancanti, incoerenti, futuri o antecedenti alla fine nominale fanno scartare la nuova puntata. La data di pubblicazione tecnica è distinta dall'effettiva disponibilità editoriale. Controllare il player reale e il rientro della guida alla fine della prima TV; il sistema è client-side e la verifica documenta una riproduzione monitorata, non misurazione di tutti i telespettatori. Se il controllo non riesce, lasciare il campo null e valutare una nuova finestra futura prima di cambiare il piano.

Il gate riguarda interfacce JHTV (pagina Talk, Home, Originals e palinsesto), **non è un DRM**: un URL MP4 già pubblico nel repository può essere raggiunto direttamente. L'embargo assoluto dell'asset necessiterebbe storage privato e distribuzione autorizzata. Non aggiungere finte conferme per rendere disponibile un video. La mancata conferma non riattiva la produzione TG, non cambia i quattro orari principali e non introduce ripetizioni o tagli nuovi nei canali tematici.
