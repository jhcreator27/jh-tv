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
  assert.strictEqual(r[3], "1:30:00"); assert.strictEqual(r[6], "SI"); assert.strictEqual(r[8], "Animazione");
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
  assert.strictEqual(P.append[0], "SI"); assert.strictEqual(P.append[1], "Nuovo film");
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
t("riattivazione: Attivo = SI", () => assert.strictEqual(S.plan(rows(), S.clean({ action: "enable", key: "aqz-KE-bpKQ" }), "").set.values[6], "SI"));
t("validazione: categoria, durata, link e azione", () => {
  rejects(() => S.clean(Object.assign({}, base, { category: "Inventata" })), /Categoria/);
  rejects(() => S.clean(Object.assign({}, base, { seconds: "0" })), /Durata/);
  rejects(() => S.clean(Object.assign({}, base, { url: "https://example.com/v" })), /link/);
  rejects(() => S.clean(Object.assign({}, base, { action: "delete" })), /Azione/);
  rejects(() => S.clean({ action: "disable" }), /Manca il video/);
});
t("colonna mancante nella Libreria: errore chiaro", () => rejects(() => S.plan([H.filter(h => h !== "Diritti"), []], S.clean(base), ""), /Colonna mancante.*Diritti/));
console.log(fail ? "\n" + fail + " test falliti" : "\nTutti i test dello script Libreria superati");
process.exit(fail ? 1 : 0);
