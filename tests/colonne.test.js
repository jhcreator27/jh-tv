// Colonne dei fogli lette per nome (js/jhtv-colonne.js). Esegui: node tests/colonne.test.js
const assert = require("assert");
const { jhColIdx, jhByName, JH_COLS } = require("../js/jhtv-colonne.js");
let fail = 0;
const t = (n, f) => { try { f(); console.log("OK   " + n) } catch (e) { fail++; console.log("FAIL " + n + "\n     " + e.message) } };
const quiet = f => { const w = console.warn, msgs = []; console.warn = m => msgs.push(m); try { return [f(), msgs] } finally { console.warn = w } };
const id = n => [...Array(n).keys()];
// Intestazioni vere del foglio «JH TV Regia» (19/12/2026): devono dare l'ordine storico senza avvisi.
const VERE = {
  palinsesto: ["Giorno","Ora","Programma","Ospite o sottotitolo","Video YouTube (link)","Note","Durata"],
  dirette: ["Attiva","Data (gg/mm/aaaa, OGGI o giorno)","Ora inizio (hh:mm)","Durata prevista (h:mm)","Titolo","Sottotitolo","Link della diretta YouTube","Canale","On Demand dopo la diretta (vuoto = SÌ, NO = solo in diretta)","COME FUNZIONA – JH TV LIVE"],
  community: ["Data","Nome","Tipo","Messaggio","Risposta di JH TV","In evidenza (SÌ)"],
  richieste: ["Canale","Contenuti in JH TV","Contatto (email o pagina Informazioni)","Data invio","Stato","Note","","MODELLO EMAIL DA COPIARE (sostituisci le parti tra [ ])"],
  libreria: ["Titolo","Sottotitolo e canale","Video YouTube (link)","Durata","Fascia","Tipo","Attivo","Note","Categorie (una o più, separate da virgola: vedi scheda Categorie)","Diritti","In evidenza in Home (SÌ)","Creator / casa di produzione (facoltativo: se vuoto lo prende da «da …» nella colonna B)","Data di pubblicazione (gg/mm/aaaa)","Trama (facoltativa: compare in «Ora in onda» e nella pagina del programma)","Cast","Anno"]
};
for (const k of Object.keys(VERE)) t(`foglio vero «${k}»: ogni colonna trovata per nome`, () => {
  const [I, w] = quiet(() => jhColIdx(VERE[k], JH_COLS[k], k));
  assert.deepStrictEqual(I, id(JH_COLS[k].length)); assert.deepStrictEqual(w, []);
});
t("intestazioni brevi dei file di prova (link, K, Data pubblicazione) riconosciute", () => {
  const H = ["Titolo","Sottotitolo e canale","link","Durata","Fascia","Tipo","Attivo","Note","Categorie","Diritti","K","Creator","Data pubblicazione","Trama","Cast","Anno"];
  assert.deepStrictEqual(quiet(() => jhColIdx(H, JH_COLS.libreria))[0], id(16));
});
t("colonna spostata: i dati arrivano dove il sito li aspetta", () => {
  const rows = [["Ora","Programma","Note","Giorno","Durata","Video YouTube (link)","Ospite o sottotitolo"], ["21:00","Film","n","lun","1:30:00","https://youtu.be/x","sub"]];
  assert.deepStrictEqual(jhByName(rows, JH_COLS.palinsesto, "Palinsesto")[1], ["lun","21:00","Film","sub","https://youtu.be/x","n","1:30:00"]);
});
t("colonna nuova inserita in mezzo: ignorata, le altre restano giuste", () => {
  const H = VERE.dirette.slice(); H.splice(2, 0, "Regista");
  const r = ["SÌ","OGGI","Mario","21:00","1:00","Titolo","Sub","https://youtu.be/x","JH TV","",""];
  assert.deepStrictEqual(jhByName([H, r], JH_COLS.dirette, "Dirette")[1], ["SÌ","OGGI","21:00","1:00","Titolo","Sub","https://youtu.be/x","JH TV",""]);
});
t("maiuscole, accenti e spiegazioni tra parentesi non contano; «Titolo» non prende «Sottotitolo»", () => {
  const H = ["SOTTOTITOLO","titolo (italiano)","Attivà","DATA","ora inizio","durata prevista","link della diretta youtube","canale","on demand"];
  assert.deepStrictEqual(quiet(() => jhColIdx(H, JH_COLS.dirette))[0], [2,3,4,5,1,0,6,7,8]);
});
t("intestazione mancante: posizione storica e un avviso in console", () => {
  const [I, w] = quiet(() => jhColIdx(["Data","Nome","Tipo","Messaggio","Risposta di JH TV","Fissato"], JH_COLS.community, "Community"));
  assert.deepStrictEqual(I, id(6)); assert.strictEqual(w.length, 1); assert.match(w[0], /Community.*In evidenza/);
});
t("colonne facoltative in fondo (Cast, Anno) assenti: nessun avviso", () => {
  const [I, w] = quiet(() => jhColIdx(VERE.libreria.slice(0, 14), JH_COLS.libreria, "Libreria"));
  assert.deepStrictEqual(I, id(16)); assert.deepStrictEqual(w, []);
});
t("foglio vuoto o solo intestazione: nessun errore", () => {
  assert.deepStrictEqual(jhByName([], JH_COLS.community), []);
  assert.strictEqual(jhByName([VERE.community], JH_COLS.community).length, 1);
});
console.log(fail ? `\n${fail} prove fallite` : "\nColonne per nome: tutte le prove superate");
process.exit(fail ? 1 : 0);
