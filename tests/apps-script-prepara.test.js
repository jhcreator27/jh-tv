// Prova della preparazione automatica del progetto Apps Script. Esegui: node tests/apps-script-prepara.test.js
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path");
const { prepara } = require("../tools/apps-script/prepara.js");
const SRC = path.join(__dirname, "..", "tools", "apps-script", "Libreria.gs");
const progetto = files => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "gas-"));
  for (const [n, c] of Object.entries({ "appsscript.json": "{}", ...files })) fs.writeFileSync(path.join(d, n), c);
  return d;
};
let fail = 0;
const t = (n, f) => { try { f(); console.log("OK   " + n) } catch (e) { fail++; console.log("FAIL " + n + "\n     " + e.message) } };

t("la vecchia copia incollata in Codice viene sostituita, gli altri file restano", () => {
  const d = progetto({ "Codice.js": "function doGet(e){}\nfunction applica(raw){}\n", "Altro.js": "function mio(){}\n" });
  assert.deepStrictEqual(prepara(d, SRC), ["Codice.js"]);
  assert.deepStrictEqual(fs.readdirSync(d).sort(), ["Altro.js", "Libreria.js", "appsscript.json"]);
  assert.strictEqual(fs.readFileSync(path.join(d, "Libreria.js"), "utf8"), fs.readFileSync(SRC, "utf8"));
  prepara(d, SRC); // due volte: il servizio YouTube si aggiunge una volta sola
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(d, "appsscript.json"), "utf8")).dependencies.enabledAdvancedServices, [{ userSymbol: "YouTube", serviceId: "youtube", version: "v3" }]);
});
t("progetto con un'altra doGet: si ferma senza toccare niente", () => {
  const d = progetto({ "Codice.js": "function doGet(e){ return 'altro' }\n" });
  assert.throws(() => prepara(d, SRC), /doGet/);
  assert.deepStrictEqual(fs.readdirSync(d).sort(), ["Codice.js", "appsscript.json"]);
});
t("senza appsscript.json non pubblica", () => {
  const d = progetto({}); fs.unlinkSync(path.join(d, "appsscript.json"));
  assert.throws(() => prepara(d, SRC), /appsscript/);
});
console.log(fail ? `\n${fail} prove fallite` : "\nPreparazione Apps Script: tutte le prove superate");
process.exit(fail ? 1 : 0);
