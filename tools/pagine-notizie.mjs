// Una pagina per ogni notizia pubblicata di JH NEWS: notizie/<id>.html, con titolo, foto e testo completo (Google e anteprime dei link condivisi).
// Fonti: scheda «Notizie» della Regia (attive e verificate) e articoli pubblicati dalla redazione (Firestore, sola lettura pubblica).
// Uso: node tools/pagine-notizie.mjs [notizie.csv] [cartella di uscita]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
process.env.TZ = "Europe/Rome";
const N = await import("../js/jhnews-comune.js"), R = await import("../js/jhnews-regia.js");
const [file, out = "."] = process.argv.slice(2), SITE = "https://jhtv.eu";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const h = (t, a = {}, ...c) => `<${t}${Object.entries(a).filter(([k]) => k !== "text").map(([k, v]) => ` ${k}="${esc(v)}"`).join("")}>${a.text != null ? esc(a.text) : ""}${c.join("")}</${t}>`;

async function redazione() {
  const r = await fetch("https://firestore.googleapis.com/v1/projects/jhtv-ba214/databases/(default)/documents:runQuery", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "articoli" }], where: { fieldFilter: { field: { fieldPath: "stato" }, op: "EQUAL", value: { stringValue: "pubblicato" } } }, limit: 500 } }) });
  if (!r.ok) throw new Error("Firestore " + r.status);
  return (await r.json()).filter((x) => x.document).map(({ document: d }) => {
    const o = { id: d.name.split("/").pop() };
    for (const [k, v] of Object.entries(d.fields || {})) o[k] = v.timestampValue ? { toMillis: () => Date.parse(v.timestampValue) } : v.stringValue ?? v.booleanValue ?? "";
    return o;
  });
}
const automatici = file ? R.fromCSV(readFileSync(file, "utf8")) : await R.fetchRegia();
let manuali = [], completo = true;
if (!file) try { manuali = await redazione(); } catch (e) { completo = false; console.log("::warning::Articoli della redazione non letti (" + e.message + "): pubblico solo le notizie della Regia"); }
const quando = (a) => N.ms(a.pubAt) || N.ms(a.updated);
const L = R.mergeNews(manuali, automatici).filter((a) => /^[\w-]+$/.test(a.id) && a.titolo).sort((a, b) => quando(b) - quando(a));

