// Test del motore del palinsesto con date fisse. Esegui: node tests/palinsesto.test.js
process.env.TZ = "Europe/Rome"; // le date del palinsesto sono in ora italiana
// Le funzioni vengono lette direttamente da js/jhtv-main.js: se cambi il motore, i test lo verificano.
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "..", "js", "jhtv-main.js"), "utf8");
function grab(startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  if (a < 0) throw new Error("Marcatore non trovato: " + startMarker);
  const b = src.indexOf(endMarker, a);
  if (b < 0) throw new Error("Fine non trovata: " + endMarker);
  return src.slice(a, b);
}
// Blocchi puri del motore: calendario, ordine dei generi, hash deterministico.
const code = [
  grab("const DYN_START=", "const pubDn"),
  grab("function h32(", "let JH3=null"),
].join("\n");
const ctx = { Date, Math, console };
vm.createContext(ctx);
vm.runInContext(code + "\n;this.genOrder=genOrder;this.h32=h32;this.dnum=dnum;this.GEN5=GEN5;this.DYN_START=DYN_START;", ctx);
const { genOrder, h32, dnum, GEN5, DYN_START } = ctx;

let fail = 0;
function t(name, fn) {
  try { fn(); console.log("OK   " + name); }
  catch (e) { fail++; console.log("FAIL " + name + "\n     " + e.message); }
}
const day = (y, m, d) => new Date(y, m - 1, d, 12);

t("h32 è deterministico e a 32 bit", () => {
  assert.strictEqual(h32("abc"), h32("abc"));
  assert.ok(h32("abc") >= 0 && h32("abc") < 2 ** 32);
  assert.notStrictEqual(h32("abc"), h32("abd"));
});

t("dnum: stesso giorno = stesso numero, giorni consecutivi = +1", () => {
  assert.strictEqual(dnum(day(2026, 12, 16)), dnum(new Date(2026, 11, 16, 23, 59)));
  assert.strictEqual(dnum(day(2026, 12, 17)) - dnum(day(2026, 12, 16)), 1);
});

t("genOrder: ogni giorno è una permutazione dei 5 generi", () => {
  for (let d = 0; d < 60; d++) {
    const o = genOrder(dnum(day(2026, 12, 16)) + d);
    assert.strictEqual(o.length, 5);
    assert.deepStrictEqual([...o].sort(), [...GEN5].sort());
  }
});

t("genOrder: «ragazzi e giovani» non va mai nella 4ª fascia (prima serata)", () => {
  for (let d = 0; d < 60; d++) {
    const o = genOrder(dnum(day(2026, 12, 16)) + d);
    assert.notStrictEqual(o[3], "ragazzi e giovani", "giorno +" + d);
  }
});

t("genOrder: l'ordine cambia rispetto al giorno prima (nelle prime 4 fasce)", () => {
  let same = 0;
  for (let d = 1; d < 60; d++) {
    const a = genOrder(dnum(day(2026, 12, 16)) + d).slice(0, 4).join("|");
    const b = genOrder(dnum(day(2026, 12, 16)) + d - 1).slice(0, 4).join("|");
    if (a === b) same++;
  }
  assert.ok(same <= 2, "troppi giorni uguali al precedente: " + same);
});

t("genOrder: stesso giorno, stesso risultato (deterministico)", () => {
  const n = dnum(day(2026, 12, 20));
  assert.deepStrictEqual(genOrder(n), genOrder(n));
});

t("genOrder: valori fissi per 14 giorni (regressione)", () => {
  // Se cambi il motore e questi valori cambiano, è una modifica del palinsesto: va decisa di proposito.
  // Primo avvio: lo snapshot viene creato in tests/fixtures/palinsesto-genOrder.json (da committare).
  const file = path.join(__dirname, "fixtures", "palinsesto-genOrder.json");
  const cur = {};
  for (let d = 0; d < 14; d++) {
    const dt = new Date(2026, 11, 16 + d, 12);
    const k = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
    cur[k] = genOrder(dnum(dt)).join("|");
  }
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(cur, null, 2));
    console.log("     (snapshot creato: tests/fixtures/palinsesto-genOrder.json)");
    return;
  }
  const snap = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const k of Object.keys(cur)) assert.strictEqual(cur[k], snap[k], "data " + k);
});

t("DYN_start: il motore dinamico parte il 16/12/2026", () => {
  assert.strictEqual(DYN_START.getFullYear(), 2026);
  assert.strictEqual(DYN_START.getMonth(), 11);
  assert.strictEqual(DYN_START.getDate(), 16);
});

console.log(fail ? "\n" + fail + " test falliti" : "\nTutti i test del palinsesto superati");
process.exit(fail ? 1 : 0);
