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

## LA SFIDA — nuova finestra commenti pubblici e risposte private (dal 30/12)

Il riquadro a comparsa è dentro la Diretta generalista, sotto il player, ripiegabile e senza interrompere il video. Gli utenti possono leggere gli ultimi 50 commenti già confermati dal server; scrivere richiede l'account Google esistente. Nessun UID, email o foto è scritto nel documento pubblico. Nickname e testo vengono filtrati, anche nelle regole Firestore; niente numeri, link, dati personali o soluzioni nei commenti. Limite server di otto commenti per account per puntata, almeno 20 secondi tra invii. La redazione può eliminare messaggi dal database (regola admin), senza approvazione preventiva. I filtri automatici non riconoscono ogni possibile spoiler o insulto.

Le 18 risposte non sono commenti pubblici: sono registrate in una collezione privata per ID puntata/account, con un claim atomico che impedisce la seconda risposta. È possibile inviarle durante il gioco e dalla pagina On Demand fino allo stesso cutoff stabilito dal manifesto (17:00 del giorno dopo). Non sono esposte soluzioni né risposte personali degli altri giocatori. La puntata storica qz_20261229 conserva il vecchio flusso Google Forms moderato: il browser non può verificarne la consegna, NON usarlo per nuovi episodi o per il live.

**Attivazione tecnica, da autorizzare separatamente**: deploy delle regole Firestore dopo CI emulatore e test browser. Quindi l'amministratore crea `quizLive/qz_AAAAMMGG` SOLO per un episodio realmente programmato e approvato. Campi: `startAt` (timestamp effettivo della finestra), `endAt` (fine reale programmata), `availableAt` (disponibilità On Demand identica al manifesto), `cutoffAt` (esatto timestamp del manifest), `enabled: true`. Nessun documento = funzione chiusa; timestamp divergente = funzione chiusa. Il pannello live scompare al cambio canale o alla fine del gioco; lo stesso feed resta accessibile nella pagina episodio On Demand, in sola lettura dopo il cutoff. Non aggiungere documenti fittizi pubblici né inviare prove sul progetto reale.

Testare con due account autorizzati di prova su emulatore: un invio ACK deve comparire sul secondo client senza ricarica; negare dati personali, spoiler numerici, client anonimo, account sospesi, fuori cutoff, scrittura senza quota, risposte duplicate o incomplete. Verificare anche la resa 390px/1280px, telecomando, nessuna pausa al video. Se l'ACK non arriva o il backend è offline, mantenere il testo e dire «Conferma non ricevuta» senza spacciarlo per pubblicato o fare retry automatico. Il progetto Firebase e il suo piano esistenti non vengono modificati: verificare gratuitamente le quote prima del rilascio, nessuna attivazione a pagamento.

**Istruzione per Claude:** integra la patch dalla base indicata senza toccare palinsesto, video, altri commenti, chat creator o manifest. Rigenera bundle/cache, esegui Node smoke, test Firebase emulatore e browser. Non unire PR concorrenti né pubblicare regole o documenti gate senza autorizzazione. L'admin deve controllare i commenti segnalati; rimuovere i documenti pubblici abusivi. Non promettere moderazione semantica infallibile.

Eliminazione account: elimina il testo pubblico e le risposte private dell'utente usando i riferimenti del registro. Durante un episodio aperto restano solo i marker anti-abuso (UID nel percorso privato, timestamp e ID messaggio, senza testo/nickname), per impedire nuovi invii. La redazione deve eliminare i marker residui dopo il cutoff nel proprio flusso di manutenzione; non esiste un job di cancellazione già attivo. Scritture non confermate non devono essere presentate come avvenute.

Esportazione riservata alla redazione: query Firestore collectionGroup("quizAnswers").where("episode","==",id).limit(100) (paginare con cursore se necessario), soltanto con ruolo admin; utenti normali e ospiti non possono effettuare l'export. Le collezioni private quizQuota e quizClaims hanno analoga chiave episode, per la manutenzione riservata e la rimozione dei marker residui. Non pubblicare punteggi, nickname o soluzioni in anticipo.

## Interazione studio (nuova regia, sostituisce il comportamento V2 per le nuove puntate)

**Perimetro chiuso:** JH Talk Show e La Sfida, più i format studio JH Wrestling Show, Batticuore Rosanero e JH Nerdverse soltanto quando il loro episodio originale approvato è realmente nel player nativo e riconosciuto dal manifesto. Non basta il marchio Originals, né un titolo: film/serie di terzi, serie di finzione JHTV, documentari storici/narrativi, Francesco, Presepe e ogni altro formato sono esclusi. La funzione non modifica video, studio, conduttori, slot, pubblicità o palinsesto.