const v = createHash("sha256").update(readFileSync(new URL("../css/jhnews.css", import.meta.url))).update(readFileSync(new URL("../js/jhtv-pagine.js", import.meta.url))).digest("hex").slice(0, 8);
const vive = L.filter((a) => !a.scaduta), sezioni = N.CATS.filter(([k]) => vive.some((a) => a.cat === k)), giorno = (a) => N.dataLunga(quando(a)).replace(/ \d{4}, ore.*/, "");
const dir = `${out}/notizie`;
mkdirSync(dir, { recursive: true });
for (const a of L) {
  const url = N.urlNotizia(a), img = N.thumb(a) || SITE + "/icon512.png", desc = (a.sommario || String(a.testo || "").replace(/\s+/g, " ")).slice(0, 200);
  const enc = encodeURIComponent, txt = a.titolo + " – JH NEWS", F = N.fonti(a.fonti), poster = a.regia || a.regiaCover;
  const ld = { "@context": "https://schema.org", "@type": "NewsArticle", headline: a.titolo.slice(0, 110), description: desc, image: [img], datePublished: new Date(quando(a)).toISOString(), dateModified: new Date(N.ms(a.updated) || quando(a)).toISOString(), articleSection: N.CATN[a.cat], inLanguage: "it", mainEntityOfPage: url,
    author: { "@type": "Organization", name: a.autore || "Redazione JH NEWS" }, publisher: { "@type": "Organization", name: "JH NEWS", logo: { "@type": "ImageObject", url: SITE + "/icon512.png" } } };
  const altre = vive.filter((x) => x !== a).sort((x, y) => (y.cat === a.cat) - (x.cat === a.cat)).slice(0, 5);
  writeFileSync(`${dir}/${a.id}.html`, `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(a.titolo)} · JH NEWS</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="max-image-preview:large">
<meta property="og:site_name" content="JH NEWS">
<meta property="og:locale" content="it_IT">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(a.titolo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo-bug.png">
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/jhnews.css?v=${v}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<a class="nx-skip" href="#nx-main">Vai al contenuto</a>
<header class="nx-head"><div class="nx-mast"><a class="nx-logo" href="/news.html" aria-label="JH NEWS, prima pagina"><span>JH</span>NEWS</a><p class="nx-tag">Il quotidiano di JH TV · Palermo</p><div class="nx-act"><a class="nx-live" href="/news.html#diretta"><i aria-hidden="true"></i>Diretta TV</a></div></div>
<nav class="nx-nav" aria-label="Sezioni"><ul><li><a href="/news.html">Prima pagina</a></li>${sezioni.map(([k, t]) => `<li><a href="/news.html#sezione/${k}"${k === a.cat ? ' aria-current="true"' : ""}>${t}</a></li>`).join("")}<li><a href="/news.html#video">Video</a></li><li><a href="/news.html#archivio">Archivio</a></li></ul></nav></header>
<main id="nx-main" class="nx-main"><div class="nx-artwrap">
<article class="nx-art">
<span class="nx-kick">${a.sponsor ? h("em", { class: "nx-spons", text: "Sponsorizzato · " + a.sponsor }) : h("a", { href: "/news.html#sezione/" + a.cat, text: a.occhiello || N.CATN[a.cat] })}</span>
<h1>${esc(a.titolo)}</h1>
${a.sommario ? h("p", { class: "nx-lede", text: a.sommario }) : ""}
<p class="nx-by"><b>${esc(a.autore)}</b> · ${N.dataLunga(quando(a))}${N.ms(a.updated) - quando(a) > 600000 ? " · aggiornato " + N.dataLunga(N.ms(a.updated)) : ""} · ${N.minLettura(a.testo)} min di lettura</p>
${a.scaduta ? h("p", { class: "nx-vecchia", text: N.avvisoArchivio(a) }) : ""}
<div class="nx-share" role="group" aria-label="Ascolta e condividi"><button class="nx-listen" type="button" data-ascolta aria-pressed="false" hidden>Ascolta</button><a href="https://wa.me/?text=${enc(txt + " " + url)}" target="_blank" rel="noopener">WhatsApp</a><button type="button" data-condividi hidden>Condividi</button></div>
<p id="pgsay" class="nx-by" role="status"></p>
${a.img ? h("figure", { class: "nx-fig" + (poster ? " nx-grafica-art" : "") }, `<img src="${esc(a.img)}" alt="${esc(a.imgCap || "")}">`, a.imgCap ? h("figcaption", { text: a.imgCap }) : "") : ""}
${a.vid ? `<div class="nx-video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(a.vid)}" title="${esc(a.titolo)}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : ""}
<div class="nx-body">${N.corpo(h, a.testo).join("\n")}</div>
${F.length ? h("section", { class: "nx-src" }, h("h2", { text: "Fonti" }), h("ul", {}, ...F.map((f) => h("li", {}, f.u ? h("a", { href: f.u, target: "_blank", rel: "noopener", text: f.t }) : esc(f.t))))) : ""}
<div class="nx-share" role="group" aria-label="Condividi la notizia"><span>Ti è stata utile? Condividila</span><a href="https://wa.me/?text=${enc(txt + " " + url)}" target="_blank" rel="noopener">WhatsApp</a><a href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}" target="_blank" rel="noopener">Facebook</a><a href="https://t.me/share/url?url=${enc(url)}&amp;text=${enc(txt)}" target="_blank" rel="noopener">Telegram</a><button type="button" data-condividi hidden>Altro</button></div>
</article>
<aside class="nx-rail">${altre.length ? `<section><div class="nx-sh"><h2>Leggi anche</h2><a class="nx-more" href="/news.html">Prima pagina ›</a></div><div class="nx-side">${altre.map((x) => `<article class="nx-card small${(x.regia || x.regiaCover) && x.img ? " nx-poster" : ""}">${N.thumb(x) ? `<a class="nx-img${x.regia || x.regiaCover ? " nx-grafica" : ""}" href="/notizie/${x.id}.html" tabindex="-1" aria-hidden="true"><img src="${esc(N.thumb(x))}" alt="" loading="lazy"></a>` : ""}<div class="nx-ctx"><span class="nx-kick">${esc(x.occhiello || N.CATN[x.cat])}</span><h3><a href="/notizie/${x.id}.html">${esc(x.titolo)}</a></h3><small class="nx-meta">${giorno(x)}</small></div></article>`).join("")}</div></section>` : ""}
<a class="nx-tvcta" href="/news.html#diretta"><i class="nx-dot" aria-hidden="true"></i><span><b>JH NEWS è in diretta</b>Il canale è in onda 24 ore su 24</span><em>Guarda</em></a></aside>
</div></main>
<footer class="nx-foot"><p class="nx-copy">JH NEWS · JH STUDIOS, Palermo · <a href="/news.html">Prima pagina</a> · <a href="/">JH TV</a> · <a href="/privacy.html">Privacy</a></p></footer>
<script src="/js/jhtv-pagine.js?v=${v}" defer></script>
</body>
</html>
`);
}
// Toglie le pagine delle notizie ritirate («Attiva» = NO); quelle scadute restano, con l'avviso. Se Firestore non risponde restano quelle della redazione (id di 20 lettere e numeri)
const pagine = new Set(L.map((a) => a.id + ".html"));
for (const f of readdirSync(dir)) if (!pagine.has(f) && (completo || !/^[A-Za-z0-9]{20}\.html$/.test(f))) unlinkSync(`${dir}/${f}`);
console.log(`${L.length} pagine delle notizie`);
