// Prove sulla divisione dello script principale in parti (js/main/). Esegui: node tests/main-parti.test.js
const assert = require("assert"), fs = require("fs"), path = require("path");
const { build } = require("../tools/build-main.js");
const DIR = path.join(__dirname, "..", "js", "main");
let fail = 0;
const t = (n, f) => { try { f(); console.log("OK   " + n) } catch (e) { fail++; console.log("FAIL " + n + "\n     " + e.message) } };
const parts = fs.readdirSync(DIR).filter(f => f.endsWith(".js")).sort();

t("js/jhtv-main.js è ricomposto dalle parti attuali", () =>
  assert.ok(fs.readFileSync(path.join(__dirname, "..", "js", "jhtv-main.js"), "utf8") === build(), "lancia: node tools/build-main.js"));
t("ogni parte ha un nome numerato e sta in piedi da sola", () => {
  for (const f of parts) { assert.match(f, /^\d\d-[\w-]+\.js$/, f); new Function(fs.readFileSync(path.join(DIR, f), "utf8")); }
});
t("verso l'esterno si passa solo da 99-interfaccia (più i ganci previsti)", () => {
  const ok = new Set(["__regia", "__jhnews", "onYouTubeIframeAPIReady"]);
  for (const f of parts.filter(f => !f.startsWith("99-"))) {
    const src = fs.readFileSync(path.join(DIR, f), "utf8");
    for (const m of src.matchAll(/window\.([\w$]+)\s*=(?!=)/g)) assert.ok(ok.has(m[1]), `${f} espone window.${m[1]}: spostalo in 99-interfaccia.js`);
  }
});
t("il bundle si legge come script unico", () => new Function(build()));
console.log(fail ? `\n${fail} prove fallite` : "\nParti dello script principale: tutte le prove superate");
process.exit(fail ? 1 : 0);
