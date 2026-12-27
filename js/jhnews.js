/* JH NEWS · il quotidiano online di JH TV (news.html).
   Pagine nell'indirizzo: #  prima pagina · #sezione/palermo · #articolo/ID · #cerca/parole · #archivio · #archivio/sport · #video · #diretta · #salvate · #sfoglia · #sfoglia/voce
   Gli articoli pubblicati dalla redazione e quelli verificati della Regia sono riuniti senza duplicati. */
const V = new URL(import.meta.url).search;
const F = await import("./jhtv-fb.js" + V);
const N = await import("./jhnews-comune.js" + V);
const R = await import("./jhnews-regia.js" + V);
const { sfoglia } = await import("./jhnews-sfoglia.js" + V);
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
  h("li", {}, h("a", { href: "#video", "data-nav": "video", text: "Video" })), h("li", {}, h("a", { href: "#archivio", "data-nav": "archivio", text: "Archivio" })),
  h("li", { id: "nxSalvN", hidden: true }, h("a", { href: "#salvate", "data-nav": "salvate" })));
$("nxFootCats").replaceChildren(...CATS.map(([k, t]) => h("li", {}, h("a", { href: "#sezione/" + k, "data-piede": k, text: t }))));
const sBtn = $("nxSearchBtn"), sForm = $("nxSearch"), sQ = $("nxQ");
sBtn.addEventListener("click", () => { sForm.hidden = !sForm.hidden; sBtn.setAttribute("aria-expanded", !sForm.hidden); if (!sForm.hidden) sQ.focus(); });
sForm.addEventListener("submit", (e) => { e.preventDefault(); const q = sQ.value.trim(); if (q) location.hash = "#cerca/" + encodeURIComponent(q); });

