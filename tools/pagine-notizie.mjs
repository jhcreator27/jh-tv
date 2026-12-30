// Una pagina per ogni notizia pubblicata di JH NEWS: notizie/<id>.html, con titolo, foto e testo completo (Google e anteprime dei link condivisi).
// Fonti: scheda «Notizie» della Regia (attive e verificate) e articoli pubblicati dalla redazione (Firestore, sola lettura pubblica).
// Uso: node tools/pagine-notizie.mjs [notizie.csv] [cartella di uscita]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, statSync } from "node:fs";
process.env.TZ = "Europe/Rome";
const N = await import("../js/jhnews-comune.js"), R = await import("../js/jhnews-regia.js");
const [file, out = ".", testClock] = process.argv.slice(2), SITE = "https://jhtv.eu";
const now = file && testClock ? Date.parse(testClock) : Date.now();
if (!Number.isFinite(now)) throw new Error("Data fixture non valida");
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
const automatici = file ? R.fromCSV(readFileSync(file, "utf8"), now) : await R.fetchRegia();
let manuali = [], completo = true;
if (!file) try { manuali = await redazione(); if (manuali.length >= 500) { completo = false; console.log("::warning::Limite lettura redazione raggiunto: conservo le pagine manuali non lette"); } } catch (e) { completo = false; console.log("::warning::Articoli della redazione non letti (" + e.message + "): pubblico solo le notizie della Regia"); }
const date = (x) => { const m = N.ms(x); return Number.isFinite(m) && m > 0 && m <= now ? m : 0; };
const published = (a) => date(a.originalPubAt || a.pubAt), modified = (a) => { const m = date(a.updated); return m && m >= published(a) ? m : 0; };
const quando = (a) => published(a) || modified(a);
const iso = (m) => new Date(m).toISOString();
const time = (m) => h("time", { datetime: iso(m), text: N.dataLunga(m) });
const publicationDate = (a) => a.publicationDateOnly || iso(published(a));
const publicationTime = (a) => a.publicationDateOnly ? h("time", { datetime: a.publicationDateOnly, text: N.dataLunga(published(a)).split(",")[0] }) : time(published(a));
const byline = (a) => published(a) ? "Pubblicato il " + publicationTime(a) + (modified(a) > published(a) ? " · Aggiornato il " + time(modified(a)) : "") : modified(a) ? "Aggiornato il " + time(modified(a)) : "Data di pubblicazione non disponibile";
// Noindex solo se la redazione ha impostato una scadenza E il titolo/rubrica indica esplicitamente un servizio operativo temporaneo.
const service = (a) => a.scaduta && (/\b(?:divieti|divieto|modifiche al traffico|chius[aoie] (?:al traffico|dalle|dal|fino)|erogazione idrica|sospensione (?:idrica|del servizio|dei servizi)|orari (?:dei|del|delle|sui|per)|scadenza (?:domande|iscrizioni|bando|avviso)|pass (?:ordinari|straordinari))\b/.test(R.titleKey(a.titolo)) || /\b(?:oggi|domani|stasera|fino al|fino alle|dalle ore)\b/.test(R.titleKey(a.titolo)) && /\b(?:servizi|viabilita|mobilita|avvisi)\b/.test(R.titleKey(a.occhiello || "")));
const L = R.mergeNews(manuali, automatici).filter((a) => /^[\w-]+$/.test(a.id) && a.titolo && a.stato === "pubblicato" && !(N.ms(a.pubAt) > now)).sort((a, b) => quando(b) - quando(a) || a.id.localeCompare(b.id));
if (L.some(a => a.id === "index") || new Set(L.map(a => a.id)).size !== L.length) throw new Error("ID notizia in conflitto con archivio o altra pagina");

