# Coordinamento condiviso JHTV

Questo documento definisce un modo comune di lavorare sul repository per i contributori umani e gli assistenti di sviluppo. GitHub è la fonte condivisa delle modifiche; non presuppone che gli assistenti possano comunicare direttamente fra loro.

## Flusso di lavoro

1. Prima di iniziare, aggiornare la lettura di `main`, controllare gli ultimi commit e le pull request aperte. Individuare i file pertinenti e verificare se esiste già una modifica equivalente.
2. Per modifiche di codice usare una branch dedicata e una pull request con un ambito preciso, preferibilmente separata dalle modifiche editoriali. Le pubblicazioni editoriali e pipeline già autorizzate possono usare il flusso di pubblicazione esistente, con aggiornamento atomico e controllo dell'HEAD.
3. Non fare force push, non riscrivere la cronologia, non sovrascrivere cambiamenti concorrenti. Se `main` cambia, rileggere il diff, integrare senza perdere lavoro e verificare di nuovo; non fondere in automatico modifiche conflittuali.
4. Scrivere il resoconto di consegna nel commit o nella pull request: obiettivo, file toccati, comportamento prima/dopo, test eseguiti, verifica sul sito e limiti. Una proposta non verificata va dichiarata tale.
5. Le modifiche pubbliche richiedono l'autorizzazione applicabile. Una preview privata o un test non è una pubblicazione, e nessuna approvazione si deduce dal silenzio.

## Invarianti del palinsesto e del catalogo

- La Libreria della Regia resta la fonte del catalogo e dei titoli; il palinsesto e On Demand devono rimanere collegati tramite gli stessi identificatori. Non rimappare colonne o sostituire la fonte senza richiesta esplicita.
- Conservare la continuità dei film e i blocchi dei format originali: non tagliare o sovrapporre contenuti, rispettare la ripresa al punto previsto, gli orari dei TG e la regia delle prime TV.
- JHTV generalista, JH NEWS e canali tematici hanno calendari distinti. Una modifica a un canale non deve propagarsi agli altri se non richiesta.
- Una nuova serie o format entra soltanto dopo verifiche del file, durata, disponibilità, diritti e compatibilità della guida; le anteprime soggette ad approvazione restano private.
- Una disponibilità su YouTube o un campo di licenza non sostituisce la verifica dei diritti per la distribuzione richiesta. Non aggiungere o pubblicare filmati, musica o materiale di terzi senza diritti adatti.

## Verifiche tecniche

- Leggere [Motore del palinsesto](palinsesto.md), [Regia e Libreria](regia-libreria.md), [Script principale](script-principale.md) e [Pubblicazione automatica](pubblicazione-automatica.md).
- Non modificare direttamente il bundle generato `js/jhtv-main.js`; aggiornare le sorgenti, usare il comando di build previsto e i test.
- Eseguire i test di regressione pertinenti (per il palinsesto: `tests/palinsesto.test.js`, `tests/tg-sistema.test.js`, `tests/talk-sistema.test.js`, `tests/quiz-sistema.test.js`, `tests/hourly-spot.test.js`) e il flusso smoke del progetto. Controllare collisioni, continuità e ripresa, poi verificare la versione effettivamente pubblicata su jhtv.eu.
- Quello che non si è potuto provare deve essere esplicitato, specialmente per player reali e passaggi in diretta.

## Modello di consegna

- Attività e ambito:
- Base di partenza / commit:
- File modificati:
- Test superati e controlli reali:
- Stato: bozza / test / da approvare / pubblicato e verificato:
- Questioni aperte:

Non inserire in repository dati personali, credenziali, token, segreti, appunti riservati o materiali privati. Il repository è pubblico.
