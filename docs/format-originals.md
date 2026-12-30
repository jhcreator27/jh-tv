# Pagine dedicate dei format JH Originals

Le pagine sono navigabili da **On Demand**, **JH Originals** e dal profilo ufficiale JH TV, con URL stabili `/#format/<slug>`. Non è necessario accedere con un account. Non è stato cambiato alcun calendario, la Libreria resta invariata, e non sono state pubblicate anteprime.

I cinque format storici mantengono i promo ufficiali già pubblicati e leggono le produzioni proprie attive/già disponibili dalla Libreria e dallo stesso On Demand. I titoli in futuro, bloccati, solo TV e non autorizzati non compaiono nell’archivio della pagina. Talk Show legge `JHTalk.snapshot()`, con fonti; LA SFIDA usa `JHQuiz.available()` per proteggere l'orario di uscita e apre il player/commenti On Demand esistente.

Gli altri format (Wrestling, Batticuore Rosanero, Terra di promesse, L’Atlante delle Maree, Sicilia, una storia da riscoprire, JH REVIEW – Harry Potter) non espongono puntate: hanno uno stato «In preparazione». Quando una puntata completa è realmente approvata, verificata e pronta per la distribuzione, si può pubblicare la scheda nella fonte **media/formats/episodes.json**. Oggi il manifest è vuoto.

## Regola del manifest futuro

Il file è pubblico; NON aggiungere bozze, trailer privati, URL con credenziali, chiavi o qualsiasi asset non approvato. Usare un release per ogni episodio che include MP4 effettivamente disponibile, data e stato aggiornato. Al minimo:

- `version: 1`, `updatedAt`: data ISO UTC del manifest.
- `episodes`: array, ciascun record con `format` (slug), `id` univoco prefissato dallo slug, `date` AAAA-MM-GG, `title`, `description` opzionale, `duration` intero in secondi, `status: "published"`.
- `approvedAt` e `verifiedAt` ISO antecedenti o coincidenti con `publishedAt`, `availableAt` ISO almeno pari a `publishedAt`; l'archivio mostra l'episodio solo quando entrambi gli orari di pubblicazione e disponibilità sono trascorsi.
- `url` esatto `media/formats/<slug>/<id>.mp4`; `poster` facoltativo `media/formats/<slug>/<id>.jpg`. I link con altri domini, query, frammenti o percorsi non previsti non sono ammessi.
- Salvo l’eccezione documentario riportata qui sotto, non sono previsti né autorizzati automatismi di messa in onda: il palinsesto è separato. Non aggiungere record in Libreria o ai calendari senza il flusso concordato per il format. Per gli altri format il manifest serve esclusivamente alle pagine archivio.

Percorsi progetto: `jh-wrestling-show`, `batticuore-rosanero`, `terra-di-promesse`, `atlante-delle-maree`, `sicilia-storia`, `jh-review-harry-potter`.

## Eccezione editoriale: Sotto la stessa stella (31 dicembre 2026)

La modifica del codice **non pubblica né programma da sola il film**: il manifest resta vuoto/invariato. Solo dopo verifica integrale del master, diritti e autorizzazione effettiva, inserire un record (con timestamp reali non retrodatati):

- `format: "sotto-la-stessa-stella"`, `id: "sotto-la-stessa-stella-2026-12-31"`, `date: "2026-12-31"`, `duration: 1674` (master 1673,65 s arrotondato), titolo «Sotto la stessa stella».
- `url: "media/formats/sotto-la-stessa-stella/sotto-la-stessa-stella-2026-12-31.mp4"`. Poster opzionale, stesso percorso con estensione JPG.
- `premiereAt: "2026-12-31T20:00:00Z"` (21:00 italiane), `rotationAt: "2027-01-03T20:00:00Z"` (prima replica generalista 21:00 del 3 gennaio, solo se la prima TV è verificata), `rightsLinear: true`, `firstTvCompletedAt: null`, `availableAt: null`. Aggiungere `rightsOnDemand: true` **solo** se i diritti sono verificati anche per quel servizio.
- `approvedAt`, `verifiedAt`, `publishedAt`, manifest `updatedAt`, tutti timestamp UTC effettivi. Pubblicazione prima dell'orario di première; nessuna bozza, credenziale o risorsa privata.
- Prima della fine effettivamente verificata, il documentario non compare nelle vetrine Home/On Demand, né nell'archivio della pagina, neppure dopo l'orario teorico delle 21:27:54.
- Solo dopo osservazione effettiva della prima TV completa, registrare `firstTvCompletedAt` reale (non prima del 31/12 20:27:54 UTC); impostare `availableAt` almeno pari a tale conferma, se i diritti On Demand sono confermati. Aggiornare `updatedAt` all'ora della modifica. In assenza di prova lasciare entrambi nulli.
- Se il Talk della sera oltrepassa le 21:00, un altro evento live è in conflitto, il master manca o il test di riproduzione fallisce, **non forzare la messa in onda né tagliare un format**. Risolvere il conflitto prima del rilascio; il quiz, se collide, è rinviato dopo il documentario. Confermare disponibilità del file via HTTPS e richieste HTTP Range, durata e codec sul player reale; verificare Guida TV e Regia nelle fasce 20:00–23:00 e altri canali invariati.
- La Regia mostra il documentario come programma JH ORIGINALS, non riempitivo; il record è la stessa fonte di player lineare e archivio. Questa eccezione non abilita automaticamente altri format o repliche sui canali tematici; ulteriori rotazioni richiedono programmazione esplicita.

## Test

`node tests/format-pages.test.js` verifica i filtri di pubblicazione, approvazione, diritti, percorsi e embargo. `python3 tests/format-pages-browser.py` verifica l'entry point web a 1280 e 390 px con fixture locali e gli asset pubblici di Talk e Quiz, senza chiamate esterne; copre deep link, navigazione, player, commenti e indisponibilità dei progetti. La suite smoke include entrambi.

Nel checkout: eseguire `node tools/build-main.js`, `python3 tools/sw-version.py` e i test di regressione del sito. Rigenerare sempre bundle e cache da **tutte** le sorgenti aggiornate, soprattutto se insieme a modifiche concorrenti al palinsesto.

## Vetrina puntate e LA SFIDA

La Home e la pagina iniziale On Demand mostrano «Puntate da recuperare», una sola scheda per ID, ottenuta dallo stesso archivio dei format. Le schede non mostrano promo, bozze, puntate ritirate o ancora sotto embargo. Talk e gli episodi nativi pubblicati aprono `#format/<slug>/<id>` con il player della pagina dedicata; Quiz e produzioni della Libreria aprono lo stesso video `#guarda/<id>`.

I commenti di LA SFIDA sono accessibili **solo nella pagina della puntata On Demand** quando è disponibile. Il pulsante vicino al titolo porta al modulo moderato esistente collegato a quell'ID. Il limite di partecipazione e il formato delle 18 risposte non cambiano. Prima del cutoff sono nascosti i commenti pubblici e dopo il cutoff il modulo è chiuso; la Community non mostra né propone commenti Quiz. La redazione deve ancora moderare i messaggi e non pubblicare risposte in anticipo nel foglio pubblico: i controlli del browser non sostituiscono un controllo server.