const v = createHash("sha256").update(readFileSync(new URL("../css/jhnews.css", import.meta.url))).update(readFileSync(new URL("../js/jhtv-pagine.js", import.meta.url))).digest("hex").slice(0, 8);
const vive = L.filter((a) => !a.scaduta), sezioni = N.CATS.filter(([k]) => vive.some((a) => a.cat === k)), giorno = (a) => quando(a) ? N.dataLunga(quando(a)).replace(/ \d{4}, ore.*/, "") : "Data non disponibile";
const dir = `${out}/notizie`;
mkdirSync(dir, { recursive: true });
for (const a of L) {
  const url = N.urlNotizia(a), articleImage = /^https:\/\//.test(a.img || "") ? a.img : "", img = N.thumb(a) || SITE + "/icon512.png", desc = (a.sommario || String(a.testo || "").replace(/\s+/g, " ")).slice(0, 200);
  const enc = encodeURIComponent, txt = a.titolo + " – JH NEWS", F = N.fonti(a.fonti), poster = a.regia || a.regiaCover;
  const ld = { "@context": "https://schema.org", "@type": "NewsArticle", headline: a.titolo, description: desc,
    ...(articleImage ? { image: [articleImage] } : {}), ...(published(a) ? { datePublished: publicationDate(a) } : {}), ...(modified(a) ? { dateModified: iso(modified(a)) } : {}),
    articleSection: N.CATN[a.cat], inLanguage: "it", mainEntityOfPage: { "@type": "WebPage", "@id": url },
    ...(!a.autore || /redazione|jh news|jh studios/i.test(a.autore) ? { author: { "@type": "Organization", name: a.autore || "Redazione JH NEWS" } } : {}), publisher: { "@type": "Organization", name: "JH NEWS", url: SITE + "/news.html", logo: { "@type": "ImageObject", url: SITE + "/icon512.png" } } };
  const altre = vive.filter((x) => x !== a).sort((x, y) => (y.cat === a.cat) - (x.cat === a.cat)).slice(0, 5);
  writeFileSync(`${dir}/${a.id}.html`, `<!doctype html>
<!-- JH NEWS generated -->
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(a.titolo)} · JH NEWS</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${service(a) ? "noindex,follow" : "index,follow,max-image-preview:large"}">
<meta property="og:site_name" content="JH NEWS">
<meta property="og:locale" content="it_IT">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(a.titolo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(img)}">
${published(a) ? `<meta property="article:published_time" content="${publicationDate(a)}">` : ""}
${modified(a) ? `<meta property="article:modified_time" content="${iso(modified(a))}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo-bug.png">
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/jhnews.css?v=${v}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<a class="nx-skip" href="#nx-main">Vai al contenuto</a>
<header class="nx-head"><div class="nx-mast"><a class="nx-logo" href="/news.html" aria-label="JH NEWS, prima pagina"><span>JH</span>NEWS</a><p class="nx-tag">Il quotidiano di JH TV · Palermo</p><div class="nx-act"><a class="nx-live" href="/news.html#diretta"><i aria-hidden="true"></i>Diretta TV</a></div></div>
<nav class="nx-nav" aria-label="Sezioni"><ul><li><a href="/news.html">Prima pagina</a></li>${sezioni.map(([k, t]) => `<li><a href="/news.html#sezione/${k}"${k === a.cat ? ' aria-current="true"' : ""}>${t}</a></li>`).join("")}<li><a href="/news.html#video">Video</a></li><li><a href="/notizie/">Archivio</a></li></ul></nav></header>
<main id="nx-main" class="nx-main"><div class="nx-artwrap">
<article class="nx-art">
<span class="nx-kick">${a.sponsor ? h("em", { class: "nx-spons", text: "Sponsorizzato · " + a.sponsor }) : h("a", { href: "/news.html#sezione/" + a.cat, text: a.occhiello || N.CATN[a.cat] })}</span>
<h1>${esc(a.titolo)}</h1>
${a.sommario ? h("p", { class: "nx-lede", text: a.sommario }) : ""}
<p class="nx-by"><b>${esc(a.autore || "Redazione JH NEWS")}</b> · ${byline(a)} · ${N.minLettura(a.testo)} min di lettura</p>
${a.scaduta ? h("p", { class: "nx-vecchia", text: quando(a) ? N.avvisoArchivio({...a,pubAt:a.originalPubAt||a.pubAt}) : "Notizia in archivio. Date, orari e prezzi possono non valere più." }) : ""}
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
<footer class="nx-foot"><p class="nx-copy">JH NEWS · JH STUDIOS, Palermo · <a href="/news.html">Prima pagina</a> · <a href="/notizie/">Archivio</a> · <a href="/">JH TV</a> · <a href="/privacy.html">Privacy</a></p></footer>
<script src="/js/jhtv-pagine.js?v=${v}" defer></script>
</body>
</html>
`);
}
// Archivio statico e navigabile anche senza JavaScript. Le notizie di servizio scadute restano leggibili, con avviso nella pagina.
const list = (items) => items.map(a => h("li", {}, quando(a) ? h("time", { datetime: iso(quando(a)), text: N.dataLunga(quando(a)).split(",")[0] }) : h("span", { class: "nx-meta", text: "Data non disponibile" }), h("div", {}, h("a", { href: "/notizie/" + a.id + ".html", text: a.titolo }), h("p", { class: "nx-meta", text: a.occhiello || N.CATN[a.cat] || "JH NEWS" })))).join("\n");
const group = (title, items) => h("section", {}, h("div", { class: "nx-sh" }, h("h2", { text: title })), items.length ? h("ul", { class: "nx-list" }, list(items)) : h("p", { text: "Nessuna notizia in questa sezione." }));
writeFileSync(`${dir}/index.html`, `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Notizie e archivio · JH NEWS</title><meta name="description" content="Ultime notizie, attualità e archivio di JH NEWS.">
<link rel="canonical" href="${SITE}/notizie/"><meta name="robots" content="index,follow">
<link rel="stylesheet" href="/css/jhnews.css?v=${v}">
</head><body>
<header class="nx-head"><div class="nx-mast"><a class="nx-logo" href="/news.html"><span>JH</span>NEWS</a><p class="nx-tag">Il quotidiano di JH TV · Palermo</p></div></header>
<main id="nx-main" class="nx-main"><article class="nx-art"><p><a href="/news.html">Prima pagina JH NEWS</a></p><h1>Notizie e archivio</h1>
${group("Ultime notizie", vive)}
${group("Archivio · notizie con date o informazioni non più attuali", L.filter(a => a.scaduta))}
</article></main><footer class="nx-foot"><p class="nx-copy"><a href="/news.html">JH NEWS</a> · <a href="/">JH TV</a></p></footer></body></html>
`);
// Sitemap News separata: solo notizie non scadute con data originale valida entro 48 ore, massimo 1000.
const news = vive.filter(a => published(a) && now - published(a) <= 48 * 60 * 60 * 1000).sort((a,b) => published(b) - published(a) || a.id.localeCompare(b.id)).slice(0,1000);
writeFileSync(`${dir}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${news.map(a => `<url><loc>${esc(N.urlNotizia(a))}</loc><news:news><news:publication><news:name>JH NEWS</news:name><news:language>it</news:language></news:publication><news:publication_date>${publicationDate(a)}</news:publication_date><news:title>${esc(a.titolo)}</news:title></news:news></url>`).join("\n")}
</urlset>
`);
// Toglie SOLO pagine HTML generate ritirate («Attiva» = NO). Firestore assente: conserva le pagine della redazione.
const pagine = new Set(["index.html", ...L.map((a) => a.id + ".html")]);
// Il titolo P.I.P.P.I. è stato rettificato: non lasciare le scadenze errate
// nel vecchio URL già condiviso. Alias solo per questa correzione verificata.
const aliases = {"palermo-programma-p-i-p-p-i-domande-per-educatori-e-psicologi-entro-l-11-gennaio":"palermo-programma-p-i-p-p-i-scadenze-distinte-per-educatori-e-psicologi"};
for (const [oldId,newId] of Object.entries(aliases)) if (pagine.has(newId+".html") && !pagine.has(oldId+".html")) {
  const target = `/notizie/${newId}.html`;
  writeFileSync(`${dir}/${oldId}.html`, `<!doctype html>\n<!-- JH NEWS generated -->\n<html lang="it"><head><meta charset="utf-8"><title>Notizia rettificata · JH NEWS</title><link rel="canonical" href="${SITE}${target}"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=${target}"></head><body><p>La notizia è stata rettificata. <a href="${target}">Leggi la versione aggiornata.</a></p></body></html>\n`);
  pagine.add(oldId+".html");
}
for (const f of readdirSync(dir)) if (/^[\w-]+\.html$/.test(f) && !pagine.has(f) && (completo || !/^[A-Za-z0-9]{20}\.html$/.test(f)) && statSync(`${dir}/${f}`).isFile() && (() => { const html = readFileSync(`${dir}/${f}`, "utf8"); return html.includes("<!-- JH NEWS generated -->") || (html.includes(`<link rel="canonical" href="${SITE}/notizie/${f}">`) && html.includes('"@type":"NewsArticle"')); })()) unlinkSync(`${dir}/${f}`);
console.log(`${L.length} pagine delle notizie, ${news.length} nella sitemap News`);
