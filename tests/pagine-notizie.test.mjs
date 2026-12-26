// Pagine delle notizie: testo e anteprima giusti, indirizzo stabile, solo attive e verificate, elenchi e tabelle.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert";
const d = mkdtempSync(tmpdir() + "/pn-");
const q = (r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",");
const testa = ["Attiva", "Data", "Rubrica", "Titolo", "Sommario", "Testo", "Firma", "Scade", "Fonte", "Link", "Verifica", "Da", "Quando", "Ticker", "Archivio", "Immagine"];
const riga = (o) => { const x = { a: "SÌ", t: "Prova", s: "Sommario", b: "Testo", scade: "", v: "Verificata", ...o }; return [x.a, "22 dicembre 2026", "Sport", x.t, x.s, x.b, "Redazione JH NEWS", x.scade, "Comune", "https://www.comune.it/", x.v, "", "22/12/2026 10:00", "", "", "https://jhtv.eu/img/news/prova.webp"]; };
const A = riga({ t: "Città: «prima» <b>notizia</b>", b: "Primo </script> paragrafo.\n\n- uno\n- due\n\nSquadra | Punti\nPalermo | 41\nModena | 39" });
const gira = (R) => { writeFileSync(d + "/n.csv", [testa, ...R].map(q).join("\n")); execFileSync("node", ["tools/pagine-notizie.mjs", d + "/n.csv", d], { stdio: "pipe" }); return readdirSync(d + "/notizie").sort(); };
const f = "citta-prima-b-notizia-b.html";
assert.deepEqual(gira([A, riga({ t: "Spenta", a: "NO" }), riga({ t: "Da verificare", v: "Da verificare" }), riga({ t: "Scaduta", scade: "01/01/2020" }), riga({ t: "Seconda" })]), [f, "scaduta.html", "seconda.html"]);
const sc = readFileSync(`${d}/notizie/scaduta.html`, "utf8");
assert(sc.includes("Notizia in archivio: è del 22 dicembre 2026") && sc.includes(">Seconda</a>"));
const p = readFileSync(`${d}/notizie/${f}`, "utf8");
assert(p.includes('og:image" content="https://jhtv.eu/img/news/prova.webp"') && p.includes('canonical" href="https://jhtv.eu/notizie/citta-prima-b-notizia-b.html"'));
assert(!p.includes("Notizia in archivio") && !p.includes(">Scaduta</a>"));
assert(!p.includes("<b>notizia") && p.includes("Primo &lt;/script&gt; paragrafo."));
assert(p.includes("<li>uno</li><li>due</li>") && p.includes('<th scope="col">Squadra</th>') && p.includes("<td>41</td>"));
assert.equal(JSON.parse(p.match(/ld\+json">(.*?)<\/script>/s)[1]).datePublished, "2026-12-22T09:00:00.000Z");
assert(p.includes("data-ascolta") && p.includes('href="/news.html#sezione/sport" aria-current="true"') && !p.includes("#sezione/cultura"));
// spostare le righe non cambia l'indirizzo; una notizia tolta perde la pagina
assert.deepEqual(gira([riga({ t: "Nuova" }), A]), [f, "nuova.html"]);
console.log("Tutti i test delle pagine delle notizie superati");
