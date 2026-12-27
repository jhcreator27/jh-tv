/* JH NEWS · pannello redazionale (redazione.html): scrivi, modifica, pubblica, ritira ed elimina gli articoli.
   Accesso: amministratori e chi ha il permesso «Redattore JH NEWS» dal pannello Admin (regole: isEditor).
   Indirizzi: # elenco · #scrivi nuovo articolo · #scrivi/ID modifica (il tasto Indietro torna all'elenco senza perdere il testo). */
const V = new URL(import.meta.url).search;
const F = await import("./jhtv-fb.js" + V);
const N = await import("./jhnews-comune.js" + V);
const { titleKey, fetchRegia } = await import("./jhnews-regia.js" + V);
const { enabled, onAccount, h, fill, whoBar, gate, signInButton, say, fmtDate, ytId, ytEmbed, copyText } = F;
const { CATS, CATN, ms, fa, corpo, fonti, thumb, minLettura, urlNotizia } = N;
const main = document.getElementById("main");
let S, fs, db, me, ART = [], FOGLIO = [], pronto = false, stop = null, dipingi = null;

if (!enabled) gate(main, "Redazione non attiva", "Gli account JH TV non sono ancora collegati.", h("a", { class: "bt", href: "./news.html", text: "Vai a JH NEWS" }));
else onAccount(start);

async function start(s) {
  S = s; whoBar(document.getElementById("who"), s);
  if (stop) { stop(); stop = null; }
  pronto = false; dipingi = null;
  if (!s.user) return gate(main, "Redazione JH NEWS", "Accesso riservato alla redazione. Entra con il tuo account Google.", signInButton());
  ({ fs, db } = s.m); me = s.user.uid;
  let ok = s.role === "admin" && !s.suspended;
  if (!ok) { try { const r = await fs.getDoc(fs.doc(db, "roles", me)); ok = r.exists() && r.data().news === true && !r.data().suspended; } catch (e) {} }
  if (!ok) return gate(main, "Accesso riservato", "Questo account non fa parte della redazione di JH NEWS. Chiedi all'amministrazione di JH TV di darti l'accesso «Redattore JH NEWS».", h("a", { class: "bt", href: "./news.html", text: "Vai a JH NEWS" }));
  stop = fs.onSnapshot(fs.collection(db, "articoli"), (snap) => {
    ART = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.updated) - ms(a.updated));
    if (!pronto) { pronto = true; vai(); } else if (dipingi) dipingi();
  }, (e) => gate(main, "Articoli non raggiungibili", "Non riesco a leggere gli articoli (" + (e.code || e.message) + "). Controlla la connessione e riprova.", h("button", { class: "bt main", type: "button", text: "Riprova", onclick: () => location.reload() })));
  fetchRegia().then((L) => { FOGLIO = L.filter((a) => !a.scaduta).sort((a, b) => ms(b.pubAt) - ms(a.pubAt)); if (dipingi) dipingi(); }).catch(() => {});
}
function vai() {
  if (!pronto) return;
  const [p, id] = location.hash.slice(1).split("/");
  if (p !== "scrivi") return elenco();
  const a = id ? ART.find((x) => x.id === id) : null;
  if (id && !a) { history.replaceState(null, "", "#"); elenco(); return nota("Questo articolo non c'è più.", "err"); }
  scrivi(a);
}
addEventListener("hashchange", () => { vai(); scrollTo(0, 0); });
const errore = (e) => e.code === "permission-denied" ? "Il database non ha accettato la modifica: il tuo account potrebbe non avere più il permesso di redattore." : "Non riuscito (" + (e.code || e.message) + "). Riprova.";

