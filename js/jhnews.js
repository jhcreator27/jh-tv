/* JH NEWS · il quotidiano online di JH TV (news.html).
   Pagine nell'indirizzo: #  prima pagina · #sezione/palermo · #articolo/ID · #cerca/parole · #archivio · #video · #diretta
   Gli articoli pubblicati dalla redazione e quelli verificati della Regia sono riuniti senza duplicati. */
const V = new URL(import.meta.url).search;
const F = await import("./jhtv-fb.js" + V);
const N = await import("./jhnews-comune.js" + V);
const R = await import("./jhnews-regia.js" + V);
const { h } = F;
const { CATS, CATN, ms, dataLunga, fa, meseAnno, minLettura, corpo, fonti, thumb, urlNotizia } = N;
const $ = (id) => document.getElementById(id);
const main = $("nx-main");
let ART = [], loaded = false, failed = false;
let manuali = [], automatici = [], manualOk = false, regiaOk = false, manualDone = false, regiaDone = false;

/* ---------- intestazione e piè di pagina ---------- */
const oggi = new Date();
$("nxDate").textContent = oggi.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
$("nxYear").textContent = oggi.getFullYear();
$("nxNav").replaceChildren(h("li", {}, h("a", { href: "#", "data-nav": "", text: "Prima pagina" })), ...CATS.map(([k, t]) => h("li", {}, h("a", { href: "#sezione/" + k, "data-nav": "sezione/" + k, text: t }))),
  h("li", {}, h("a", { href: "#video", "data-nav": "video", text: "Video" })), h("li", {}, h("a", { href: "#archivio", "data-nav": "archivio", text: "Archivio" })));
$("nxFootCats").replaceChildren(...CATS.map(([k, t]) => h("li", {}, h("a", { href: "#sezione/" + k, text: t }))));
const sBtn = $("nxSearchBtn"), sForm = $("nxSearch"), sQ = $("nxQ");
sBtn.addEventListener("click", () => { sForm.hidden = !sForm.hidden; sBtn.setAttribute("aria-expanded", !sForm.hidden); if (!sForm.hidden) sQ.focus(); });
sForm.addEventListener("submit", (e) => { e.preventDefault(); const q = sQ.value.trim(); if (q) location.hash = "#cerca/" + encodeURIComponent(q); });