/* ---------- cosa hai letto e salvato: solo su questo dispositivo ---------- */
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const salvate = () => leggi("jh_nw_salvate", []), lette = () => leggi("jh_nw_lette", []);
/* una visita nuova comincia dopo mezz'ora di assenza: da lì si contano le notizie nuove */
const visita = leggi("jh_nw_visita", { prima: 0, ultima: 0 });
const presente = () => { const torna = visita.ultima && Date.now() - visita.ultima > 1800000; if (torna) visita.prima = visita.ultima; visita.ultima = Date.now(); scrivi("jh_nw_visita", visita); return torna; };
presente(); document.addEventListener("visibilitychange", () => { if (!document.hidden && presente() && loaded) route(true); });
const nuova = (a) => visita.prima > 0 && pub(a) > visita.prima && !lette().includes(a.id);
function salvaBtn(a, testo) {
  const b = h("button", { type: "button", class: "nx-salva" }), dip = () => { const on = salvate().includes(a.id); b.setAttribute("aria-pressed", on); if (testo) b.textContent = on ? "Salvata" : "Salva"; else b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4.5L6 20z"/></svg>'; b.setAttribute("aria-label", (on ? "Togli dalle salvate: " : "Salva per dopo: ") + a.titolo); };
  b.addEventListener("click", () => { const L = salvate(); scrivi("jh_nw_salvate", L.includes(a.id) ? L.filter((x) => x !== a.id) : [a.id, ...L].slice(0, 100)); dip(); contaSalvate(); });
  dip(); return b;
}
function contaSalvate() { const n = salvate().filter((id) => ART.some((a) => a.id === id)).length, li = $("nxSalvN"); li.hidden = !n; li.firstChild.textContent = "Salvate (" + n + ")"; }

/* ---------- pezzi ---------- */
const link = (a) => "#articolo/" + a.id;
const viva = (a) => !a.scaduta; // le scadute stanno in archivio, nella ricerca e fra le salvate
const pub = (a) => ms(a.pubAt) || ms(a.updated);
const kicker = (a) => h("span", { class: "nx-kick" }, a.sponsor ? h("em", { class: "nx-spons", text: "Sponsorizzato · " + a.sponsor }) : h("a", { href: "#sezione/" + a.cat, text: a.occhiello || CATN[a.cat] }));
const img = (a, cls) => { const u = thumb(a); return u ? h("a", { class: "nx-img " + (cls || "") + ((a.regia || a.regiaCover) ? " nx-grafica" : ""), href: link(a), tabindex: "-1", "aria-hidden": "true" }, h("img", { src: u, alt: "", loading: "lazy" }), a.vid ? h("span", { class: "nx-play", text: "▶" }) : null) : null; };
function card(a, size) {
  return h("article", { class: "nx-card " + (size || "") + ((a.regia || a.regiaCover) && a.img ? " nx-poster" : "") },
    img(a),
    h("div", { class: "nx-ctx" }, kicker(a), h("h3", {}, h("a", { href: link(a), text: a.titolo })),
      size === "mid" && a.sommario ? h("p", { class: "nx-sum", text: a.sommario }) : null,
      h("small", { class: "nx-meta" }, a.ultimora ? h("b", { class: "nx-ul", text: "Ultim'ora" }) : null, a.autore + " · " + fa(pub(a)))));
}
/* la firma solo quando non è quella solita */
const firma = (a) => a.autore && a.autore !== "Redazione JH NEWS" ? a.autore + " · " : "";
/* riga del giornale: immagine, titolo, sommario, «salva»; «Nuova» se è uscita dopo l'ultima visita, più chiara se già letta */
function riga(a, ora) {
  const n = nuova(a) && viva(a);
  return h("article", { class: "nx-riga" + (lette().includes(a.id) ? " letta" : "") }, img(a),
    h("div", { class: "nx-ctx" }, kicker(a), h("h3", {}, h("a", { href: link(a), text: a.titolo })), a.sommario ? h("p", { class: "nx-sum", text: a.sommario }) : null,
      h("small", { class: "nx-meta" }, a.ultimora && Date.now() - pub(a) < 86400000 ? h("b", { class: "nx-ul", text: "Ultim'ora" }) : null, n ? h("b", { class: "nx-new", text: "Nuova" }) : null, (viva(a) ? "" : "In archivio · ") + firma(a) + (ora ? "ore " + new Date(pub(a)).toTimeString().slice(0, 5) : fa(pub(a))))),
    salvaBtn(a));
}
const sezH = (t, href, more) => h("div", { class: "nx-sh" }, h("h2", {}, href ? h("a", { href, text: t }) : t), more ? h("a", { class: "nx-more", href, text: more }) : null);
/* Spazi pubblicitari: banner veri da js/jhtv-firebase-config.js (JHNEWS_ADS), altrimenti l'invito a comprarli */
function ad(slot) {
  const A = (window.JHNEWS_ADS || {})[slot];
  const ok = A && /^https:\/\//.test(A.img || "") && /^https:\/\//.test(A.url || "");
  if (!ok && slot !== "side") return null; // l'invito a comprare lo spazio compare una volta sola per pagina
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
/* Legge ad alta voce con la voce del telefono o del computer: una notizia, o il notiziario del giorno */
const sint = window.speechSynthesis;
function ascolta(et, titolo, P) {
  if (!sint || !window.SpeechSynthesisUtterance) return null;
  const b = h("button", { type: "button", class: "nx-listen", "aria-pressed": "false", title: titolo, text: et });
  const fine = () => { b.textContent = et; b.setAttribute("aria-pressed", "false"); };
  b.addEventListener("click", () => {
    if (b.getAttribute("aria-pressed") === "true") { sint.cancel(); fine(); return; }
    sint.cancel(); b.textContent = "Ferma"; b.setAttribute("aria-pressed", "true");
    P.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = "it-IT"; if (i === P.length - 1) u.onend = fine; u.onerror = fine; sint.speak(u); });
  });
  return b;
}
const daLeggere = (a) => [a.titolo, a.sommario, ...String(a.testo || "").split(/\n+/)].map((t) => String(t || "").replace(/^(##|>|-|•)\s*/, "").replace(/\|/g, ", ").trim()).filter(Boolean);
addEventListener("pagehide", () => sint && sint.cancel());
const empty = (t) => h("p", { class: "nx-empty", text: t });

/* ---------- pagine ---------- */
/* Prima pagina: l'apertura, poi il giornale giorno per giorno. Ogni notizia compare una volta sola. */
const giorno = (m) => { const d = new Date(m), z = (x) => new Date(x).setHours(0, 0, 0, 0), k = Math.round((z(Date.now()) - z(m)) / 86400000), t = d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }); return k === 0 ? "Oggi, " + t : k === 1 ? "Ieri, " + t : t[0].toUpperCase() + t.slice(1); };
/* sezioni seguite: vengono prima nella prima pagina. Restano su questo dispositivo. */
const seguite = () => leggi("jh_nw_segui", []).filter((k) => CATN[k]);
function segui(k) {
  const b = h("button", { type: "button", class: "nx-segui", "data-segui": k }), dip = () => { const on = seguite().includes(k); b.setAttribute("aria-pressed", on); b.textContent = on ? "Segui già" : "Segui"; b.setAttribute("aria-label", (on ? "Non seguire più " : "Segui ") + CATN[k] + ": " + (on ? "ora è tra le prime" : "la metti tra le prime")); };
  b.addEventListener("click", () => { const L = seguite(); scrivi("jh_nw_segui", L.includes(k) ? L.filter((x) => x !== k) : [...L, k]); if (lastRoute) { dip(); return; } route(true); const n = main.querySelector('[data-segui="' + k + '"]'); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" }); } });
  dip(); return b;
}
/* le altre notizie raccolte per sezione: prima quelle seguite, poi Palermo, Sicilia e Sport. Ognuna compare una volta sola. */
function blocchi(L) {
  const resto = new Set(L), B = [], ordine = [...new Set([...seguite(), "palermo", "sicilia", "sport", "cultura", "spettacolo", "politica", "economia", "italia", ...CATS.map(([k]) => k)])];
  for (const k of ordine) {
    const A = [...resto].filter((a) => a.cat === k || a.tags?.includes(k)); if (A.length < (seguite().includes(k) ? 1 : 2)) continue;
    A.forEach((a) => resto.delete(a)); B.push([k, A.slice(0, 4)]);
  }
  const voce = (a, i) => h("article", { class: "nx-voce" + (lette().includes(a.id) ? " letta" : "") }, i ? null : img(a), h("div", { class: "nx-ctx" }, h("h3", {}, h("a", { href: link(a), text: a.titolo })), h("small", { class: "nx-meta" }, nuova(a) ? h("b", { class: "nx-new", text: "Nuova" }) : null, fa(pub(a)))));
  const blocco = (t, A, k) => h("section", { class: "nx-blocco" }, h("div", { class: "nx-bh" }, h("h2", {}, k ? h("a", { href: "#sezione/" + k, text: t }) : t), k ? segui(k) : null), ...A.map(voce));
  return [...B.map(([k, A]) => blocco(CATN[k], A, k)), ...(resto.size ? [blocco("Altre notizie", [...resto].slice(0, 4))] : [])];
}
/* da sfogliare: prima quelle uscite dopo l'ultima visita, altrimenti le più recenti */
const daSfogliare = () => { const P = ART.filter((a) => viva(a) && !a.sponsor), N = P.filter(nuova); return (N.length > 2 ? N : P).slice(0, 12); };
function home() {
  const P = ART.filter((a) => viva(a) && !a.sponsor);
  if (!P.length) return [diretta(true), empty("Le prime notizie di JH NEWS arrivano presto.")];
  const hero = P.find((a) => a.evidenza) || P[0], L = P.filter((a) => a !== hero), G = new Map();
  L.slice(0, 5).forEach((a) => { const g = giorno(pub(a)); if (!G.has(g)) G.set(g, []); G.get(g).push(a); });
  const n = P.filter(nuova).length, S = daSfogliare().length, B = blocchi(L.slice(5, 60));
  const giorni = [...G].map(([g, A]) => h("section", { class: "nx-feed" }, h("h2", { class: "nx-gg", text: g }), ...A.map((a) => riga(a, 1))));
  const sp = ART.filter((a) => viva(a) && a.sponsor).slice(0, 2), vids = ART.filter((a) => a.vid).slice(0, 4);
  return [h("h1", { class: "nx-vh", text: "JH NEWS, il quotidiano di JH TV" }),
    h("section", { class: "nx-lead" + (thumb(hero) ? "" : " solo"), "aria-label": "In apertura" }, h("div", { class: "nx-leadin" }, img(hero),
      h("div", { class: "nx-ctx" }, kicker(hero), h("h2", {}, h("a", { href: link(hero), text: hero.titolo })), hero.sommario ? h("p", { class: "nx-sum", text: hero.sommario }) : null,
        h("small", { class: "nx-meta" }, nuova(hero) ? h("b", { class: "nx-new", text: "Nuova" }) : null, firma(hero) + giorno(pub(hero)) + ", ore " + new Date(pub(hero)).toTimeString().slice(0, 5))))),
    h("section", { class: "nx-sfo", "aria-label": "Sfoglia le notizie" }, h("div", {}, h("div", {}, h("b", { text: n > 2 ? n + " notizie nuove dalla tua ultima visita" : "Le notizie in breve" }), h("span", { text: n > 2 ? "Guardale una alla volta, a tutto schermo." : S === 1 ? "La più recente, a tutto schermo." : "Le " + S + " più recenti una alla volta, a tutto schermo." })),
      h("a", { class: "nx-btn", href: "#sfoglia", text: "Sfoglia" }), sint && window.SpeechSynthesisUtterance ? h("a", { class: "nx-btn due", href: "#sfoglia/voce", text: "Ascolta" }) : null)),
    n && n < 3 ? h("p", { class: "nx-nuove", role: "status", text: n === 1 ? "Una notizia nuova dalla tua ultima visita" : n + " notizie nuove dalla tua ultima visita" }) : null,
    ad("top"),
    h("div", { class: "nx-giornale" }, giorni[0], h("div", { class: "nx-rail" }, diretta(false), ad("side")), ...giorni.slice(1),
      sp.length ? h("section", { class: "nx-feed nx-sp" }, h("h2", { class: "nx-gg", text: "Contenuti sponsorizzati" }), ...sp.map((a) => riga(a))) : ad("mid")),
    B.length ? h("div", { class: "nx-blocchi" }, ...B) : null,
    P.length > 6 ? h("p", { class: "nx-tutte" }, h("a", { class: "nx-btn", href: "#archivio", text: "Tutte le notizie nell'archivio" })) : null,
    vids.length ? h("section", { class: "nx-vids" }, sezH("Video notizie", "#video", "Tutti i video ›"), h("div", { class: "nx-grid4" }, ...vids.map((a) => card(a)))) : null];
}
function elenco(titolo, L, vuoto) {
  document.title = titolo + " · JH NEWS";
  return [h("header", { class: "nx-ph" }, h("h1", { text: titolo }), h("p", { text: L.length ? L.length + (L.length === 1 ? " articolo" : " articoli") : vuoto })),
    h("div", { class: "nx-giornale" }, h("section", { class: "nx-feed" }, ...(L.length ? L : [h("h2", { class: "nx-gg", text: "Le ultime notizie" }), ...ART.filter(viva).slice(0, 6)]).map((a) => a.id && a.titolo ? riga(a) : a)), h("div", { class: "nx-rail" }, ad("side"), invitoDiretta()))];
}
function sezione(k) {
  const V = elenco(CATN[k], ART.filter((a) => viva(a) && (a.cat === k || a.tags?.includes(k))), "Nessuna notizia in corso in questa sezione."), n = ART.filter((a) => !viva(a) && (a.cat === k || a.tags?.includes(k))).length;
  V[0].append(segui(k));
  if (n) V[1].querySelector(".nx-feed").append(h("p", { class: "nx-tutte" }, h("a", { class: "nx-btn", href: "#archivio/" + k, text: n === 1 ? "Una notizia passata in archivio" : n + " notizie passate in archivio" })));
  return V;
}
function pagSalvate() {
  const S = salvate(), L = S.map((id) => ART.find((a) => a.id === id)).filter(Boolean);
  return elenco("Salvate", L, S.length ? "Le notizie che avevi salvato non sono più online." : "Tocca il segnalibro accanto a una notizia per ritrovarla qui. Resta solo su questo dispositivo.");
}
/* dimensione del testo: tre misure, ricordata su questo dispositivo */
const MIS = ["normale", "grande", "molto grande"];
const misura = () => { document.documentElement.dataset.testo = leggi("jh_nw_testo", 0); }; misura();
function dimTesto() {
  const b = h("button", { type: "button", class: "nx-aa", text: "Aa" }), dip = () => b.setAttribute("aria-label", "Dimensione del testo: " + MIS[leggi("jh_nw_testo", 0)] + ". Tocca per cambiarla");
  b.addEventListener("click", () => { scrivi("jh_nw_testo", (leggi("jh_nw_testo", 0) + 1) % 3); misura(); dip(); }); dip(); return b;
}
function articolo(id) {
  const a = ART.find((x) => x.id === id || x.vecchioId === id);
  if (!a) return [empty(loaded ? "Articolo non trovato: forse è stato tolto." : "Caricamento…"), h("p", {}, h("a", { class: "nx-btn", href: "#", text: "Torna alla prima pagina" }))];
  document.title = a.titolo + " · JH NEWS"; if (!lette().includes(a.id)) scrivi("jh_nw_lette", [a.id, ...lette()].slice(0, 300));
  const url = urlNotizia(a), enc = encodeURIComponent, txt = a.titolo + " – JH NEWS";
  const copia = () => h("button", { type: "button", text: navigator.share ? "Condividi" : "Copia link", onclick: (e) => { const b = e.currentTarget; (navigator.share ? navigator.share({ title: txt, url }) : navigator.clipboard.writeText(url).then(() => { b.textContent = "Link copiato ✓"; })).catch(() => {}); } });
  const soc = (t, u) => h("a", { href: u, target: "_blank", rel: "noopener", text: t }), wa = () => soc("WhatsApp", "https://wa.me/?text=" + enc(txt + " " + url));
  const barra = h("div", { class: "nx-share", role: "group", "aria-label": "Ascolta e condividi" }, ascolta("Ascolta", "Fatti leggere la notizia", daLeggere(a)), salvaBtn(a, 1), wa(), copia(), dimTesto());
  const poi = ART.filter((x) => viva(x) && !x.sponsor && x !== a), qui = poi.findIndex((x) => pub(x) <= pub(a)), giro = qui > 0 ? poi.slice(qui).concat(poi.slice(0, qui)) : poi, pross = giro.find((x) => !lette().includes(x.id)) || giro[0];
  const sotto = h("div", { class: "nx-share", role: "group", "aria-label": "Condividi la notizia" }, h("span", { text: "Ti è stata utile? Condividila" }), wa(), soc("Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + enc(url)), soc("Telegram", "https://t.me/share/url?url=" + enc(url) + "&text=" + enc(txt)), soc("X", "https://x.com/intent/post?text=" + enc(txt) + "&url=" + enc(url)), copia());
  const F2 = fonti(a.fonti), attive = ART.filter(viva), stessa = attive.filter((x) => x.cat === a.cat && x !== a), rel = stessa.concat(attive.filter((x) => x.cat !== a.cat)).filter((x) => x !== a).slice(0, 5);
  return [h("div", { class: "nx-artwrap" },
    h("article", { class: "nx-art" },
      kicker(a), h("h1", { text: a.titolo }), a.sommario ? h("p", { class: "nx-lede", text: a.sommario }) : null,
      h("p", { class: "nx-by" }, h("b", { text: a.autore }), h("span", { text: " · " + dataLunga(pub(a)) + (ms(a.updated) - pub(a) > 600000 ? " · aggiornato " + dataLunga(ms(a.updated)) : "") + " · " + minLettura(a.testo) + " min di lettura" })),
      viva(a) ? null : h("p", { class: "nx-vecchia", text: N.avvisoArchivio(a) }),
      barra,
      a.vid ? h("div", { class: "nx-video" }, h("iframe", { src: F.ytEmbed(a.vid), title: a.titolo, allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" }))
        : a.img ? h("figure", { class: "nx-fig" + ((a.regia || a.regiaCover) ? " nx-grafica-art" : "") }, h("img", { src: a.img, alt: a.imgCap || "" }), a.imgCap ? h("figcaption", { text: a.imgCap }) : null) : null,
      a.vid && a.img ? h("figure", { class: "nx-fig" + ((a.regia || a.regiaCover) ? " nx-grafica-art" : "") }, h("img", { src: a.img, alt: a.imgCap || "" }), a.imgCap ? h("figcaption", { text: a.imgCap }) : null) : null,
      h("div", { class: "nx-body" }, ...corpo(h, a.testo)),
      F2.length ? h("section", { class: "nx-src" }, h("h2", { text: "Fonti" }), h("ul", {}, ...F2.map((f) => h("li", {}, f.u ? h("a", { href: f.u, target: "_blank", rel: "noopener", text: f.t }) : f.t)))) : null,
      a.sponsor ? h("p", { class: "nx-spnote", text: "Contenuto sponsorizzato da " + a.sponsor + ", realizzato in collaborazione con la redazione di JH NEWS." }) : null,
      sotto,
      pross ? h("a", { class: "nx-pross", href: link(pross) }, thumb(pross) ? h("img", { src: thumb(pross), alt: "", loading: "lazy" }) : null, h("span", {}, h("small", { text: "Prossima notizia" }), h("b", { text: pross.titolo }))) : null),
    h("aside", { class: "nx-rail" }, ad("side"), rel.length ? h("section", {}, sezH("Leggi anche"), h("div", { class: "nx-side" }, ...rel.map((x) => card(x, "small")))) : null, invitoDiretta()))];
}
const semplice = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/* tutte le parole cercate, in qualunque punto della notizia */
function trova(q, L) { const T = semplice(q).split(/\s+/).filter(Boolean); return T.length ? L.filter((a) => { const s = semplice([a.titolo, a.sommario, a.testo, a.autore, CATN[a.cat], a.occhiello].join(" ")); return T.every((t) => s.includes(t)); }) : L; }
function cerca(q) {
  document.title = "Cerca: " + q + " · JH NEWS"; sQ.value = q;
  const L = trova(q, ART);
  return [h("header", { class: "nx-ph" }, h("h1", { text: "Risultati per «" + q + "»" }), h("p", { text: L.length + (L.length === 1 ? " articolo" : " articoli") })),
    L.length ? h("div", { class: "nx-feed solo" }, ...L.map((a) => riga(a))) : empty("Nessun articolo trovato. Prova con altre parole o guarda l'archivio.")];
}
/* Archivio: tutte le notizie, anche scadute. Si filtra per sezione (nell'indirizzo), parola e giorno (dal calendario). */
const AR = { q: "", g: 0, n: 40, mese: 0 }, giorno0 = (m) => new Date(m).setHours(0, 0, 0, 0);
function archivio(cat) {
  document.title = (cat ? CATN[cat] + " · " : "") + "Archivio · JH NEWS";
  const base = cat ? ART.filter((a) => (a.cat === cat || a.tags?.includes(cat))) : ART, lista = h("div", { class: "nx-arch" }), cal = h("div", { class: "nx-cal" }), stato = h("p", { class: "nx-arst", role: "status" });
  const q = h("input", { type: "search", value: AR.q, placeholder: "Cerca in archivio", "aria-label": "Cerca in archivio", autocomplete: "off" });
  q.value = AR.q; q.addEventListener("input", () => { AR.q = q.value; AR.g = 0; AR.mese = 0; AR.n = 40; disegna(); });
  function calendario(L) {
    const conta = new Map(); L.forEach((a) => { const g = giorno0(pub(a)); conta.set(g, (conta.get(g) || 0) + 1); });
    const M = [...new Set(L.map((a) => { const d = new Date(pub(a)); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }))]; // mesi con notizie, dal più recente
    if (!M.length) { cal.replaceChildren(); return; }
    if (!M.includes(AR.mese)) AR.mese = M[0];
    const d = new Date(AR.mese), k = M.indexOf(AR.mese), vuoti = (d.getDay() + 6) % 7, fine = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const va = (t, m, et) => h("button", { type: "button", "aria-label": et, disabled: m == null, text: t, onclick: () => { AR.mese = m; calendario(L); const b = cal.querySelector('[aria-label="' + et + '"]'); if (b) b.focus(); } });
    cal.replaceChildren(h("div", { class: "nx-calh" }, va("‹", M[k + 1], "Mese precedente"), h("b", { "aria-live": "polite", text: meseAnno(AR.mese) }), va("›", M[k - 1], "Mese successivo")),
      h("div", { class: "nx-calg" }, ...["L", "M", "M", "G", "V", "S", "D"].map((x) => h("i", { "aria-hidden": "true", text: x })), ...Array.from({ length: vuoti }, () => h("span")),
        ...Array.from({ length: fine }, (_, i) => { const g = new Date(d.getFullYear(), d.getMonth(), i + 1).getTime(), n = conta.get(g); return n ? h("button", { type: "button", "aria-pressed": String(AR.g === g), "aria-label": giorno(g) + ": " + n + (n === 1 ? " notizia" : " notizie"), text: i + 1, onclick: () => { AR.g = AR.g === g ? 0 : g; AR.n = 40; disegna(); const b = cal.querySelector('[data-g="' + g + '"]'); if (b) b.focus(); }, "data-g": g }) : h("span", { text: i + 1 }); })));
  }
  function disegna() {
    const T = trova(AR.q, base); if (AR.g && !T.some((a) => giorno0(pub(a)) === AR.g)) AR.g = 0;
    const L = AR.g ? T.filter((a) => giorno0(pub(a)) === AR.g) : T, G = new Map();
    L.slice(0, AR.n).forEach((a) => { const d = new Date(pub(a)), m = meseAnno(d), g = d.getDate(); if (!G.has(m)) G.set(m, new Map()); if (!G.get(m).has(g)) G.get(m).set(g, []); G.get(m).get(g).push(a); });
    stato.replaceChildren(L.length + (L.length === 1 ? " notizia" : " notizie") + (AR.g ? " · " + giorno(AR.g) : ""), ...(AR.g || AR.q ? [h("button", { type: "button", text: "Mostra tutte", onclick: () => { AR.q = q.value = ""; AR.g = AR.mese = 0; AR.n = 40; disegna(); q.focus(); } })] : []));
    lista.replaceChildren(...(L.length ? [...G].map(([m, D]) => h("section", {}, h("h2", { class: "nx-gg", text: m }), ...[...D].map(([g, A]) => h("div", { class: "nx-ardd" }, h("p", { class: "nx-ard" }, h("b", { text: g }), new Date(pub(A[0])).toLocaleDateString("it-IT", { weekday: "short" })), h("div", {}, ...A.map((a) => riga(a, 1))))))) : [empty("Nessuna notizia con queste parole.")]),
      L.length > AR.n ? h("button", { type: "button", class: "nx-btn", text: "Mostra altre " + Math.min(40, L.length - AR.n), onclick: () => { const n = AR.n; AR.n += 40; disegna(); const a = lista.querySelectorAll(".nx-riga h3 a")[n]; if (a) a.focus(); } }) : "");
    calendario(T);
  }
  const n = (k) => ART.filter((a) => (a.cat === k || a.tags?.includes(k))).length, chip = (t, k, c) => h("a", { href: "#archivio" + (k ? "/" + k : ""), "aria-current": k === cat ? "true" : null }, t + " ", h("small", { text: c }));
  disegna();
  return [h("header", { class: "nx-ph" }, h("h1", { text: "Archivio" }), h("p", { text: "Tutte le notizie di JH NEWS, anche quelle passate." })),
    h("div", { class: "nx-giornale nx-aro" }, h("div", { class: "nx-arf" }, q, h("nav", { class: "nx-chips", "aria-label": "Sezioni dell'archivio" }, chip("Tutte", "", ART.length), ...CATS.filter(([k]) => n(k)).map(([k, t]) => chip(t, k, n(k)))), stato),
      h("details", { class: "nx-rail nx-calbox", open: matchMedia("(min-width: 1001px)").matches }, h("summary", { text: "Scegli un giorno" }), cal), lista)];
}
function video() {
  document.title = "Video notizie · JH NEWS";
  const L = ART.filter((a) => a.vid);
  return [h("header", { class: "nx-ph" }, h("h1", { text: "Video notizie" }), h("p", { text: "Servizi, interviste e approfondimenti della redazione." })),
    L.length ? h("div", { class: "nx-grid3" }, ...L.map((a) => card(a, "mid"))) : empty("I primi video arrivano presto. Intanto segui la diretta del canale."), h("div", { class: "nx-solo" }, diretta(false))];
}
function direttaPage() {
  document.title = "Diretta · JH NEWS";
  return [diretta(true), h("section", { class: "nx-latest" }, sezH("Le ultime notizie"), h("ol", { class: "nx-list" }, ...ART.filter(viva).slice(0, 8).map((a) => h("li", {}, h("time", { text: fa(pub(a)) }), h("a", { href: link(a), text: a.titolo })))))];
}

/* ---------- navigazione ---------- */
let lastRoute = "", stAperto = null;
function route(force) {
  const r = decodeURIComponent(location.hash.slice(1));
  const changed = r !== lastRoute; if (!changed && (!force || (sint && sint.speaking))) return; // mentre legge ad alta voce la pagina non si ridisegna
  lastRoute = r; if (changed && sint) sint.cancel();
  document.querySelectorAll("[data-nav]").forEach((a) => { const on = a.dataset.nav === r || (a.dataset.nav === "" && r.startsWith("sfoglia")) || (a.dataset.nav === "archivio" && r.startsWith("archivio/")); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  if (failed) { main.replaceChildren(diretta(true), empty("Le notizie in questo momento non sono raggiungibili. Riprova tra poco.")); return; }
  if (!loaded) return;
  document.title = "JH NEWS · Il quotidiano di JH TV";
  const [p, arg] = [r.split("/")[0], r.split("/").slice(1).join("/")];
  const view = p === "sezione" && CATN[arg] ? sezione(arg) : p === "articolo" ? articolo(arg) : p === "cerca" ? cerca(arg) : p === "archivio" ? archivio(CATN[arg] ? arg : "") : p === "video" ? video() : p === "diretta" ? direttaPage() : p === "salvate" ? pagSalvate() : home();
  const keep = main.querySelector(".nx-dirbox iframe"); // la diretta non riparte a ogni aggiornamento
  const scriveva = document.activeElement && document.activeElement.matches(".nx-arf input") ? document.activeElement.selectionStart : null;
  main.replaceChildren(...view.filter(Boolean));
  if (!changed && scriveva != null) { const i = main.querySelector(".nx-arf input"); if (i) { i.focus(); i.setSelectionRange(scriveva, scriveva); } } // arriva una notizia mentre cerchi: il cursore resta lì
  const nf = main.querySelector(".nx-dirbox iframe"); if (keep && nf && !changed) nf.replaceWith(keep);
  if (changed) { window.scrollTo(0, 0); if (p) main.focus({ preventScroll: true }); }
  if (stAperto && p !== "sfoglia") stAperto.close();
  if (changed && p === "sfoglia") { const L = daSfogliare(); if (L.length) stAperto = sfoglia({ h, L, voce: arg === "voce", thumb, link, fa, pub, chiudi: () => { const via = stAperto; stAperto = null; if (via && via.dataset.va) return; if (location.hash.startsWith("#sfoglia")) { lastRoute = ""; history.replaceState(null, "", location.pathname + location.search); document.querySelector("[data-nav='']").setAttribute("aria-current", "page"); const b = main.querySelector(".nx-sfo a"); if (b) b.focus({ preventScroll: true }); } } }); }
}
addEventListener("hashchange", () => route());
/* solo le cose del giornale: la diretta qui accanto è JH TV e scrive di continuo le sue, senza questo filtro la pagina si ridisegnava in un giro infinito */
addEventListener("storage", (e) => { if (loaded && (!e.key || (e.key.startsWith("jh_nw_") && e.key !== "jh_nw_visita"))) { contaSalvate(); route(true); } });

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
  /* nel menu e nel piè di pagina solo le sezioni che hanno notizie */
  document.querySelectorAll("#nxNav a[data-nav^='sezione/'], #nxNav a[data-nav='video']").forEach((n) => { const k = n.dataset.nav.split("/")[1]; n.parentElement.hidden = loaded && !ART.some((a) => k ? viva(a) && (a.cat === k || a.tags?.includes(k)) : a.vid); });
  document.querySelectorAll("[data-piede]").forEach((n) => { n.parentElement.hidden = loaded && !ART.some((a) => viva(a) && (a.cat === n.dataset.piede || a.tags?.includes(n.dataset.piede))); });
  ticker(); contaSalvate(); route(true);
}
async function syncRegia() {
  try {
    const next = await R.fetchRegia();
    const sig = JSON.stringify(next.map(a => [a.id,a.titolo,a.testo,a.sommario,a.img,a.cat,a.fonti,pub(a),a.scaduta]));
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
