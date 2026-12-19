// Inserimento di un film con la STESSA logica della Regia (Libreria.gs): stessi controlli, stessi doppioni, stessa riga.
// Serve quando un titolo arriva in chat: si leggono le schede, si calcola qui e si scrive esattamente ciò che esce.
// Uso: node tools/apps-script/aggiungi.js <libreria.json> <richieste.json> '<dati JSON>' [gg/mm/aaaa]
//   libreria.json / richieste.json: valori delle schede (array di righe, o l'oggetto {values} dell'API Sheets).
//   dati: come il modulo della Regia: title, channel, category ("A, B"), seconds o duration "h:mm:ss", url,
//         facoltativi fascia, tipo, label, note, studio, own, creator.
// Esce con codice 1 e il motivo se i dati non passano i controlli o il film è già in Libreria.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = { module: { exports: {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "Libreria.gs"), "utf8"), ctx);
const S = ctx.module.exports;

const col = n => { let s = ""; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
const rowsOf = f => { const j = JSON.parse(fs.readFileSync(f, "utf8")); return Array.isArray(j) ? j : j.values || []; };
const secs = d => { const p = String(d).trim().split(":").map(Number); return p.some(isNaN) ? NaN : p.reduce((a, x) => a * 60 + x, 0); };
const oggi = () => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());

function aggiungi(lib, rq, dati, data) {
  const p = Object.assign({ action: "add" }, dati);
  if (p.seconds == null && p.duration) p.seconds = secs(p.duration);
  const item = S.clean(p);
  const P = S.plan(lib, item, data || oggi());
  const n = lib.length + 1; // prima riga libera dopo l'ultima con contenuto, come appendRow
  const out = { msg: P.msg, libreria: { range: `Libreria!A${n}:${col(P.append.length - 1)}${n}`, values: [P.append] } };
  const R = P.rights && S.rightsPlan(rq, P.rights[0], P.rights[1]);
  if (R && R.append) out.richieste = { range: `'Richieste diritti'!A${rq.length + 1}:E${rq.length + 1}`, values: [R.append] };
  else if (R) out.richieste = { range: `'Richieste diritti'!B${R.row}`, values: [[R.contents]] };
  return out;
}

module.exports = { aggiungi };
if (require.main === module) {
  const [lib, rq, dati, data] = process.argv.slice(2);
  try { console.log(JSON.stringify(aggiungi(rowsOf(lib), rowsOf(rq), JSON.parse(dati), data), null, 1)); }
  catch (e) { console.error("NON AGGIUNTO: " + e.message); process.exit(1); }
}
