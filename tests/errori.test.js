// Registro errori: il messaggio salvato non contiene dati personali (js/jhtv-errori.js)
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../js/jhtv-errori.js", "utf8");
const m = src.match(/var clean = (function \(s\) \{[\s\S]*?\.slice\(0, 300\); \});/);
assert.ok(m, "funzione clean trovata");
const clean = eval("(" + m[1].replace(/;$/, "") + ")");
assert.strictEqual(clean("Errore per mario.rossi@gmail.com"), "Errore per [email]");
assert.strictEqual(clean("Tel 3331234567 non valido"), "Tel [n] non valido");
assert.strictEqual(clean("Failed https://jhtv.eu/js/jhtv-main.js?v=abc#x"), "Failed js/jhtv-main.js");
assert.strictEqual(clean("a\n   b"), "a b");
assert.strictEqual(clean("x".repeat(400)).length, 300);
assert.ok(/navigator\.webdriver/.test(src) && /sent >= 5/.test(src), "niente prove automatiche, massimo 5 per visita");
console.log("Tutti i test del registro errori superati");