Il pannello è sotto il video, in Diretta, con sovrimpressione laterale piccola e transitoria (massimo 6 s per voto, 9 s per commento selezionato). Non è un dialogo modale e non sostituisce o mette in pausa il player. Alla fine del programma/cambio canale si rimuovono elemento e sottoscrizioni. Verificare visivamente sullo studio reale che il riquadro non copra volti o sottopancia; non dichiarare collaudo visivo senza test reale.

### La Sfida — scelta sincronizzata

Per ogni domanda il player usa il suo currentTime e il file pubblico data/quiz-live/<episode>.json. Schema strettamente limitato: version, episode, durationMs, questions con n, startMs, endMs, letters. Nessuna domanda, risposta corretta, fonte, spiegazione, chiave o kit privato. Per la #02 (qz_20261230) il kit privato verificato contiene 18 timer da 28 secondi, durata 913208 ms, tutte e 18 con **tre** scelte A/B/C. Il bottone D non appare: sarebbe una risposta inventata rispetto al video esistente. Per #03 e successive preparare il video con quattro vere opzioni A/B/C/D e generare metadata dal montaggio definitivo; non riutilizzare i timer precedenti.

Durante la finestra effettiva di ogni domanda un account Google attivo può scegliere una lettera una sola volta. Un voto atomico conserva privatamente la scelta per episode/question/UID in quizUsers/<uid>/quizVotes/<episode>_<question>; il documento pubblico quizLive/<episode>/votes contiene solo numero della domanda, nickname, lettera e timestamp. compare sulla sovrimpressione solo dopo scrittura confermata dal server e se il controllo Regia è acceso. Nessuna soluzione o correttezza è mostrata. L'archivio può raccogliere i voti mancanti privatamente da availableAt a cutoffAt, senza sovrimpressione o nuova scrittura pubblica. Il cutoff resta quello del manifesto (17:00 italiane del giorno successivo); il vecchio episodio qz_20261229 resta sul flusso storico. Per le nuove puntate il vecchio modulo a 18 risposte non è disponibile se manca la temporizzazione verificata.

### Format studio ordinari

I commenti nuovi sono inviati in privato a studioLive/<episode>/studioSubmissions. Account Google attivo, nickname non ambiguo, max 240 caratteri, filtri automatici lato regole e client, max 8 commenti per account/sessione e 20 secondi tra invii. La città/regione è facoltativa, dichiarata dall'utente, con spunta esplicita per condividerla; senza consenso si conserva campo vuoto. Nessuna geolocalizzazione IP/GPS, email o foto sono inserite nei record pubblici. I filtri automatici non riconoscono ogni possibile insulto o spoiler. **Mai mostrare automaticamente il testo libero**: l'approvazione Regia copia solo nickname, testo, città consentita, sessione e timestamp in approved; la scelta della Regia imposta selected e selectedAt. Il player mostra solo questo documento approvato e confermato. Disabilitare la sovrimpressione la nasconde subito; si può rimuovere un commento senza interrompere il player. La lettura pubblica del feed sovrimpressione è limitata alla finestra attiva; i voti in recupero restano privati.

### Attivazione autorizzata e collaudo

La patch sorgente non crea documenti di produzione. Attivare SOLO dopo il rilascio approvato di regole+indici Firebase, CI e QA reale. Regia legge la stessa finestra effettiva dal suo motore (iframe originale), richiede account admin già esistente e abilita/disabilita il gate solamente per il format attivo. Per La Sfida crea atomicamente quizLive/<id> con mode=choices, startAt/endAt della guida effettiva, availableAt/cutoffAt identici al manifesto, enabled/overlayEnabled e 18 question docs con start/end assoluti e letters; un gate mancante, discrepanza oraria, video non corrispondente, metadata assente o backend non verificato = nessun voto. È possibile preparare gli stessi record prima della prima TV con un admin autorizzato **soltanto** se la finestra reale è confermata; non simulare orari o utenti. Per format studio ordinario il gate studioLive/<id> conserva format/startAt/endAt/enable/overlayEnabled/selected/selectedAt; nessuna selezione approvata = sovrimpressione vuota. Nessuna attivazione a pagamento.

La redazione esporta i voti via query admin-only collectionGroup("quizVotes").where("episode","==",id).limit(100) (paginare). Ignorare le righe ritirate con letter vuota; le soluzioni vengono preparate fuori dal client, solo per la puntata seguente. La cancellazione account rimuove commenti/voti pubblici e risposte; durante una finestra aperta eventuali marker privati minimi anti-abuso senza nickname/lettera/testo vanno rimossi dopo cutoff dalla redazione.

Collaudo: emulator suite, Node UI/bridge, browser 390px/1280px con fixture, due client, video non interrotto, scelta al confine temporale, D assente #02, voto doppio/rifiutato/offline non mostrato, moderazione/consenso, gate non attivo, logout, programmazione e PR Presepe preservate. I file media e i manifest di produzione non fanno parte di questa patch. Nessun aggiornamento annunciato finché la verifica browser/servizio non è effettiva.
