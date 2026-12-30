// Pagine delle notizie: testo e anteprima giusti, indirizzo stabile, solo attive e verificate, elenchi e tabelle.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert";
import { createServer } from "node:http";
import path from "node:path";
const d = mkdtempSync(tmpdir() + "/pn-");
const q = (r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",");
const testa = ["Attiva", "Data", "Rubrica", "Titolo", "Sommario", "Testo", "Firma", "Scade", "Fonte", "Link", "Verifica", "Da", "Quando", "Ticker", "Archivio", "Immagine"];
const riga = (o) => { const x = { a: "SÌ", t: "Prova", s: "Sommario", b: "Testo", scade: "", v: "Verificata", rubric: "Sport", date: "22 dicembre 2026", stamp: "22/12/2026 10:00", image: "https://jhtv.eu/img/news/prova.webp", ...o }; if (!Object.hasOwn(o,"date") && o.stamp) x.date=o.stamp.split(" ")[0]; return [x.a, x.date, x.rubric, x.t, x.s, x.b, "Redazione JH NEWS", x.scade, "Comune", "https://www.comune.it/", x.v, "", x.stamp, "", "", x.image]; };
const A = riga({ t: "Città: «prima» <b>notizia</b>", b: "Primo </script> paragrafo.\n\n- uno\n- due\n\nSquadra | Punti\nPalermo | 41\nModena | 39" });
const gira = (R) => { writeFileSync(d + "/n.csv", [testa, ...R].map(q).join("\n")); execFileSync("node", ["tools/pagine-notizie.mjs", d + "/n.csv", d, "2026-12-30T00:00:00Z"], { stdio: "pipe" }); return readdirSync(d + "/notizie").sort(); };
const f = "citta-prima-b-notizia-b.html";
assert.deepEqual(gira([A, riga({ t: "Spenta", a: "NO" }), riga({ t: "Da verificare", v: "Da verificare" }), riga({ t: "Scaduta", scade: "01/01/2020" }), riga({ t: "Seconda" })]), [f, "index.html", "scaduta.html", "seconda.html", "sitemap.xml"].sort());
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
assert.deepEqual(gira([riga({ t: "Nuova" }), A]), [f, "index.html", "nuova.html", "sitemap.xml"].sort());
// Service archive is readable but not indexed; historical archive stays indexed.
// Only actual new eligible articles enter the News sitemap.
const rows = [
  riga({t:"Alcamo, divieti di vetro e lattine",rubric:"Sicilia · Servizi",stamp:"29/12/2026 12:00",scade:"29/12/2026 12:30"}),
  riga({t:"Memoria di un evento storico",rubric:"Cultura",scade:"29/12/2026 12:30"}),
  riga({t:"Notizia nuova & verificata",stamp:"29/12/2026 12:00",image:""}),
  riga({t:"Notizia ancora valida",stamp:"28/12/2026 02:00",image:""}),
  riga({t:"Notizia vecchia",stamp:"27/12/2026 02:00"}),
  riga({t:"Notizia futura",stamp:"31/12/2026 12:00"}),
  riga({t:"Rettifica di una notizia",date:"26 dicembre 2026",stamp:"29/12/2026 12:00"}),
  riga({t:"Palermo, programma P.I.P.P.I.: scadenze distinte per educatori e psicologi",date:"26 dicembre 2026",stamp:"29/12/2026 12:00"}),
  riga({t:"Da non pubblicare",stamp:"29/12/2026 12:00",a:"NO"}),
];
writeFileSync(d+"/notizie/keep.txt","unrelated");
writeFileSync(d+"/notizie/keep.html","<p>unrelated HTML</p>");
gira(rows);
const get = id=>readFileSync(d+"/notizie/"+id,"utf8");
const servizio=get("alcamo-divieti-di-vetro-e-lattine.html"), storico=get("memoria-di-un-evento-storico.html"), nuova=get("notizia-nuova-verificata.html"), index=get("index.html"), sitemap=get("sitemap.xml");
assert(servizio.includes('content="noindex,follow"')&&servizio.includes("Notizia in archivio"));
assert(storico.includes('content="index,follow,max-image-preview:large"')&&storico.includes("Notizia in archivio"));
assert(nuova.includes('datetime="2026-12-29T11:00:00.000Z"')&&nuova.includes('article:published_time'));
const structured=JSON.parse(nuova.match(/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(structured.headline,"Notizia nuova & verificata");assert(!("image" in structured));assert.equal(structured.mainEntityOfPage["@id"],"https://jhtv.eu/notizie/notizia-nuova-verificata.html");
assert(index.includes('rel="canonical" href="https://jhtv.eu/notizie/"')&&index.includes('href="/notizie/notizia-nuova-verificata.html"')&&index.includes('href="/notizie/alcamo-divieti-di-vetro-e-lattine.html"'));
assert(sitemap.includes("notizia-nuova-verificata.html")&&sitemap.includes("notizia-ancora-valida.html")&&sitemap.includes("<news:title>Notizia nuova &amp; verificata</news:title>"));
for(const x of ["alcamo-divieti","memoria-di-un-evento","notizia-vecchia","notizia-futura","da-non-pubblicare","index.html"])assert(!sitemap.includes(x));
const rettifica=get("rettifica-di-una-notizia.html");
const rd=JSON.parse(rettifica.match(/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(rd.datePublished,"2026-12-26");assert.equal(rd.dateModified,"2026-12-29T11:00:00.000Z");
assert(!sitemap.includes("rettifica-di-una-notizia.html"));
const alias=get("palermo-programma-p-i-p-p-i-domande-per-educatori-e-psicologi-entro-l-11-gennaio.html");
assert(alias.includes('content="noindex,follow"')&&alias.includes('palermo-programma-p-i-p-p-i-scadenze-distinte-per-educatori-e-psicologi.html'));
assert(!sitemap.includes("domande-per-educatori-e-psicologi-entro-l-11-gennaio.html"));
assert(existsSync(d+"/notizie/keep.txt")&&existsSync(d+"/notizie/keep.html"));assert(!existsSync(d+"/notizie/notizia-futura.html"));
const home=readFileSync("news.html","utf8");assert(home.includes('rel="canonical" href="https://jhtv.eu/news.html"')&&home.includes('href="/notizie/"'));
// Stable generation: same input/clock produces byte-identical index/sitemap; empty fresh sitemap is valid.
gira(rows);assert.equal(get("index.html"),index);assert.equal(get("sitemap.xml"),sitemap);
gira([riga({t:"Notizia vecchia"})]);assert(!get("sitemap.xml").includes("<url>"));
// Exercise actual static directory entry and direct article links via an isolated local HTTP server.
const server=createServer((req,res)=>{const u=new URL(req.url,"http://127.0.0.1").pathname;const f=path.join(d,u.endsWith("/")?u+"index.html":u); if(!f.startsWith(d+"/notizie/")||!existsSync(f)){res.writeHead(404).end();return;}res.writeHead(200,{"content-type":u.endsWith(".xml")?"application/xml":"text/html; charset=utf-8"}).end(readFileSync(f));});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
try {const base="http://127.0.0.1:"+server.address().port, page=await fetch(base+"/notizie/");assert.equal(page.status,200);const html=await page.text();const href=html.match(/href="(\/notizie\/notizia-vecchia\.html)"/)[1];const article=await fetch(base+href);assert.equal(article.status,200);assert((await article.text()).includes("Notizia vecchia"));const newsMap=await fetch(base+"/notizie/sitemap.xml");assert.equal(newsMap.status,200);assert((await newsMap.text()).includes("xmlns:news"));} finally {await new Promise(r=>server.close(r));}
console.log("Tutti i test delle pagine delle notizie superati");
