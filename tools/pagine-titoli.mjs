// Pagine dei titoli per Google e per le anteprime dei link condivisi: guarda/<ID>.html, guarda/index.html e sitemap.xml.
// Legge la Libreria con le stesse regole del sito (Attivo, Diritti, «solo autorizzati»). Gira ogni giorno su GitHub (.github/workflows/pagine-titoli.yml).
// Uso: node tools/pagine-titoli.mjs [libreria.csv] [cartella di uscita]
import { createRequire } from "node:module";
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
  const google = /propri|autorizzazione|creative|licenz/i.test(dir);
  const g = pub.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const da = creator || (sub.match(/(?:^|·)\s*(?:dal canale|da)\s+([^·]+?)\s*$/i) || [])[1] || (/originals/i.test(tipo) ? "JH STUDIOS" : "");
  L.push({ id, google, titolo: titolo.replace(/^🎄\s*/, ""), sub, sec: secondi(dur), tipo, cat: (gen.split(/[,;|]/)[0] || "Altri programmi").trim(), da, trama, cast, anno, data: g ? `${g[3]}-${g[2].padStart(2, "0")}-${g[1].padStart(2, "0")}` : "" });
}
if (L.length < 20) throw new Error(`Solo ${L.length} titoli: non tocco le pagine esistenti`);

