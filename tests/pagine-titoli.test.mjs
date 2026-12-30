// Pagine dei titoli: anteprima giusta, niente pagine per titoli esclusi, a Google solo i diritti chiari.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert";
const d = mkdtempSync(tmpdir() + "/pt-");
const testa = "Titolo,Sottotitolo e canale,Video YouTube (link),Durata,Fascia,Tipo,Attivo,Note,Categorie,Diritti,In evidenza,Creator,Data di pubblicazione,Trama,Cast,Anno";
const riga = (n, id, attivo, diritti, titolo) => `"${titolo || "Film " + n}",Prova · da Canale,https://youtu.be/${id},1:30:05,Film,${n % 7 === 6 ? "Adulti" : "Normale"},${attivo},,Azione,${diritti},,,05/11/2026,,,`;
const id = n => "TESTvideo" + String(n).padStart(2, "0");
const righe = [testa, riga(0, id(0), "SÌ", "Proprio", 'Il <b>""re""</b> & la </script>'), riga(1, id(1), "SÌ", "Da verificare"), riga(2, id(2), "NO", "Proprio"), riga(3, id(3), "SÌ", "Bloccato"), riga(4, id(4), "SÌ", "Solo diretta")];
for (let i = 5; i < 30; i++) righe.push(riga(i, id(i), "SÌ", i===5?"Licenza da verificare":i===6?"Autorizzazione richiesta":"Da verificare"));
writeFileSync(d + "/l.csv", righe.join("\n"));
mkdirSync(d + "/guarda"); writeFileSync(d + "/guarda/VECCHIOfilm.html", "x");
mkdirSync(d + "/notizie");
writeFileSync(d + "/notizie/index.html", '<link rel="canonical" href="https://jhtv.eu/notizie/"><meta name="robots" content="index,follow">');
writeFileSync(d + "/notizie/news.html", '<link rel="canonical" href="https://jhtv.eu/notizie/news.html"><meta name="robots" content="index,follow">');
writeFileSync(d + "/notizie/expired.html", '<link rel="canonical" href="https://jhtv.eu/notizie/expired.html"><meta name="robots" content="noindex,follow">');
writeFileSync(d + "/notizie/unrelated.html", "<p>Not a canonical article</p>");
const gira = f => execFileSync("node", ["tools/pagine-titoli.mjs", f, d], { stdio: "pipe" });
gira(d + "/l.csv");
const leggi = n => readFileSync(`${d}/guarda/${id(n)}.html`, "utf8"), p = leggi(0);
assert(p.includes(`og:image" content="https://i.ytimg.com/vi/${id(0)}/hqdefault.jpg`) && p.includes(`href="/#guarda/${id(0)}"`));
assert(p.includes("Il &lt;b&gt;&quot;re&quot;") && !p.includes("<b>\"re"));
const ld = JSON.parse(p.match(/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(ld.duration, "PT1H30M5S"); assert.equal(ld.uploadDate, "2026-11-05");
assert(!p.includes("noindex") && leggi(1).includes('content="noindex,'));
for (const n of [2, 3, 4]) assert(!existsSync(`${d}/guarda/${id(n)}.html`), "titolo escluso con una pagina: " + n);
assert(!existsSync(d + "/guarda/VECCHIOfilm.html"));
const sm = readFileSync(d + "/sitemap.xml", "utf8"); assert(sm.includes("/guarda/" + id(0)) && !sm.includes(id(1)));
for(const n of [5,6]){assert(leggi(n).includes('content="noindex,'));assert(!sm.includes(id(n)));}
assert(sm.includes("/talk.html") && sm.includes("/meteo.html"));
assert(sm.includes("<loc>https://jhtv.eu/notizie/</loc>")&&sm.includes("/notizie/news.html")&&!sm.includes("/notizie/index.html")&&!sm.includes("/notizie/expired.html")&&!sm.includes("/notizie/unrelated.html"));
// il video parte nella pagina; un film VM 14 non si propone dalle pagine degli altri
assert(p.includes(`data-video="${id(0)}"`) && p.includes("BreadcrumbList") && /jhtv-pagine\.js\?v=[0-9a-f]{8}/.test(p));
assert(!p.split('id="anche"')[1].includes("VM 14") && leggi(6).split('id="anche"')[1].includes("VM 14"));
writeFileSync(d + "/vuoto.csv", testa); assert.throws(() => gira(d + "/vuoto.csv")); assert(existsSync(`${d}/guarda/${id(0)}.html`));
console.log("Tutti i test delle pagine dei titoli superati");
