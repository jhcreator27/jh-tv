// Test della logica dello script Google che scrive nella Libreria. Esegui: node tests/libreria-script.test.js
const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "tools", "apps-script", "Libreria.gs"), "utf8");
const ctx = { module: { exports: {} } }; vm.createContext(ctx); vm.runInContext(src, ctx);
const S = ctx.module.exports;
const H = ["Titolo","Sottotitolo e canale","link","Durata","Fascia","Tipo","Attivo","Note","Categorie","Diritti","K","Creator","Data pubblicazione","Trama"];
const rows = () => [H.slice(),
  ["Il Viaggio","da Nova Lectio","https://youtu.be/dQw4w9WgXc0","1:30:00","","Normale","SI","","Avventura","Da verificare","","Nova Lectio","1/12/2026","Una trama"],
  ["Altro film","da Canale X","https://www.youtube.com/watch?v=aqz-KE-bpKQ","1:00:00","","Normale","SI","","Commedia","Proprio","","JH STUDIOS","1/12/2026",""]];
const base = { action: "add", title: "Nuovo film", channel: "Canale Y", category: "Animazione", seconds: "5400", url: "https://youtu.be/M7lc1UVf-VE", own: "0" };
let fail = 0;
const t = (n, f) => { try { f(); console.log("OK   " + n) } catch (e) { fail++; console.log("FAIL " + n + "\n     " + e.message) } };
const rejects = (f, re) => assert.throws(f, e => re.test(e.message));

