# Script principale: le parti

Il codice del sito sta in `js/main/`, una parte per argomento. Il browser scarica sempre un solo file, `js/jhtv-main.js`,
**generato** da `node tools/build-main.js` (lo lancia anche `tests/run-smoke.sh`). Non si modifica mai a mano.

| Parte | Contenuto |
|---|---|
| 00-accessibilita | preferenze di accessibilità (fuori dal blocco, applicate subito) |
| 01-palinsesto | canali, categorie, lettura della Libreria, motore del palinsesto, dirette, spot, guida |
| 02-community-app | Community, annunci del prossimo programma, app (PWA), playlist dalla Regia |
| 03-ondemand | catalogo unico TV ↔ On Demand, player On Demand, pagina #guarda, APEX FRAME |
| 04-originals-ricerca | JH Originals, Replay, pannello Accessibilità, tema chiaro/scuro, ricerca in alto |
| 05-moduli | Lavora con noi, Proponi il tuo programma, Pubblicità |
| 06-grafiche-news | Breaking, guida nel player, identità grafica, JH NEWS, prima serata |
| 07-pagine-dirette | pagine e menu (router), Dirette TV |
| 08-ondemand-esplora | On Demand a righe, in evidenza, filtri, ricerca unica |
| 09-home-profilo | Home a carosello e righe, Profilo, Chi siamo |
| 10-in-onda-telecomando | Ora in onda, altri canali, barra stile Smart TV, telecomando |
| 11-home-lista | Home v3, La mia lista (preferiti), slider, «Quanto tempo hai?» |
| 12-player-epg | Tra poco, schermate di servizio, schermo intero, OSD, scheda programma e ricerca EPG |
| 13-modalita-tv | modalità TV (Smart TV) |
| 15-il-tuo-anno | Il tuo anno nel Profilo |
| 16-un-titolo | Un titolo alla volta, «Scegliete insieme» |
| 17-insieme | «Guardatelo insieme»: un film che parte alla stessa ora per tutti |
| 99-interfaccia | **unica porta** verso i moduli esterni: `jhLib`, `jhRefresh`, `setCreatorVideos` |

Regole:
- Le parti 01–99 stanno nello stesso blocco, nell'ordine dei numeri: condividono i nomi come prima e si eseguono nello stesso ordine.
  Una parte nuova si aggiunge con un numero libero, nel punto giusto della sequenza.
- Verso l'esterno (moduli account, altre pagine) si espone qualcosa **solo** in `99-interfaccia.js`;
  il test `tests/main-parti.test.js` blocca un `window.… =` nelle altre parti (tranne i ganci `__regia`, `__jhnews` e la richiamata di YouTube).
- Ogni parte deve stare in piedi da sola: un errore di sintassi viene segnalato con il nome della parte.
- Su GitHub, «Smoke test del sito» diventa rosso se `js/jhtv-main.js` non è stato ricomposto dopo una modifica alle parti.
