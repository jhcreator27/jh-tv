// Prepara il progetto Apps Script scaricato (clasp clone) prima di pubblicarlo:
// toglie le vecchie copie incollate a mano dello script Libreria (qualsiasi nome, es. Codice.gs),
// mette la versione del repository e lascia intatti gli altri file del progetto.
// Uso: node tools/apps-script/prepara.js <cartella-progetto>
const fs = require("fs");
const path = require("path");

const MARK = /^function applica\(/m; // c'è solo nello script Libreria
const funcs = src => new Set([...src.matchAll(/^function\s+([\w$]+)\s*\(/gm)].map(m => m[1]));

function prepara(dir, srcFile = path.join(__dirname, "Libreria.gs")) {
  const src = fs.readFileSync(srcFile, "utf8");
  const mine = funcs(src), tolti = [];
  for (const f of fs.readdirSync(dir)) {
    if (!/\.(js|gs)$/.test(f)) continue;
    const p = path.join(dir, f), code = fs.readFileSync(p, "utf8");
    if (MARK.test(code)) { fs.unlinkSync(p); tolti.push(f); continue; }
    const doppie = [...funcs(code)].filter(n => mine.has(n));
    // Due funzioni con lo stesso nome nello stesso progetto: Apps Script ne terrebbe una a caso.
    if (doppie.length) throw new Error(`${f} contiene già ${doppie.join(", ")}: rinomina quelle funzioni o sposta il file, poi rilancia.`);
  }
  if (!fs.existsSync(path.join(dir, "appsscript.json"))) throw new Error("manca appsscript.json: il progetto non è stato scaricato bene.");
  // Servizio YouTube per il collegamento con la playlist (si aggiunge una volta, il resto del manifesto resta com'è).
  const mf = path.join(dir, "appsscript.json"), m = JSON.parse(fs.readFileSync(mf, "utf8"));
  const servizi = ((m.dependencies ||= {}).enabledAdvancedServices ||= []);
  if (!servizi.some(x => x.serviceId === "youtube")) { servizi.push({ userSymbol: "YouTube", serviceId: "youtube", version: "v3" }); fs.writeFileSync(mf, JSON.stringify(m, null, 2)); }
  fs.writeFileSync(path.join(dir, "Libreria.js"), src);
  return tolti;
}

module.exports = { prepara };
if (require.main === module) {
  try {
    const tolti = prepara(process.argv[2]);
    console.log("Pronto: Libreria aggiornata" + (tolti.length ? ` (sostituisce ${tolti.join(", ")})` : ""));
  } catch (e) { console.error("ERRORE: " + e.message); process.exit(1); }
}
