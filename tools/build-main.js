// Ricompone js/jhtv-main.js dalle parti in js/main/ (in ordine di nome).
// Si modificano SOLO le parti: il file unico è generato e va nel commit insieme a loro.
// La parte 00 resta fuori dal blocco (accessibilità, globale); tutte le altre stanno nello stesso blocco { … },
// esattamente come prima: stesso ordine di esecuzione e stessi nomi condivisi tra le parti.
// Uso: node tools/build-main.js        (scrive)   ·   node tools/build-main.js --check   (esce 1 se il file è vecchio)
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "js", "main");
const OUT = path.join(ROOT, "js", "jhtv-main.js");

function build() {
  const parts = fs.readdirSync(DIR).filter(f => /^\d\d-[\w-]+\.js$/.test(f)).sort();
  if (!parts.length || !parts[0].startsWith("00-")) throw new Error("manca la parte 00 in js/main/");
  const read = f => fs.readFileSync(path.join(DIR, f), "utf8").replace(/\n*$/, "\n");
  for (const f of parts) {
    try { new Function(read(f)); } // ogni parte deve stare in piedi da sola: un errore di sintassi resta nella sua parte
    catch (e) { throw new Error(`errore di sintassi in js/main/${f}: ${e.message}`); }
  }
  return "/* JH TV: script principale. FILE GENERATO da tools/build-main.js: modifica le parti in js/main/, non questo file. */\n\n"
    + read(parts[0]) + "\n{\n"
    + parts.slice(1).map(f => `// ---- js/main/${f} ----\n` + read(f)).join("")
    + "}\n";
}

module.exports = { build };
if (require.main === module) {
  try {
    const js = build();
    if (process.argv.includes("--check")) {
      if (fs.readFileSync(OUT, "utf8") !== js) { console.error("js/jhtv-main.js non corrisponde alle parti: lancia node tools/build-main.js"); process.exit(1); }
      console.log("js/jhtv-main.js aggiornato rispetto alle parti");
    } else { fs.writeFileSync(OUT, js); console.log(`js/jhtv-main.js ricomposto (${js.length} caratteri)`); }
  } catch (e) { console.error("ERRORE: " + e.message); process.exit(1); }
}
