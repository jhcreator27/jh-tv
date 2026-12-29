# Motore del palinsesto JH TV

Il palinsesto è generato nel browser, in `js/main/01-palinsesto.js` (ricomposto in `js/jhtv-main.js`), a partire da due fonti:
- **Libreria** (foglio Google, letto per nome di colonna): titoli, durate, generi, diritti, data di pubblicazione.
- **Date e calendario**: il giorno, le festività (Natale, Pasqua), i giorni della settimana.

Lo stesso input produce lo stesso palinsesto su tutti i dispositivi: nessun numero casuale.

## Pezzi principali

| Funzione / costante | Cosa fa |
|---|---|
| `LIB_HDR`, `libIdx()` | Trova le colonne della Libreria per nome di intestazione. |
| `parseLib()` | Trasforma le righe del foglio in oggetti (titolo, durata, genere, diritti…). |
| `JH3_START` | Data di partenza del motore v3 (14/12/2026). Lo storico dei passaggi parte da lì. |
| `DYN_START` | Data dal motore dinamico (16/12/2026): generi e fasce cambiano ogni giorno. |
| `GEN5` | I cinque generi a rotazione: film, film fantasy, documentari e report, nerd, ragazzi e giovani. |
| `h32(s)` | Impronta numerica deterministica di una stringa (hash FNV-1a a 32 bit). |
| `dnum(d)` | Numero progressivo del giorno (stesso numero per tutte le ore dello stesso giorno). |
| `genOrder(dn)` | Decide l'ordine dei generi nelle quattro fasce del giorno `dn`. |
| `jh3State()` | Prepara il catalogo: separa film, serie (episodi), APEX FRAME; calcola lo storico della settimana precedente. |
| `jh3Day(d, S)` | Costruisce la giornata: fasce, rotazione dei titoli, pause, festività. |

## Regole del motore v3 (in breve)

1. **24 ore senza buchi.** Ogni giorno copre dalle 00:00 alle 24:00.
2. **Nessun titolo ripetuto entro 7 giorni.** Le repliche compaiono solo se il catalogo non basta, e sono marcate «Replica».
3. **Rotazione equilibrata.** Chi non va in onda da più tempo passa per primo. Prime visioni, novità e Originals hanno priorità.
4. **Generi nelle fasce.** Da `DYN_START` ogni giorno `genOrder` assegna i generi alle fasce (mattina, mezzogiorno, pomeriggio, prima serata). L'ordine cambia ogni giorno e non ripete il giorno precedente.
5. **Ragazzi e giovani** non va mai in prima serata.
6. **Festività** (Natale, Pasqua): i contenuti di tema compaiono solo nei giorni giusti.
7. **Un contenuto aggiunto oggi** entra dal giorno dopo: il programma in onda non cambia a metà giornata.

## Test

- `node tests/palinsesto.test.js` (con `TZ` impostato da solo nel file): controlla `h32`, `dnum`, `genOrder` (permutazione, regola della prima serata, cambio giorno, determinismo) e uno snapshot di 14 giorni in `tests/fixtures/palinsesto-genOrder.json`.
- Lo snapshot cambia solo se cambi di proposito il motore: in quel caso rigenera il file cancellandolo e rilanciando il test, e committa il nuovo file.
- `tests/smoke.py` controlla che il sito si carichi e che le sezioni funzionino, ma non verifica il contenuto del palinsesto.

## Limiti noti

- `jh3Day` dipende da tutto il catalogo e dallo storico: non ha ancora un test con date fisse e Libreria fissa. È il prossimo passo da fare.
- Il motore ha la sua parte, `js/main/01-palinsesto.js`; condivide il blocco con le altre parti (vedi `docs/script-principale.md`).

## Speciale 25 e 26 dicembre 2026

Solo JH TV generalista, per entrambe le giornate complete: la Diretta e la Guida
usano la Libreria invece del palinsesto ordinario, anche se la rotazione normale
è disattivata. Il 27 riprende la programmazione ordinaria. Gli altri canali non
cambiano. Il sistema usa la data locale del player (test in `Europe/Rome`).

In Regia, contrassegnare i contenuti idonei come `Natale` in **Tipo**,
verificare che siano attivi e che i video siano incorporabili. Si applica
l'impostazione generale **Solo contenuti autorizzati** della Regia: se è su
`NO`, anche i titoli `Da verificare` sono candidati. I titoli disattivati,
bloccati o espressamente non autorizzati restano esclusi. La modifica non
cambia lo stato dei diritti.
Il motore dà precedenza ai titoli non ancora trasmessi nelle due giornate,
marca le repliche. Se nessun titolo natalizio entra per intero nella fascia
residua, può usare fino a due film per ragazzi al giorno, senza ripeterli nello
speciale. Se non c’è un film adatto, mostra un cartello natalizio. Non usa playlist generiche, spot ordinari o dirette non
verificate per riempire il palinsesto dello speciale.

## Rotazione cinema (dal 30 dicembre 2026)

Solo il generalista ordinario: i documentari e servizi di terzi non entrano nella rotazione, né come riempimento o episodi di docuserie; le produzioni proprie e Originals restano candidabili alle regole dei diritti già configurate. I titoli restano nella Libreria e On Demand. Le fasce favoriscono lungometraggi con generi diversi (inclusi i film cristiani), senza modificare le regole dei canali tematici; JH Commedia continua a evitare collisioni con il generalista. Le giornate speciali mantengono le categorie già previste, recuperando la fine del titolo iniziato prima della mezzanotte. I TG e le dirette congelano il tempo di riproduzione, non saltano fotogrammi; per i buchi si scelgono contenuti interi dalla Libreria e, dove non entrano, resta l'intervallo. Quando cambia la playlist, si azzera anche la cache del motore v3 prima del nuovo calcolo.

Regressione: `node tests/cinema-rotazione.test.js`; nessuna modifica alle colonne o ai permessi della Libreria.
