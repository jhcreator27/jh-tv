// Pagine dei titoli per Google e per le anteprime dei link condivisi: guarda/<ID>.html, guarda/index.html e sitemap.xml.
// Legge la Libreria con le stesse regole del sito (Attivo, Diritti, «solo autorizzati»). Gira ogni giorno su GitHub (.github/workflows/pagine-titoli.yml).
// Uso: node tools/pagine-titoli.mjs [libreria.csv] [cartella di uscita]
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {generateOriginals} from "./pagine-originals.mjs";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, existsSync } from "node:fs";
const { jhByName, JH_COLS } = createRequire(import.meta.url)("../js/jhtv-colonne.js");
const SHEET = "1k0RfKEsp_eAr22Et5erWKmaRquF-YmmuaOEw4fY2IEc", SITE = "https://jhtv.eu";
const [file, out = "."] = process.argv.slice(2);

export function parseCSV(t) {
  const R = []; let r = [], c = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const k = t[i];
    if (q) { if (k === '"') { if (t[i + 1] === '"') { c += k; i++; } else q = false; } else c += k; }
    else if (k === '"') q = true; else if (k === ",") { r.push(c); c = ""; }
    else if (k === "\n") { r.push(c); R.push(r); r = []; c = ""; } else if (k !== "\r") c += k;
  }
  if (c || r.length) { r.push(c); R.push(r); }
  return R;
}
async function foglio(nome) {
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:csv&sheet=${nome}&headers=1`);
  const t = await r.text();
  if (!r.ok || /^\s*</.test(t)) throw new Error(`Foglio ${nome} non leggibile (${r.status})`);
  return parseCSV(t);
}
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const json = o => JSON.stringify(o).replace(/</g, "\\u003c");
const vidId = u => { u = String(u || "").trim(); if (/^[\w-]{11}$/.test(u)) return u; if (/\/playlist\?/.test(u)) return ""; const m = u.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/); return m ? m[1] : ""; };
const secondi = t => { const m = String(t || "").match(/(\d+):(\d{2})(?::(\d{2}))?/); return m ? m[1] * 3600 + m[2] * 60 + +(m[3] || 0) : 0; };
const durata = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return s ? (h ? h + " h " : "") + (m ? m + " min" : "") : ""; };

const libreria = file ? parseCSV(readFileSync(file, "utf8")) : await foglio("Libreria");
const impostazioni = file ? [] : await foglio("Impostazioni");
const soloAutorizzati = impostazioni.some(r => /autorizzati/i.test(r[0] || "") && /^s[iì]/i.test(String(r[1] || "").trim()));
const NOOD = /solo\s*(in\s*)?(tv|diretta|onda)|no\s*on\s*demand|niente\s*on\s*demand/i;
const dirOk = d => { d = String(d || "").toLowerCase(); return !/non autorizzat|bloccat/.test(d) && !NOOD.test(d) && (!soloAutorizzati || /propri|autorizzazione|creative|licenz/.test(d)); };
const visti = new Set(), L = [];
for (const r of jhByName(libreria, JH_COLS.libreria, "Libreria").slice(1)) {
  const [titolo, sub, link, dur, , tipo, attivo, , gen, dir, , creator, pub, trama, cast, anno] = r.map(x => String(x || "").trim());
  const id = vidId(link);
  if (!titolo || !id || visti.has(id) || /^no$/i.test(attivo) || !dirOk(dir)) continue;
  visti.add(id);
  // Google riceve solo i titoli con diritti chiari; gli altri hanno la pagina per le anteprime dei link, ma con noindex
  const google = /propri|autorizzazione|creative|licenz/i.test(dir) && !/da verificare|in attesa|richiest[ao]|scadut|non confermat|incert|revocat|negat/i.test(dir);
  const g = pub.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const da = creator || (sub.match(/(?:^|·)\s*(?:dal canale|da)\s+([^·]+?)\s*$/i) || [])[1] || (/originals/i.test(tipo) ? "JH STUDIOS" : "");
  L.push({ id, google, own:/^(?:propri[oa]|produzione propria)$/i.test(dir), titolo: titolo.replace(/^🎄\s*/, ""), sub, sec: secondi(dur), tipo, cat: (gen.split(/[,;|]/)[0] || "Altri programmi").trim(), cats: gen.split(/[,;|]/).map(x => x.trim()).filter(Boolean), vm: /adulti/i.test(tipo), da, trama, cast, anno, data: g ? `${g[3]}-${g[2].padStart(2, "0")}-${g[1].padStart(2, "0")}` : "" });
}
if (L.length < 20) throw new Error(`Solo ${L.length} titoli: non tocco le pagine esistenti`);

const qui = f => new URL("../" + f, import.meta.url), v = createHash("sha256").update(readFileSync(qui("css/jhtv-pagine.css"))).update(readFileSync(qui("js/jhtv-pagine.js"))).digest("hex").slice(0, 8);
const pagina = ({ title, desc, url, img, tipo, ld, corpo, google = true, briciole }) => `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${google ? "" : "noindex,"}max-image-preview:large">
<meta name="theme-color" content="#07070a">
<link rel="icon" href="/icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta property="og:site_name" content="JHTV">
<meta property="og:locale" content="it_IT">
<meta property="og:type" content="${tipo}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${json(ld)}</script>
${briciole ? `<script type="application/ld+json">${json(briciole)}</script>\n` : ""}<link rel="stylesheet" href="/css/jhtv-pagine.css?v=${v}">
</head>
<body>
<a class="pg-skip" href="#contenuto">Vai al contenuto</a>
<header><a href="/" aria-label="JH TV, Home"><img src="/logo-bug.png" alt="JH TV" width="40" height="40"></a><a href="/#top">Diretta TV</a><a href="/guarda/">Film</a><a href="/originals/">JH Originals</a><a href="/news.html">JH NEWS</a></header>
<main id="contenuto">
${corpo}
<section class="pg-tv"><p><strong>JH TV è in onda adesso</strong><span class="m">Sei canali, 24 ore su 24, gratis e senza registrazione.</span></p><a class="b" href="/#top">Guarda la diretta</a></section>
</main>
<footer><p>I video sono riprodotti con il player ufficiale di YouTube. Diritti e visualizzazioni restano ai canali e agli autori originali. <a href="/#legale">Note legali e diritti</a> · <a href="/#contatti">Contatti</a> · <a href="/privacy.html">Privacy</a></p><p>Un progetto <b>JH STUDIOS</b> · JH NETWORK</p></footer>
<script src="/js/jhtv-pagine.js?v=${v}" defer></script>
</body>
</html>
`;
const slug = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const scheda = x => `<li data-k="${esc([...x.cats, x.da, x.cast, x.anno].filter(Boolean).join(" "))}"><a href="/guarda/${x.id}.html"><img src="https://i.ytimg.com/vi/${x.id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy">${esc(x.titolo)}<small>${esc([x.cat, durata(x.sec), x.vm ? "VM 14" : ""].filter(Boolean).join(" · "))}</small></a></li>`;
const dir = `${out}/guarda`;
mkdirSync(dir, { recursive: true });
for (const [n, x] of L.entries()) {
  const url = `${SITE}/guarda/${x.id}.html`, img = `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`;
  const meta = [x.cat, x.anno, durata(x.sec), x.vm ? "VM 14" : ""].filter(Boolean).join(" · ");
  const desc = (x.trama || `${x.titolo}${x.sub ? " – " + x.sub : ""}. Guardalo gratis in streaming su JH TV, senza registrazione.`).slice(0, 300);
  // affini: più categorie in comune, poi stesso canale; i film VM 14 si propongono solo dalle pagine dei film VM 14
  const punti = y => y.cats.filter(c => x.cats.includes(c)).length * 2 + (y.cat === x.cat) + (y.da && y.da === x.da ? 1 : 0);
  const simili = L.slice(n + 1).concat(L.slice(0, n)).filter(y => !y.vm || x.vm).map(y => [punti(y), y]).sort((a, b) => b[0] - a[0]).slice(0, 10).map(y => y[1]);
  const canale = x.sub.replace(/(?:^|\s*·\s*)(?:dal canale|da)\s+[^·]+$/i, "").trim();
  const ld = { "@context": "https://schema.org", "@type": "VideoObject", name: x.titolo, description: desc, thumbnailUrl: [img], embedUrl: `https://www.youtube-nocookie.com/embed/${x.id}`, inLanguage: "it", isAccessibleForFree: true };
  if (x.data) ld.uploadDate = x.data;
  if (x.sec) ld.duration = `PT${Math.floor(x.sec / 3600)}H${Math.floor(x.sec % 3600 / 60)}M${x.sec % 60}S`;
  if (x.da) ld.creator = { "@type": "Organization", name: x.da };
  const briciole = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Film e programmi", `${SITE}/guarda/`], [x.cat, `${SITE}/guarda/#${slug(x.cat)}`], [x.titolo, url]].map(([name, item], k) => ({ "@type": "ListItem", position: k + 1, name, item })) };
  writeFileSync(`${dir}/${x.id}.html`, pagina({ title: `${x.titolo} · guarda gratis su JH TV`, desc, url, img, tipo: "video.other", ld, briciole, google: x.google, corpo: `<div class="pg-hero" data-video="${x.id}"><a class="pg-play" href="/#guarda/${x.id}" aria-label="Guarda ${esc(x.titolo)}"><img src="${img}" alt="" width="480" height="360" fetchpriority="high"><b>Guarda gratis</b></a></div>
<div class="pg-info"><div>
<p class="pg-cr"><a href="/guarda/">Film e programmi</a> › <a href="/guarda/#${slug(x.cat)}">${esc(x.cat)}</a></p>
<h1>${esc(x.titolo)}</h1>
<p class="m">${esc([x.anno, durata(x.sec), x.vm ? "VM 14" : "", x.da ? "di " + x.da : ""].filter(Boolean).join(" · "))}</p>
${x.trama || canale ? `<p>${esc(x.trama || canale)}</p>\n` : ""}${x.cast ? `<p class="m">Con ${esc(x.cast)}</p>\n` : ""}${x.vm ? `<p class="m">Contenuto consigliato a un pubblico dai 14 anni in su.</p>\n` : ""}</div><div>
<div class="pg-az"><button class="b b2" type="button" data-lista aria-pressed="false" hidden>＋ La mia lista</button><button class="b b2" type="button" data-condividi hidden>Condividi</button><a class="b b2" href="/#guarda/${x.id}">Commenti e Mi piace</a></div>
<p id="pgsay" role="status"></p></div></div>
<section id="anche"><h2>Guarda anche</h2><ul class="g">${simili.map(scheda).join("")}</ul></section>` }));
}
// le notizie di JH NEWS (tools/pagine-notizie.mjs, che gira prima)
const notizie = existsSync(`${out}/notizie`) ? readdirSync(`${out}/notizie`).filter(f => /^[\w-]+\.html$/.test(f)).sort().flatMap(f => {
  const relative = f === "index.html" ? "/notizie/" : "/notizie/" + f;
  const html = readFileSync(`${out}/notizie/${f}`, "utf8");
  // Include only actual canonical generated pages, not expired service noindex or unrelated HTML.
  if (!html.includes(`<link rel="canonical" href="${SITE}${relative}">`) || /<meta name="robots" content="[^"]*\bnoindex\b[^"]*">/i.test(html)) return [];
  return [relative];
}) : [];
const cat = [...new Set(L.map(x => x.cat))].map(c => [c, L.filter(x => x.cat === c).length]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "it")).map(c => c[0]);
writeFileSync(`${dir}/index.html`, pagina({ title: "Film, serie e documentari gratis · JH TV", desc: `${L.length} film, serie, documentari e cortometraggi da guardare gratis in streaming su JH TV, senza registrazione.`, url: `${SITE}/guarda/`, img: `${SITE}/screen-wide.jpg`, tipo: "website",
  ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Film, serie e documentari gratis su JH TV", url: `${SITE}/guarda/`, inLanguage: "it" },
  corpo: `<div class="pg-testa"><h1>Film, serie e documentari gratis</h1><p class="m">${L.length} titoli da guardare quando vuoi, senza registrazione.</p>
<form class="pg-cerca" role="search" hidden><input id="pgq" type="search" placeholder="Titolo, attore, genere o canale" aria-label="Cerca nel catalogo" autocomplete="off"></form><p id="pgsay" role="status"></p></div>
<nav class="pg-chips" aria-label="Categorie"><a href="#">Tutti</a>${cat.map(c => `<a href="#${slug(c)}">${esc(c)} <i>${L.filter(x => x.cat === c).length}</i></a>`).join("")}</nav>
${cat.map(c => `<section class="pg-cat" id="c-${slug(c)}"><h2>${esc(c)} <a class="pg-tutti" href="#${slug(c)}" hidden>Vedi tutti</a></h2><ul class="g">${L.filter(x => x.cat === c).map(scheda).join("")}</ul></section>`).join("\n")}` }));
for (const f of readdirSync(dir)) if (f !== "index.html" && !visti.has(f.replace(/\.html$/, ""))) unlinkSync(`${dir}/${f}`);
const originals=generateOriginals({root:fileURLToPath(new URL("../",import.meta.url)),out,originalLinks:L.filter(x=>x.google&&(/^\s*(?:JH\s+)?Originals\s*$/i.test(x.tipo)||x.own&&/^JH\s*STUDIOS$/i.test(x.da))).map(x=>({id:x.id,title:x.titolo,indexApproved:true}))});
writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["/", "/news.html", "/social.html", "/guarda/", "/talk.html", "/meteo.html", ...notizie, ...originals, ...L.filter(x => x.google).map(x => `/guarda/${x.id}.html`)].map(u => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`${L.length} pagine dei titoli (${L.filter(x => x.google).length} anche per Google), ${cat.length} categorie`);