/* ---------- pezzi ---------- */
const link = (a) => "#articolo/" + a.id;
const pub = (a) => ms(a.pubAt) || ms(a.updated);
const kicker = (a) => h("span", { class: "nx-kick" }, a.sponsor ? h("em", { class: "nx-spons", text: "Sponsorizzato · " + a.sponsor }) : h("a", { href: "#sezione/" + a.cat, text: a.occhiello || CATN[a.cat] }));
const img = (a, cls) => { const u = thumb(a); return u ? h("a", { class: "nx-img " + (cls || "") + ((a.regia || a.regiaCover) ? " nx-grafica" : ""), href: link(a), tabindex: "-1", "aria-hidden": "true" }, h("img", { src: u, alt: "", loading: "lazy" }), a.vid ? h("span", { class: "nx-play", text: "▶" }) : null) : null; };
function card(a, size) {
  return h("article", { class: "nx-card " + (size || "") + ((a.regia || a.regiaCover) && a.img ? " nx-poster" : "") },
    size === "list" ? null : img(a),
    h("div", { class: "nx-ctx" }, kicker(a), h("h3", {}, h("a", { href: link(a), text: a.titolo })),
      size === "big" || size === "mid" ? (a.sommario ? h("p", { class: "nx-sum", text: a.sommario }) : null) : null,
      h("small", { class: "nx-meta" }, a.ultimora ? h("b", { class: "nx-ul", text: "Ultim'ora" }) : null, a.autore + " · " + fa(pub(a)))));
}
const sezH = (t, href, more) => h("div", { class: "nx-sh" }, h("h2", {}, href ? h("a", { href, text: t }) : t), more ? h("a", { class: "nx-more", href, text: more }) : null);
/* Spazi pubblicitari: banner veri da js/jhtv-firebase-config.js (JHNEWS_ADS), altrimenti l'invito a comprarli */
function ad(slot) {
  const A = (window.JHNEWS_ADS || {})[slot];
  const ok = A && /^https:\/\//.test(A.img || "") && /^https:\/\//.test(A.url || "");
  return h("aside", { class: "nx-ad nx-ad-" + slot, "aria-label": "Pubblicità" }, h("span", { class: "nx-adl", text: "Pubblicità" }),
    ok ? h("a", { href: A.url, target: "_blank", rel: "sponsored noopener" }, h("img", { src: A.img, alt: A.alt || "Pubblicità", loading: "lazy" }))
      : h("a", { class: "nx-adhouse", href: "./#pubblicita" }, h("b", { text: "Il tuo banner qui" }), h("span", { text: "Raggiungi i lettori di JH NEWS e gli spettatori di JH TV →" })));
}
function diretta(big) {
  return h("section", { class: "nx-dir" + (big ? " big" : ""), "aria-label": "Diretta JH NEWS" },
    h("div", { class: "nx-sh" }, h("h2", {}, h("i", { class: "nx-dot", "aria-hidden": "true" }), "Diretta JH NEWS"), h("a", { class: "nx-more", href: "./?ch=news#top", text: "Apri su JH TV ›" })),
    h("div", { class: "nx-dirbox" }, h("iframe", { src: "./index.html?ch=news&embed=1#diretta", title: "Diretta del canale JH NEWS", allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, loading: big ? "eager" : "lazy" })),
    h("p", { class: "nx-note", text: "Il canale televisivo di JH NEWS, in onda 24 ore su 24 su JH TV." }));
}
/* Fuori dalla prima pagina la diretta è un invito: il televisore non si carica a ogni articolo */
const invitoDiretta = () => h("a", { class: "nx-tvcta", href: "#diretta" }, h("i", { class: "nx-dot", "aria-hidden": "true" }), h("span", {}, h("b", { text: "JH NEWS è in diretta" }), "Il canale è in onda 24 ore su 24"), h("em", { text: "Guarda" }));
/* Legge la notizia con la voce del telefono o del computer */
const sint = window.speechSynthesis;
function ascolta(a) {
  if (!sint || !window.SpeechSynthesisUtterance) return null;
  const et = "Ascolta", b = h("button", { type: "button", class: "nx-listen", "aria-pressed": "false", title: "Fatti leggere la notizia", text: et });
  const fine = () => { b.textContent = et; b.setAttribute("aria-pressed", "false"); };
  b.addEventListener("click", () => {
    if (b.getAttribute("aria-pressed") === "true") { sint.cancel(); fine(); return; }
    sint.cancel(); b.textContent = "Ferma"; b.setAttribute("aria-pressed", "true");
    const P = [a.titolo, a.sommario, ...String(a.testo || "").split(/\n+/)].map((t) => String(t || "").replace(/^(##|>|-|•)\s*/, "").replace(/\|/g, ", ").trim()).filter(Boolean);
    P.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = "it-IT"; if (i === P.length - 1) u.onend = fine; u.onerror = fine; sint.speak(u); });
  });
  return b;
}
addEventListener("pagehide", () => sint && sint.cancel());
const empty = (t) => h("p", { class: "nx-empty", text: t });

/* ---------- pagine ---------- */
function home() {
  const P = ART.filter((a) => !a.sponsor);
  if (!P.length) return [diretta(true), empty("Le prime notizie di JH NEWS arrivano presto.")];
  const ev = P.filter((a) => a.evidenza), hero = ev[0] || P[0];
  const side = P.filter((a) => a !== hero).slice(0, 4);
  const used = new Set([hero, ...side]);
  const out = [h("section", { class: "nx-front" }, h("div", { class: "nx-lead" }, card(hero, "big")), h("div", { class: "nx-side" }, ...side.map((a) => card(a, "small")))), ad("top")];
  /* «Le ultime» solo se aggiunge notizie: con pochi articoli ripeterebbe quelli già in alto */
  const altre = P.filter((a) => !used.has(a)).slice(0, 6), ul = ART.filter((a) => a.ultimora && Date.now() - pub(a) < 86400000).slice(0, 6), ultime = ul.length ? ul : altre.length > 2 ? altre : [];
  out.push(ultime.length ? h("div", { class: "nx-two" }, diretta(false),
    h("section", { class: "nx-latest" }, sezH(ul.length ? "Ultim'ora" : "Le ultime"), h("ol", { class: "nx-list" }, ...ultime.map((a) => h("li", {}, h("time", { text: fa(pub(a)) }), h("a", { href: link(a), text: a.titolo })))))) : h("div", { class: "nx-solo" }, diretta(false)));
  const vids = ART.filter((a) => a.vid).slice(0, 4);
  if (vids.length) out.push(h("section", { class: "nx-vids" }, sezH("Video notizie", "#video", "Tutti i video ›"), h("div", { class: "nx-grid4" }, ...vids.map((a) => card(a)))));
  const sp = ART.filter((a) => a.sponsor).slice(0, 2);
  let i = 0;
  for (const [k, t] of CATS) {
    const L = P.filter((a) => a.cat === k && !used.has(a)).slice(0, 4); if (!L.length) continue;
    out.push(h("section", { class: "nx-cat" }, sezH(t, "#sezione/" + k, "Tutte ›"), h("div", { class: "nx-grid4" }, card(L[0], "mid"), ...L.slice(1).map((a) => card(a)))));
    if (++i === 2) out.push(sp.length ? h("section", { class: "nx-cat nx-sp" }, sezH("Contenuti sponsorizzati"), h("div", { class: "nx-grid4" }, ...sp.map((a) => card(a)))) : ad("mid"));
  }
  return out;
}
function sezione(k) {
  const L = ART.filter((a) => a.cat === k);
  document.title = (CATN[k] || "Sezione") + " · JH NEWS";
  return [h("header", { class: "nx-ph" }, h("h1", { text: CATN[k] || "Sezione" }), h("p", { text: L.length ? L.length + (L.length === 1 ? " articolo" : " articoli") : "" })),
    L.length ? h("div", { class: "nx-secgrid" }, h("div", { class: "nx-grid3" }, ...L.map((a, j) => card(a, j === 0 ? "big" : "mid"))), h("div", { class: "nx-rail" }, ad("side"), invitoDiretta())) : empty("Ancora nessun articolo in questa sezione."), ...(L.length ? [] : [sezH("Le ultime notizie"), h("div", { class: "nx-grid3" }, ...ART.slice(0, 6).map((a) => card(a, "mid")))])];
}
function articolo(id) {
  const a = ART.find((x) => x.id === id || x.vecchioId === id);
  if (!a) return [empty(loaded ? "Articolo non trovato: forse è stato tolto." : "Caricamento…"), h("p", {}, h("a", { class: "nx-btn", href: "#", text: "Torna alla prima pagina" }))];
  document.title = a.titolo + " · JH NEWS";
  const url = urlNotizia(a), enc = encodeURIComponent, txt = a.titolo + " – JH NEWS";
  const copia = () => h("button", { type: "button", text: navigator.share ? "Condividi" : "Copia link", onclick: (e) => { const b = e.currentTarget; (navigator.share ? navigator.share({ title: txt, url }) : navigator.clipboard.writeText(url).then(() => { b.textContent = "Link copiato ✓"; })).catch(() => {}); } });
  const soc = (t, u) => h("a", { href: u, target: "_blank", rel: "noopener", text: t }), wa = () => soc("WhatsApp", "https://wa.me/?text=" + enc(txt + " " + url));
  const barra = h("div", { class: "nx-share", role: "group", "aria-label": "Ascolta e condividi" }, ascolta(a), wa(), copia());
  const sotto = h("div", { class: "nx-share", role: "group", "aria-label": "Condividi la notizia" }, h("span", { text: "Ti è stata utile? Condividila" }), wa(), soc("Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + enc(url)), soc("Telegram", "https://t.me/share/url?url=" + enc(url) + "&text=" + enc(txt)), soc("X", "https://x.com/intent/post?text=" + enc(txt) + "&url=" + enc(url)), copia());
  const F2 = fonti(a.fonti), stessa = ART.filter((x) => x.cat === a.cat && x !== a), rel = stessa.concat(ART.filter((x) => x.cat !== a.cat)).slice(0, 5);
  return [h("div", { class: "nx-artwrap" },
    h("article", { class: "nx-art" },
      kicker(a), h("h1", { text: a.titolo }), a.sommario ? h("p", { class: "nx-lede", text: a.sommario }) : null,
      h("p", { class: "nx-by" }, h("b", { text: a.autore }), h("span", { text: " · " + dataLunga(pub(a)) + (ms(a.updated) - pub(a) > 600000 ? " · aggiornato " + dataLunga(ms(a.updated)) : "") + " · " + minLettura(a.testo) + " min di lettura" })),
      barra,
      a.vid ? h("div", { class: "nx-video" }, h("iframe", { src: F.ytEmbed(a.vid), title: a.titolo, allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" }))
        : a.img ? h("figure", { class: "nx-fig" + ((a.regia || a.regiaCover) ? " nx-grafica-art" : "") }, h("img", { src: a.img, alt: a.imgCap || "" }), a.imgCap ? h("figcaption", { text: a.imgCap }) : null) : null,
      a.vid && a.img ? h("figure", { class: "nx-fig" + ((a.regia || a.regiaCover) ? " nx-grafica-art" : "") }, h("img", { src: a.img, alt: a.imgCap || "" }), a.imgCap ? h("figcaption", { text: a.imgCap }) : null) : null,
      h("div", { class: "nx-body" }, ...corpo(h, a.testo)),
      F2.length ? h("section", { class: "nx-src" }, h("h2", { text: "Fonti" }), h("ul", {}, ...F2.map((f) => h("li", {}, f.u ? h("a", { href: f.u, target: "_blank", rel: "noopener", text: f.t }) : f.t)))) : null,
      a.sponsor ? h("p", { class: "nx-spnote", text: "Contenuto sponsorizzato da " + a.sponsor + ", realizzato in collaborazione con la redazione di JH NEWS." }) : null,
      sotto),
    h("aside", { class: "nx-rail" }, ad("side"), rel.length ? h("section", {}, sezH("Leggi anche"), h("div", { class: "nx-side" }, ...rel.map((x) => card(x, "small")))) : null, invitoDiretta()))];
}
function cerca(q) {
  document.title = "Cerca: " + q + " · JH NEWS"; sQ.value = q;
  const T = q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter(Boolean);
  const k = (a) => (a.titolo + " " + a.sommario + " " + a.testo + " " + a.autore + " " + (CATN[a.cat] || "") + " " + (a.occhiello || "")).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const L = ART.filter((a) => { const s = k(a); return T.every((t) => s.includes(t)); });
  return [h("header", { class: "nx-ph" }, h("h1", { text: "Risultati per «" + q + "»" }), h("p", { text: L.length + (L.length === 1 ? " articolo" : " articoli") })),
    L.length ? h("div", { class: "nx-grid3" }, ...L.map((a) => card(a, "mid"))) : empty("Nessun articolo trovato. Prova con altre parole o guarda l'archivio.")];
}
function archivio() {
  document.title = "Archivio · JH NEWS";
  const G = new Map(); ART.forEach((a) => { const m = meseAnno(pub(a)); if (!G.has(m)) G.set(m, []); G.get(m).push(a); });
  return [h("header", { class: "nx-ph" }, h("h1", { text: "Archivio" }), h("p", { text: "Tutti gli articoli pubblicati, dal più recente." })),
    ...(G.size ? [...G].map(([m, L]) => h("section", { class: "nx-arch" }, h("h2", { text: m }), h("ul", {}, ...L.map((a) => h("li", {}, h("time", { text: new Date(pub(a)).getDate() + "" }), h("span", { class: "nx-ac", text: CATN[a.cat] }), h("a", { href: link(a), text: a.titolo })))))) : [empty("L'archivio è ancora vuoto.")])];
}
function video() {
  document.title = "Video notizie · JH NEWS";
  const L = ART.filter((a) => a.vid);
  return [h("header", { class: "nx-ph" }, h("h1", { text: "Video notizie" }), h("p", { text: "Servizi, interviste e approfondimenti della redazione." })),
    L.length ? h("div", { class: "nx-grid3" }, ...L.map((a) => card(a, "mid"))) : empty("I primi video arrivano presto. Intanto segui la diretta del canale."), h("div", { class: "nx-solo" }, diretta(false))];
}
function direttaPage() {
  document.title = "Diretta · JH NEWS";
  return [diretta(true), h("section", { class: "nx-latest" }, sezH("Le ultime notizie"), h("ol", { class: "nx-list" }, ...ART.slice(0, 8).map((a) => h("li", {}, h("time", { text: fa(pub(a)) }), h("a", { href: link(a), text: a.titolo })))))];
}

/* ---------- navigazione ---------- */
let lastRoute = "";
function route(force) {
  const r = decodeURIComponent(location.hash.slice(1));
  if (!force && r === lastRoute) return; const changed = r !== lastRoute; lastRoute = r; if (changed && sint) sint.cancel();
  document.querySelectorAll("[data-nav]").forEach((a) => { const on = a.dataset.nav === r; on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  if (failed) { main.replaceChildren(diretta(true), empty("Le notizie in questo momento non sono raggiungibili. Riprova tra poco.")); return; }
  if (!loaded) return;
  document.title = "JH NEWS · Il quotidiano di JH TV";
  const [p, arg] = [r.split("/")[0], r.split("/").slice(1).join("/")];
  const view = p === "sezione" && CATN[arg] ? sezione(arg) : p === "articolo" ? articolo(arg) : p === "cerca" ? cerca(arg) : p === "archivio" ? archivio() : p === "video" ? video() : p === "diretta" ? direttaPage() : home();
  const keep = main.querySelector(".nx-dirbox iframe"); // la diretta non riparte a ogni aggiornamento
  main.replaceChildren(...view.filter(Boolean));
  const nf = main.querySelector(".nx-dirbox iframe"); if (keep && nf && !changed) nf.replaceWith(keep);
  if (changed) { window.scrollTo(0, 0); if (p) main.focus({ preventScroll: true }); }
}
addEventListener("hashchange", () => route());

/* ---------- ultim'ora in tempo reale ---------- */
function ticker() {
  const L = ART.filter((a) => a.ultimora && Date.now() - pub(a) < 86400000).slice(0, 8), box = $("nxTicker");
  box.hidden = !L.length;
  $("nxTk").replaceChildren(...L.map((a) => h("a", { href: link(a) }, h("time", { text: new Date(pub(a)).toTimeString().slice(0, 5) }), a.titolo)));
  $("nxTk").classList.toggle("fermo", L.length < 2);
}

/* ---------- dati ---------- */
let regiaSignature = "";
function combine() {
  ART = R.mergeNews(manuali, automatici).sort((a,b) => pub(b)-pub(a));
  loaded = manualOk || regiaOk;
  failed = !loaded && manualDone && regiaDone;
  /* nel menu solo le sezioni che hanno notizie (tutte restano nel piè di pagina) */
  document.querySelectorAll("#nxNav a[data-nav^='sezione/'], #nxNav a[data-nav='video']").forEach((n) => { const k = n.dataset.nav.split("/")[1]; n.parentElement.hidden = loaded && !ART.some((a) => k ? a.cat === k : a.vid); });
  ticker(); route(true);
}
async function syncRegia() {
  try {
    const next = await R.fetchRegia();
    const sig = JSON.stringify(next.map(a => [a.id,a.titolo,a.testo,a.sommario,a.img,a.cat,a.fonti,pub(a)]));
    if (!regiaOk || sig !== regiaSignature) { automatici = next; regiaSignature = sig; regiaOk = true; regiaDone = true; combine(); }
  } catch(e) { regiaDone = true; if (!regiaOk) combine(); }
}
syncRegia(); setInterval(syncRegia,60000);
if (!F.enabled) { manualDone = true; combine(); }
else {
  try {
    const { fs, db } = await F.fb();
    fs.onSnapshot(fs.query(fs.collection(db, "articoli"), fs.where("stato", "==", "pubblicato"), fs.limit(500)), snap => {
      manuali = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      manualOk = true; manualDone = true; combine();
    }, () => { manualDone = true; if (!manualOk) combine(); });
  } catch(e) { manualDone = true; combine(); }
}
setInterval(() => { if (loaded) ticker(); }, 60000);