const CSS = `*{box-sizing:border-box}body{margin:0;background:#07070a;color:#f4f1ed;font:17px/1.6 Inter,system-ui,sans-serif}a{color:inherit}header,main,footer{max-width:1080px;margin:0 auto;padding:16px 20px}header{display:flex;align-items:center;gap:8px}header a{display:flex;align-items:center;min-height:44px;padding:0 10px;text-decoration:none;font-weight:700}header img{height:40px;width:auto}h1{font-size:clamp(28px,5vw,46px);line-height:1.12;margin:18px 0 8px;letter-spacing:-.02em}h2{font-size:22px;margin:40px 0 14px}.hero{position:relative;display:block;border-radius:18px;overflow:hidden;background:#17171c;aspect-ratio:16/9}.hero img{width:100%;height:100%;object-fit:cover;display:block}.hero span{position:absolute;inset:auto auto 18px 18px}.b{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:999px;background:#f60;color:#0b0b0b;font-weight:800;text-decoration:none}.b2{background:none;color:#fff;border:1px solid #55555f}.az{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.m,small{color:#b7b3b0}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:18px;list-style:none;margin:0;padding:0}.g a{text-decoration:none;font-weight:700;line-height:1.35;display:block}.g img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;background:#17171c;display:block;margin-bottom:8px}.g small{display:block;font-weight:400}a:focus-visible{outline:3px solid #f60;outline-offset:3px}footer{color:#b7b3b0;font-size:14px;margin-top:40px;border-top:1px solid #24242d}@media(max-width:560px){.g{grid-template-columns:1fr 1fr;gap:16px 12px;font-size:15px}.az .b{width:100%}}`;
const pagina = ({ title, desc, url, img, tipo, ld, corpo, google = true }) => `<!doctype html>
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
<meta property="og:site_name" content="JH TV">
<meta property="og:locale" content="it_IT">
<meta property="og:type" content="${tipo}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${json(ld)}</script>
<style>${CSS}</style>
</head>
<body>
<header><a href="/" aria-label="JH TV, Home"><img src="/logo-bug.png" alt="JH TV" width="40" height="40"></a><a href="/#top">Diretta</a><a href="/#ondemand">On Demand</a></header>
<main>
${corpo}
</main>
<footer><p>I video sono riprodotti con il player ufficiale di YouTube. Diritti e visualizzazioni restano ai canali e agli autori originali. <a href="/#legale">Note legali e diritti</a> · <a href="/#contatti">Contatti</a> · <a href="/privacy.html">Privacy</a></p><p>Un progetto <b>JH STUDIOS</b> · JH NETWORK</p></footer>
</body>
</html>
`;
const scheda = x => `<li><a href="/guarda/${x.id}.html"><img src="https://i.ytimg.com/vi/${x.id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy">${esc(x.titolo)}<small>${esc([x.cat, durata(x.sec)].filter(Boolean).join(" · "))}</small></a></li>`;
const dir = `${out}/guarda`;
mkdirSync(dir, { recursive: true });
for (const [n, x] of L.entries()) {
  const url = `${SITE}/guarda/${x.id}.html`, img = `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`;
  const meta = [x.cat, x.anno, durata(x.sec), /adulti/i.test(x.tipo) ? "VM 14" : ""].filter(Boolean).join(" · ");
  const desc = (x.trama || `${x.titolo}${x.sub ? " – " + x.sub : ""}. Guardalo gratis in streaming su JH TV, senza registrazione.`).slice(0, 300);
  const simili = L.slice(n + 1).concat(L.slice(0, n)).filter(y => y.cat === x.cat).slice(0, 8);
  const ld = { "@context": "https://schema.org", "@type": "VideoObject", name: x.titolo, description: desc, thumbnailUrl: [img], embedUrl: `https://www.youtube-nocookie.com/embed/${x.id}`, inLanguage: "it", isAccessibleForFree: true };
  if (x.data) ld.uploadDate = x.data;
  if (x.sec) ld.duration = `PT${Math.floor(x.sec / 3600)}H${Math.floor(x.sec % 3600 / 60)}M${x.sec % 60}S`;
  if (x.da) ld.creator = { "@type": "Organization", name: x.da };
  writeFileSync(`${dir}/${x.id}.html`, pagina({ title: `${x.titolo} · guarda gratis su JH TV`, desc, url, img, tipo: "video.other", ld, google: x.google, corpo: `<a class="hero" href="/#guarda/${x.id}" aria-label="Guarda ${esc(x.titolo)}"><img src="${img}" alt="" width="480" height="360"><span class="b">▶ Guarda gratis</span></a>
<h1>${esc(x.titolo)}</h1>
<p class="m">${esc(meta)}${x.da ? ` · di ${esc(x.da)}` : ""}</p>
<p>${esc(x.trama || x.sub)}</p>
${x.cast ? `<p class="m">Con ${esc(x.cast)}</p>\n` : ""}<div class="az"><a class="b" href="/#guarda/${x.id}">▶ Guarda gratis</a><a class="b b2" href="/#top">Guarda la diretta TV</a></div>
${simili.length ? `<h2>Guarda anche</h2><ul class="g">${simili.map(scheda).join("")}</ul>\n` : ""}<p><a href="/guarda/">Tutti i film e i programmi ›</a></p>` }));
}
// le notizie di JH NEWS (tools/pagine-notizie.mjs, che gira prima)
const notizie = existsSync(`${out}/notizie`) ? readdirSync(`${out}/notizie`).filter(f => f.endsWith(".html")).sort().map(f => "/notizie/" + f) : [];
const cat = [...new Set(L.map(x => x.cat))].sort((a, b) => a.localeCompare(b, "it"));
writeFileSync(`${dir}/index.html`, pagina({ title: "Film, serie e documentari gratis · JH TV", desc: `${L.length} film, serie, documentari e cortometraggi da guardare gratis in streaming su JH TV, senza registrazione.`, url: `${SITE}/guarda/`, img: `${SITE}/screen-wide.jpg`, tipo: "website",
  ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Film, serie e documentari gratis su JH TV", url: `${SITE}/guarda/`, inLanguage: "it" },
  corpo: `<h1>Film, serie e documentari gratis</h1><p class="m">${L.length} titoli da guardare quando vuoi, senza registrazione.</p>\n${cat.map(c => `<h2>${esc(c)}</h2><ul class="g">${L.filter(x => x.cat === c).map(scheda).join("")}</ul>`).join("\n")}` }));
for (const f of readdirSync(dir)) if (f !== "index.html" && !visti.has(f.replace(/\.html$/, ""))) unlinkSync(`${dir}/${f}`);
writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["/", "/news.html", "/guarda/", ...notizie, ...L.filter(x => x.google).map(x => `/guarda/${x.id}.html`)].map(u => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`${L.length} pagine dei titoli (${L.filter(x => x.google).length} anche per Google), ${cat.length} categorie`);