/* ---------- testo non ancora salvato: resta su questo dispositivo finché non si salva o si scarta ---------- */
const PRE = () => "jh_rx_" + me + "_";
const loc = {
  get(id) { try { return JSON.parse(localStorage.getItem(PRE() + id)); } catch (e) { return null; } },
  set(id, v) { try { localStorage.setItem(PRE() + id, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(id) { try { localStorage.removeItem(PRE() + id); } catch (e) {} },
  tutti() { try { return Object.keys(localStorage).filter((k) => k.startsWith(PRE())).map((k) => k.slice(PRE().length)); } catch (e) { return []; } } };
const ora = (m) => new Date(m).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/* ---------- elenco ---------- */
let filtro = "tutti", cerca = "", avviso = null;
function nota(t, kind) { avviso = [t, kind, Date.now()]; const m = main.querySelector(".msg"); if (m) say(m, t, kind); }
function elenco() {
  document.title = "Redazione · JH NEWS";
  const tabs = h("div", { class: "rx-tabs", role: "group", "aria-label": "Mostra" }), ul = h("ul", { class: "rx-list" }), msg = h("p", { class: "msg", role: "status" }), sospesi = h("div");
  const inp = h("input", { type: "search", placeholder: "Cerca per titolo, autore o sezione", value: cerca, "aria-label": "Cerca negli articoli" });
  inp.addEventListener("input", () => { cerca = inp.value; dipingi(); });
  main.replaceChildren(
    h("div", { class: "rx-top" }, h("h1", { text: "Redazione" }), h("a", { class: "bt main", href: "#scrivi", text: "Scrivi un articolo" })),
    sospesi, h("div", { class: "rx-bar" }, tabs, inp), msg, ul);
  if (avviso && Date.now() - avviso[2] < 10000) say(msg, avviso[0], avviso[1]);
  dipingi = () => {
    const T = { tutti: ART, bozza: ART.filter((a) => a.stato === "bozza"), pubblicato: ART.filter((a) => a.stato === "pubblicato"), foglio: FOGLIO }, q = titleKey(cerca);
    tabs.replaceChildren(...[["tutti", "Tutti"], ["bozza", "Bozze"], ["pubblicato", "In pagina"], ["foglio", "Dal foglio"]].map(([k, t]) => h("button", { type: "button", "aria-pressed": String(k === filtro), onclick: () => { filtro = k; dipingi(); tabs.querySelector('[aria-pressed="true"]').focus(); } }, t, h("i", { text: T[k].length }))));
    fill(sospesi, loc.tutti().map((id) => [id, loc.get(id)]).filter(([id, v]) => v && (id === "nuovo" || ART.some((a) => a.id === id))).map(([id, v]) => h("p", { class: "rx-sosp" }, h("span", {}, "Non salvato: ", h("b", { text: v.d.titolo || "articolo senza titolo" }), " · " + ora(v.at)), h("a", { class: "bt sm", href: "#scrivi" + (id === "nuovo" ? "" : "/" + id), text: "Riprendi" }))));
    const L = T[filtro].filter((a) => !q || titleKey(a.titolo + " " + a.autore + " " + CATN[a.cat]).includes(q));
    ul.replaceChildren(...L.map(riga));
    if (!L.length) ul.append(h("li", { class: "empty" }, cerca ? "Nessun articolo per «" + cerca + "»." : filtro === "foglio" ? "Nessuna notizia attiva nel foglio della Regia." : filtro === "bozza" ? "Nessuna bozza in sospeso." : "Ancora nessun articolo. Comincia da «Scrivi un articolo»."));
  };
  dipingi();
}
function riga(a) {
  const u = thumb(a), on = a.stato === "pubblicato", sulFoglio = filtro === "foglio";
  return h("li", {},
    u ? h("img", { src: u, alt: "", loading: "lazy" }) : h("span", { class: "rx-noimg", "aria-hidden": "true", text: (CATN[a.cat] || "J")[0] }),
    h("div", { class: "rx-tx" },
      h("p", { class: "rx-st" }, h("span", { class: sulFoglio || on ? "on" : "", text: sulFoglio ? "Dal foglio" : on ? "In pagina" : "Bozza" }), CATN[a.cat],
        a.evidenza ? h("em", { text: "In evidenza" }) : null, a.ultimora ? h("em", { class: "ul", text: "Ultim'ora" }) : null, a.sponsor ? h("em", { text: "Sponsorizzato" }) : null),
      h("b", { text: a.titolo }), h("small", { text: a.autore + " · " + (on || sulFoglio ? "pubblicato " + fa(ms(a.pubAt)) : "modificato " + fa(ms(a.updated))) })),
    h("div", { class: "rx-ac" },
      sulFoglio ? null : h("a", { class: "bt sm main", href: "#scrivi/" + a.id, text: "Modifica" }),
      on || sulFoglio ? h("a", { class: "bt sm", href: "./news.html#articolo/" + a.id, target: "_blank", rel: "noopener", text: "Apri" }) : null,
      on || sulFoglio ? h("button", { class: "bt sm", type: "button", text: "Copia link", onclick: () => { copyText(urlNotizia(a), main.querySelector(".msg"), "Link copiato."); } }) : null,
      sulFoglio ? null : h("button", { class: "bt sm", type: "button", text: on ? "Ritira" : "Pubblica", onclick: () => setStato(a, on ? "bozza" : "pubblicato") }),
      sulFoglio || on ? null : h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: () => del(a) })));
}
async function setStato(a, stato) {
  if (stato === "bozza" && !confirm("Ritirare l'articolo? Sparisce dal giornale e torna tra le bozze.")) return;
  const { id, ...d } = a; d.stato = stato; d.updated = fs.serverTimestamp();
  if (stato === "pubblicato" && !a.pubAt) d.pubAt = fs.serverTimestamp();
  try { await fs.setDoc(fs.doc(db, "articoli", id), d); nota(stato === "pubblicato" ? "Pubblicato: è già sul giornale." : "Articolo ritirato: è tra le bozze.", "ok"); }
  catch (e) { nota(errore(e), "err"); }
}
async function del(a) {
  if (!confirm("Eliminare per sempre «" + a.titolo + "»? Non si può annullare.")) return;
  try { await fs.deleteDoc(fs.doc(db, "articoli", a.id)); loc.del(a.id); nota("Articolo eliminato.", "ok"); }
  catch (e) { nota(errore(e), "err"); }
}

/* ---------- scrittura ---------- */
function scrivi(a) {
  dipingi = null; document.title = (a ? "Modifica" : "Nuovo articolo") + " · Redazione JH NEWS";
  let base = a ? ms(a.updated) : 0, chiave = a ? a.id : "nuovo", ref = a ? fs.doc(db, "articoli", a.id) : fs.doc(fs.collection(db, "articoli"));
  const mai = { titolo: "", occhiello: "", sommario: "", testo: "", cat: "palermo", autore: S.user.displayName || "Redazione JH NEWS", img: "", imgCap: "", vid: "", fonti: "", evidenza: false, ultimora: false, sponsor: "" };
  const salvato = loc.get(chiave), v = { ...mai, ...a, ...(salvato && salvato.d) };
  if (salvato) base = salvato.base;
  const campo = (name, label, o = {}) => { const id = "rx-" + name, el = h(o.area ? "textarea" : "input", { id, name, maxlength: o.max, rows: o.rows, placeholder: o.ph, "aria-describedby": o.help ? id + "-h" : null }); el.value = v[name] || "";
    return h("div", { class: "fld" }, h("label", { for: id, text: label }), o.help ? h("small", { id: id + "-h", text: o.help }) : null, o.sopra || null, el); };
  const cat = h("select", { id: "rx-cat", name: "cat" }, ...CATS.filter(([k])=>!["attualita","cinema","scienza","salute","ambiente"].includes(k)).map(([k, t]) => h("option", { value: k, text: t, selected: k === v.cat })));
  const chk = (name, label, help) => h("label", { class: "rx-chk" }, h("input", { type: "checkbox", name, checked: !!v[name] }), h("span", {}, h("b", { text: label }), h("small", { text: help })));
  const strumenti = h("div", { class: "rx-fmt", role: "group", "aria-label": "Formattazione" }, ...[["Sottotitolo", "## "], ["Citazione", "> "], ["Elenco", "- "], ["Tabella", ""]].map(([t, p]) => h("button", { type: "button", text: t, onclick: () => formatta(p) })));
  const msg = h("p", { class: "msg", role: "status" }), stato = h("small", { class: "rx-auto" }), azioni = h("div", { class: "rx-azioni" }), punti = h("ul", { class: "rx-check" }), carta = h("article", { class: "nx-art" });
  const scrivo = h("button", { type: "button", "aria-pressed": "true", text: "Scrivi", onclick: () => vista(false) }), leggo = h("button", { type: "button", "aria-pressed": "false", text: "Anteprima", onclick: () => vista(true) });
  const form = h("form", { class: "rx-form", novalidate: true },
    h("section", {}, campo("titolo", "Titolo", { area: true, rows: 2, max: 160, ph: "Che cosa è successo, in una riga" }), h("small", { class: "rx-conta" }),
      campo("sommario", "Sommario", { area: true, rows: 2, max: 400, help: "Due righe sotto il titolo, anche in prima pagina." }),
      campo("testo", "Testo dell'articolo", { area: true, rows: 16, max: 20000, help: "Lascia una riga vuota tra i paragrafi.", sopra: strumenti })),
    h("section", {}, h("h2", { text: "Foto e video" }), h("div", { class: "rx-row" }, campo("img", "Indirizzo della foto", { max: 2000, ph: "https://…/foto.jpg" }), campo("imgCap", "Didascalia e crediti", { max: 200, ph: "Foto: nome dell'autore" })), campo("vid", "Video YouTube", { max: 200, ph: "https://youtube.com/watch?v=…", help: "Compare in cima all'articolo e nella pagina Video." })),
    h("section", {}, h("h2", { text: "Fonti" }), campo("fonti", "Da dove arriva la notizia", { area: true, rows: 3, max: 3000, help: "Una per riga: «Nome | https://indirizzo», oppure solo il nome." })),
    h("section", {}, h("h2", { text: "Sul giornale" }), h("div", { class: "rx-row" }, h("div", { class: "fld" }, h("label", { for: "rx-cat", text: "Sezione" }), cat), campo("occhiello", "Occhiello", { max: 60, ph: "Es. Mobilità" }), campo("autore", "Autore", { max: 80 })),
      h("div", { class: "rx-row" }, chk("evidenza", "In evidenza", "Apre la prima pagina"), chk("ultimora", "Ultim'ora", "Nella striscia rossa per 24 ore")),
      campo("sponsor", "Sponsorizzato da", { max: 80, ph: "Solo se è un contenuto a pagamento", help: "Il lettore vedrà «Sponsorizzato» accanto al titolo." })),
    h("section", {}, h("h2", { text: "Prima di pubblicare" }), punti),
    h("div", { class: "rx-foot" }, msg, azioni));
  const E = form.elements, recupero = salvato ? h("p", { class: "rx-sosp", role: "status" }, h("span", { text: "Ho ripreso il testo non salvato del " + ora(salvato.at) + "." }), h("button", { class: "bt sm", type: "button", text: "Scarta", onclick: () => { if (confirm("Scartare il testo non salvato?")) { loc.del(chiave); scrivi(a); } } })) : null;
  const pag = h("div", { class: "rx-desk" }, form, h("aside", { class: "rx-carta", "aria-label": "Anteprima dell'articolo" }, carta));
  fill(main, h("div", { class: "rx-top" }, h("a", { class: "rx-back", href: "#", text: "‹ Tutti gli articoli" }), stato, h("div", { class: "rx-tabs rx-sw", role: "group", "aria-label": "Vista" }, scrivo, leggo)), recupero, pag);

  function vista(ant) { pag.classList.toggle("ant", ant); scrivo.setAttribute("aria-pressed", String(!ant)); leggo.setAttribute("aria-pressed", String(ant)); scrollTo(0, 0); }
  function val() { const g = (n) => E[n].value.trim(), yt = g("vid");
    return { titolo: g("titolo").replace(/\s+/g, " "), occhiello: g("occhiello"), sommario: g("sommario"), testo: E.testo.value.replace(/\r/g, "").trim(), cat: E.cat.value, autore: g("autore"), img: g("img"), imgCap: g("imgCap"), vid: yt ? ytId(yt) || "?" : "", fonti: g("fonti"), evidenza: E.evidenza.checked, ultimora: E.ultimora.checked, sponsor: g("sponsor") }; }
  /* mette il segno davanti alle righe scelte, in un blocco a parte */
  function formatta(p) {
    const t = E.testo, da = t.value.lastIndexOf("\n", t.selectionStart - 1) + 1, i = t.value.indexOf("\n", t.selectionEnd), a2 = i < 0 ? t.value.length : i, r = t.value.slice(da, a2);
    const nuovo = p ? r.split("\n").map((x) => p + x).join("\n") : (r ? r + "\n\n" : "") + "Voce | Valore\nPrimo | 10\nSecondo | 20", prima = t.value.slice(0, da), dopo = t.value.slice(a2);
    const su = prima && !prima.endsWith("\n\n") ? "\n" : "", giu = dopo && !dopo.startsWith("\n\n") ? "\n" : "";
    t.setRangeText(su + nuovo + giu, da, a2, "end"); t.selectionStart = t.selectionEnd = da + su.length + nuovo.length; t.focus(); cambia();
  }
  let fotoKo = "";
  function aggiorna() {
    const d = val(), F2 = fonti(d.fonti), n = d.testo ? d.testo.split(/\s+/).length : 0, foto = h("img", { src: /^https:\/\//.test(d.img) ? d.img : null, alt: "" });
    foto.addEventListener("error", () => { if (fotoKo !== d.img) { fotoKo = d.img; aggiorna(); } });
    form.querySelector(".rx-conta").textContent = d.titolo.length + " caratteri" + (d.titolo.length > 90 ? ": su Google verrà tagliato" : "");
    fill(carta, h("span", { class: "nx-kick", text: d.sponsor ? "Sponsorizzato · " + d.sponsor : d.occhiello || CATN[d.cat] }), h("h1", { text: d.titolo || "Il titolo comparirà qui" }), d.sommario ? h("p", { class: "nx-lede", text: d.sommario }) : null,
      h("p", { class: "nx-by" }, h("b", { text: d.autore }), " · " + minLettura(d.testo) + " min di lettura"),
      d.vid && d.vid !== "?" ? h("img", { src: thumb({ vid: d.vid }), alt: "" }) : null, foto.getAttribute("src") && fotoKo !== d.img ? h("figure", { class: "nx-fig" }, foto, d.imgCap ? h("figcaption", { text: d.imgCap }) : null) : null,
      h("div", { class: "nx-body" }, ...corpo(h, d.testo)), F2.length ? h("section", { class: "nx-src" }, h("h2", { text: "Fonti" }), h("ul", {}, ...F2.map((x) => h("li", { text: x.t })))) : null);
    const k = titleKey(d.titolo), doppio = k && ART.concat(FOGLIO).some((x) => x.id !== chiave && titleKey(x.titolo) === k);
    punti.replaceChildren(...[
      [d.titolo.length >= 5 && !doppio, doppio ? "Titolo già usato da un altro articolo" : "Titolo"], [d.sommario, "Sommario"], [n >= 80, "Testo: " + n + (n === 1 ? " parola" : " parole") + (n < 80 ? ", è molto breve" : "")], [F2.length, F2.length ? "Fonti indicate" : "Nessuna fonte indicata"],
      [(d.img && fotoKo !== d.img) || (d.vid && d.vid !== "?"), d.img && fotoKo === d.img ? "La foto non si apre: controlla l'indirizzo" : "Foto o video"], d.img ? [d.imgCap, "Crediti della foto"] : null]
      .filter(Boolean).map(([ok, t]) => h("li", { class: ok ? "ok" : "" }, h("i", { "aria-hidden": "true", text: ok ? "✓" : "!" }), t, h("span", { class: "rx-sr", text: ok ? " (a posto)" : " (da controllare)" }))));
  }
  let tm;
  const tieni = () => { const d = val(); d.vid = E.vid.value.trim(); stato.textContent = loc.set(chiave, { at: Date.now(), base, d }) ? "Testo al sicuro su questo dispositivo" : "Non riesco a tenere una copia: salva spesso la bozza"; };
  function cambia() { tieni(); clearTimeout(tm); tm = setTimeout(aggiorna, 200); }
  form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid")) { e.target.removeAttribute("aria-invalid"); say(msg, ""); } cambia(); });
  function bottoni() { const on = a && a.stato === "pubblicato";
    fill(azioni, h("button", { class: "bt main", type: "submit", value: "pubblicato", text: on ? "Aggiorna l'articolo" : "Pubblica" }), h("button", { class: "bt", type: "submit", value: "bozza", text: on ? "Ritira dal giornale" : "Salva bozza" }), on ? h("a", { class: "bt", href: "./news.html#articolo/" + a.id, target: "_blank", rel: "noopener", text: "Apri" }) : null); }
  function controlla(d) {
    if (d.titolo.length < 5) return ["titolo", "Scrivi un titolo di almeno 5 caratteri."];
    if (d.autore.length < 2) return ["autore", "Scrivi il nome dell'autore."];
    if (d.img && !/^https:\/\//.test(d.img)) return ["img", "L'indirizzo della foto deve iniziare con https://"];
    if (d.vid === "?") return ["vid", "Non riconosco il link YouTube: incolla l'indirizzo del video."];
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const st = (e.submitter && e.submitter.value) || "bozza", d = val(), bad = controlla(d);
    if (bad) { E[bad[0]].setAttribute("aria-invalid", "true"); E[bad[0]].focus(); return say(msg, bad[1], "err"); }
    if (st === "bozza" && a && a.stato === "pubblicato" && !confirm("Ritirare l'articolo? Sparisce dal giornale e torna tra le bozze.")) return;
    azioni.querySelectorAll("button").forEach((b) => { b.disabled = true; }); say(msg, "Salvataggio in corso…");
    try {
      if (a) { const ora2 = await fs.getDoc(ref); if (!ora2.exists()) throw { message: "l'articolo è stato eliminato da un'altra persona" };
        if (ms(ora2.data().updated) !== base && !confirm("Un'altra persona ha modificato questo articolo mentre scrivevi. Sostituire la sua versione con la tua?")) { say(msg, "Non salvato. Il tuo testo resta su questo dispositivo.", "err"); return bottoni(); } }
      const doc = { ...d, stato: st, updated: fs.serverTimestamp(), created: a ? a.created : fs.serverTimestamp(), by: a ? a.by : me };
      if (a && a.pubAt) doc.pubAt = a.pubAt; else if (st === "pubblicato") doc.pubAt = fs.serverTimestamp();
      await fs.setDoc(ref, doc);
      const r = await fs.getDoc(ref); loc.del(chiave);
      a = { id: ref.id || ref.path.split("/").pop(), ...r.data() }; chiave = a.id; base = ms(a.updated);
      if (form.isConnected) history.replaceState(null, "", "#scrivi/" + a.id);
      if (recupero) recupero.remove();
      stato.textContent = ""; say(msg, st === "pubblicato" ? "Pubblicato: è già sul giornale." : "Bozza salvata.", "ok");
      /* scritto altro mentre salvava? la copia locale riparte da qui */
      if (JSON.stringify(val()) !== JSON.stringify(d)) tieni();
    } catch (x) { say(msg, errore(x) + " Il tuo testo resta su questo dispositivo.", "err"); }
    bottoni();
  });
  E.titolo.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); E.sommario.focus(); } });
  bottoni(); aggiorna();
  if (!a && !salvato) E.titolo.focus();
}