t("aggiunta: riga scritta per nome di colonna", () => {
  const P = S.plan(rows(), S.clean(base), "19/12/2026");
  const r = P.append;
  assert.strictEqual(r.length, H.length);
  assert.strictEqual(r[0], "Nuovo film"); assert.strictEqual(r[2], "https://www.youtube.com/watch?v=M7lc1UVf-VE");
  assert.strictEqual(r[3], "1:30:00"); assert.strictEqual(r[6], "SÌ"); assert.strictEqual(r[8], "Animazione");
  assert.strictEqual(r[9], "Da verificare"); assert.strictEqual(r[12], "19/12/2026");
  assert.deepStrictEqual([...P.rights], ["Canale Y", "Nuovo film"]);
});
t("conferma: i dati del riepilogo vengono riaccettati così come sono (giro completo)", () => {
  const preview = S.clean(base);                       // doGet: riepilogo dalla Regia
  const confirmed = S.clean(JSON.parse(JSON.stringify(preview))); // applica(): stessi dati dopo «Conferma»
  assert.strictEqual(confirmed.vid, "M7lc1UVf-VE");
  assert.strictEqual(confirmed.title, preview.title);
  assert.strictEqual(confirmed.own, false);
  const own = S.clean(JSON.parse(JSON.stringify(S.clean(Object.assign({}, base, { own: "1", creator: "1" })))));
  assert.strictEqual(own.own, true); assert.strictEqual(own.creator, true);
  assert.ok(S.plan(rows(), confirmed, "19/12/2026").append);
});
t("produzione propria: Diritti Proprio, nessuna richiesta diritti", () => {
  const P = S.plan(rows(), S.clean(Object.assign({}, base, { own: "1" })), "19/12/2026");
  assert.strictEqual(P.append[9], "Proprio"); assert.strictEqual(P.append[11], "JH STUDIOS"); assert.strictEqual(P.rights, null);
});
t("creator di JH STUDIO: Diritti autorizzati, nessuna richiesta diritti", () => {
  const P = S.plan(rows(), S.clean(Object.assign({}, base, { creator: "1" })), "19/12/2026");
  assert.strictEqual(P.append[9], "Autorizzazione del creator"); assert.strictEqual(P.append[11], "Canale Y"); assert.strictEqual(P.rights, null);
  assert.match(P.append[7], /JH STUDIO/);
});
t("colonne in ordine diverso: scrive comunque nel posto giusto", () => {
  const R = rows().map(r => [r[6], ...r.slice(0, 6), ...r.slice(7)]);
  const P = S.plan(R, S.clean(base), "19/12/2026");
  assert.strictEqual(P.append[0], "SÌ"); assert.strictEqual(P.append[1], "Nuovo film");
});
t("duplicato: stesso video YouTube rifiutato", () => rejects(() => S.plan(rows(), S.clean(Object.assign({}, base, { url: "https://www.youtube.com/watch?v=dQw4w9WgXc0&t=3" })), ""), /Già in Libreria \(riga 2/));
t("duplicato: stesso titolo e canale (maiuscole, accenti) rifiutato", () => rejects(() => S.plan(rows(), S.clean(Object.assign({}, base, { title: "IL VIAGGIO", channel: "nova lectio" })), ""), /stesso titolo/));
t("stesso titolo da un altro canale è permesso", () => assert.ok(S.plan(rows(), S.clean(Object.assign({}, base, { title: "Il Viaggio" })), "x").append));
t("modifica: aggiorna i campi e conserva Trama e Attivo", () => {
  const P = S.plan(rows(), S.clean(Object.assign({}, base, { action: "update", key: "dQw4w9WgXc0", url: "https://youtu.be/dQw4w9WgXc0", title: "Il Viaggio (versione restaurata)" })), "");
  assert.strictEqual(P.set.row, 2); assert.strictEqual(P.set.values[0], "Il Viaggio (versione restaurata)");
  assert.strictEqual(P.set.values[13], "Una trama"); assert.strictEqual(P.set.values[6], "SI"); assert.strictEqual(P.set.values[12], "1/12/2026");
});
t("modifica verso un video già presente: rifiutata", () => rejects(() => S.plan(rows(), S.clean(Object.assign({}, base, { action: "update", key: "dQw4w9WgXc0", url: "https://youtu.be/aqz-KE-bpKQ" })), ""), /Esiste già/));
t("rimozione: Attivo = NO, la riga non viene cancellata", () => {
  const P = S.plan(rows(), S.clean({ action: "disable", key: "aqz-KE-bpKQ" }), "");
  assert.strictEqual(P.set.row, 3); assert.strictEqual(P.set.values[6], "NO"); assert.strictEqual(P.append, undefined);
});
t("riattivazione: Attivo = SÌ", () => assert.strictEqual(S.plan(rows(), S.clean({ action: "enable", key: "aqz-KE-bpKQ" }), "").set.values[6], "SÌ"));
t("validazione: categoria, durata, link e azione", () => {
  rejects(() => S.clean(Object.assign({}, base, { category: "Inventata" })), /Categoria/);
  rejects(() => S.clean(Object.assign({}, base, { seconds: "0" })), /Durata/);
  rejects(() => S.clean(Object.assign({}, base, { url: "https://example.com/v" })), /link/);
  rejects(() => S.clean(Object.assign({}, base, { action: "delete" })), /Azione/);
  rejects(() => S.clean({ action: "disable" }), /Manca il video/);
});
t("colonna mancante nella Libreria: errore chiaro", () => rejects(() => S.plan([H.filter(h => h !== "Diritti"), []], S.clean(base), ""), /Colonna mancante.*Diritti/));

// Intestazioni lunghe come nel foglio vero «JH TV Regia».
const REALH = ["Titolo","Sottotitolo e canale","Video YouTube (link)","Durata","Fascia","Tipo","Attivo","Note","Categorie (una o più, separate da virgola: vedi scheda Categorie)","Diritti","In evidenza in Home (SÌ)","Creator / casa di produzione (facoltativo: se vuoto lo prende da «da …» nella colonna B)","Data di pubblicazione (gg/mm/aaaa)","Trama (facoltativa: compare in «Ora in onda» e nella pagina del programma)"];
const real = () => [REALH.slice(), ["Il Viaggio","da Nova Lectio","https://youtu.be/dQw4w9WgXc0","1:30:00","Film","Normale","SÌ","","Avventura","Da verificare"]];
t("foglio vero: intestazioni lunghe riconosciute", () => {
  const M = S.headerMap(REALH);
  assert.deepStrictEqual([M.link, M.gen, M.cr, M.pub], [2, 8, 11, 12]);
  const P = S.plan(real(), S.clean(base), "19/12/2026");
  assert.strictEqual(P.append[2], "https://www.youtube.com/watch?v=M7lc1UVf-VE"); assert.strictEqual(P.append[12], "19/12/2026");
});
t("più categorie: la prima decide la fascia predefinita", () => {
  const P = S.plan(real(), S.clean(Object.assign({}, base, { category: "mistero, crime" })), "x");
  assert.strictEqual(P.append[8], "Mistero, Crime"); assert.strictEqual(P.append[4], "Film");
  assert.strictEqual(S.plan(real(), S.clean(Object.assign({}, base, { category: "Documentari, Storia" })), "x").append[4], "Documentari e report");
  assert.strictEqual(S.fasciaOf("Film cristiani"), "Fede"); assert.strictEqual(S.fasciaOf("Kids"), "Ragazzi e giovani");
  rejects(() => S.clean(Object.assign({}, base, { category: "Mistero, Viaggi e territorio" })), /Categoria non valida: Viaggi/);
});
t("campi facoltativi: fascia, tipo, descrizione, nota, casa di produzione", () => {
  const P = S.plan(real(), S.clean(Object.assign({}, base, { title: "Apex Frame – Tusa", category: "Documentari", fascia: "documentari e report", tipo: "originals", label: "Documentario", note: "titolo pulito", studio: "APEX FRAME" })), "x");
  assert.deepStrictEqual([P.append[1], P.append[4], P.append[5], P.append[7], P.append[11]], ["Documentario · da Canale Y", "Documentari e report", "Originals", "titolo pulito", "APEX FRAME"]);
  rejects(() => S.clean(Object.assign({}, base, { fascia: "Prima serata" })), /Fascia non valida/);
  rejects(() => S.clean(Object.assign({}, base, { tipo: "Speciale" })), /Tipo non valida/);
  rejects(() => S.clean(Object.assign({}, base, { note: "x".repeat(501) })), /Nota/);
});
const J = x => JSON.parse(JSON.stringify(x)); // gli oggetti arrivano da un altro contesto (vm)
const RQ = [["Canale","Contenuti in JH TV","Contatto","Data invio","Stato"],
  ["Film Italia","Ninja, The Myth","","","Da inviare"],
  ["Canale Y","Vecchio film","mail","1/12/2026","Inviata"],
  ["FFF Nuovo Cinema Novecento (@FFFNuovoCinemaNovecento)","La lunga strada verso casa","","","Da inviare"]];
t("richieste diritti: si aggiunge alla riga del canale ancora da inviare", () => {
  assert.deepStrictEqual(J(S.rightsPlan(RQ, "film italia", "Emma Fielding")), { row: 2, contents: "Ninja, The Myth, Emma Fielding" });
  assert.deepStrictEqual(J(S.rightsPlan(RQ, "FFF Nuovo Cinema Novecento", "Terra amata")), { row: 4, contents: "La lunga strada verso casa, Terra amata" });
  assert.strictEqual(S.rightsPlan(RQ, "Film Italia", "the myth"), null);
});
t("richieste diritti: canale nuovo o richiesta già partita → riga nuova", () => {
  assert.deepStrictEqual(J(S.rightsPlan(RQ, "Canale Y", "Nuovo")), { append: ["Canale Y", "Nuovo", "", "", "Da inviare"] });
  assert.deepStrictEqual(S.rightsPlan(RQ, "Altro", "X").append[0], "Altro");
});
t("inserimento da chat: stessa logica, scritture pronte per il foglio", () => {
  const { aggiungi } = require("../tools/apps-script/aggiungi.js");
  const lib = real(), rq = RQ.map(r => r.slice());
  const out = aggiungi(lib, rq, { title: "I misteri di Emma", channel: "Film Italia", category: "Mistero, Crime", duration: "1:24:40", url: "https://www.youtube.com/watch?v=HwtGXtybgaQ", note: "titolo pulito" }, "19/12/2026");
  assert.strictEqual(out.libreria.range, "Libreria!A3:N3");
  const r = out.libreria.values[0];
  assert.deepStrictEqual([r[0], r[1], r[3], r[4], r[6], r[9], r[11], r[12]], ["I misteri di Emma", "da Film Italia", "1:24:40", "Film", "SÌ", "Da verificare", "Film Italia", "19/12/2026"]);
  assert.deepStrictEqual(J(out.richieste), { range: "'Richieste diritti'!B2", values: [["Ninja, The Myth, I misteri di Emma"]] });
  const nuovo = aggiungi(lib, rq, Object.assign({}, base, { channel: "Mai visto" }), "19/12/2026");
  assert.deepStrictEqual(nuovo.richieste.range, "'Richieste diritti'!A5:E5");
  assert.strictEqual(aggiungi(lib, rq, Object.assign({}, base, { own: true }), "x").richieste, undefined);
  rejects(() => aggiungi(lib, rq, Object.assign({}, base, { url: "https://youtu.be/dQw4w9WgXc0" }), "x"), /Già in Libreria \(riga 2/);
});
const vd = (id, o) => Object.assign({ id, title: "Titolo " + id, channel: "Canale Z", tags: [], cat: 1, seconds: 5400, licensed: true, embeddable: true, privacy: "public" }, o);
t("playlist: titoli puliti e categorie proposte", () => {
  assert.strictEqual(S.titoloPulito("IL RITORNO | Film Completo in Italiano HD | Azione"), "Il ritorno");
  assert.strictEqual(S.titoloPulito("Film Completo in Italiano | La casa sul lago"), "La casa sul lago");
  assert.strictEqual(S.titoloPulito("Amore a Parigi - Film completo (2019)"), "Amore a Parigi");
  assert.strictEqual(S.titoloPulito("Ritalin e altre storie (2010)"), "Ritalin e altre storie (2010)");
  assert.strictEqual(S.titoloPulito("=IMPORTDATA(1)"), "Importdata(1)");
  assert.strictEqual(S.categoriaDi(vd("a", { title: "Il lago | Thriller" })), "Thriller");
  assert.strictEqual(S.categoriaDi(vd("a")), "Film TV");
  assert.strictEqual(S.secIso("PT1H2M3S"), 3723); assert.strictEqual(S.secIso("P0D"), 0);
});
t("playlist: aggiunge solo i mancanti, ferma i dubbi, riempie le righe senza link", () => {
  const R = rows(); R.push(["BEZOS: La storia di un genio", "Film · da Italia Film Channel", "", "1:39:20", "Film", "Normale", "SÌ", "Incolla il link", "Documentari", "Da verificare", "", "", "", ""]);
  const rq = [["Canale", "Contenuti", "", "", "Stato"], ["Canale Z", "Vecchio", "", "", "Da inviare"]];
  const o = S.daPlaylist(R, rq, [vd("dQw4w9WgXc0"), vd("AAAAAAAAAA1"), vd("AAAAAAAAAA2", { licensed: false }), vd("AAAAAAAAAA3", { licensed: false, channel: "JH PLAY" }), vd("AAAAAAAAAA4", { seconds: 0 }),
    vd("AAAAAAAAAA5", { channel: "Italia Film Channel", seconds: 5961, title: "Bezos l'imprenditore" }), vd("AAAAAAAAAA6", { embeddable: false }), vd("AAAAAAAAAA1"), vd("AAAAAAAAAA7", { title: "Un Natale magico" }), vd("AAAAAAAAAA8", { title: "x", bloccatoIT: true })], "28/12/2026");
  const att = o.append.map(r => [r[2].slice(-11), r[6], r[9], r[5]].join(" "));
  assert.deepStrictEqual(J(att), ["AAAAAAAAAA1 SÌ Da verificare Normale", "AAAAAAAAAA2 NO Da verificare Normale", "AAAAAAAAAA3 SÌ Proprio Normale", "AAAAAAAAAA6 NO Da verificare Normale", "AAAAAAAAAA7 SÌ Da verificare Natale", "AAAAAAAAAA8 NO Da verificare Normale"]);
  assert.match(o.append[1][7], /^FERMO: YouTube non indica un titolare/);
  assert.strictEqual(o.set.length, 1); assert.strictEqual(o.set[0].row, 4); assert.match(o.set[0].values[2], /AAAAAAAAAA5$/); assert.strictEqual(o.set[0].values[0], R[3][0]);
  assert.deepStrictEqual([o.attivi, o.fermi, o.gia, o.saltati.length], [4, 3, 2, 1]);
  assert.strictEqual(o.rq.length, 1); assert.match(o.rq[0].b, /^Vecchio, Titolo AAAAAAAAAA1/);
  assert.strictEqual(R.length, 4); // le righe lette non cambiano
});
console.log(fail ? "\n" + fail + " test falliti" : "\nTutti i test dello script Libreria superati");
process.exit(fail ? 1 : 0);
