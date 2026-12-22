/* JH NEWS · pannello redazionale (redazione.html): scrivi, modifica, pubblica, ritira ed elimina gli articoli.
   Accesso: amministratori e chi ha il permesso «Redattore JH NEWS» dal pannello Admin (regole: isEditor). */
const V = new URL(import.meta.url).search;
const F = await import("./jhtv-fb.js" + V);
const N = await import("./jhnews-comune.js" + V);
const { enabled, onAccount, h, whoBar, gate, signInButton, say, fmtDate, ytId } = F;
const { CATS, CATN, ms, corpo, fonti } = N;
const main = document.getElementById("main");
let S, fs, db, me, ART = [], stop = null;

if (!enabled) gate(main, "Redazione non attiva", "Gli account JH TV non sono ancora collegati.", h("a", { class: "bt", href: "./news.html", text: "Vai a JH NEWS" }));
else onAccount(start);

async function start(s) {
  S = s; whoBar(document.getElementById("who"), s);
  if (stop) { stop(); stop = null; }
  if (!s.user) return gate(main, "Redazione JH NEWS", "Accesso riservato alla redazione. Entra con il tuo account Google.", signInButton());
  ({ fs, db } = s.m); me = s.user.uid;
  let ok = s.role === "admin" && !s.suspended;
  if (!ok) { try { const r = await fs.getDoc(fs.doc(db, "roles", me)); ok = r.exists() && r.data().news === true && !r.data().suspended; } catch (e) {} }
  if (!ok) return gate(main, "Accesso riservato", "Questo account non fa parte della redazione di JH NEWS. Chiedi all'amministrazione di JH TV di darti l'accesso «Redattore JH NEWS».", h("a", { class: "bt", href: "./news.html", text: "Vai a JH NEWS" }));
  stop = fs.onSnapshot(fs.collection(db, "articoli"), (snap) => { ART = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.updated) - ms(a.updated)); if (!editing) list(); },
    (e) => say(main.querySelector(".msg") || main, "Non riesco a leggere gli articoli (" + (e.code || e.message) + ").", "err"));
  list();
}

/* ---------- elenco ---------- */
let editing = false, filtro = "tutti", cerca = "", flash = null;
/* messaggio che resta anche quando l'elenco si ridisegna da solo (aggiornamenti in tempo reale) */
const note = (t, kind) => { flash = [t, kind, Date.now()]; const m = main.querySelector(".msg"); if (m) say(m, t, kind); };
function list() {
  editing = false;
  const q = cerca.toLowerCase();
  const L = ART.filter((a) => (filtro === "tutti" || a.stato === filtro) && (!q || (a.titolo + " " + a.autore + " " + CATN[a.cat]).toLowerCase().includes(q)));
  const sel = h("select", { "aria-label": "Mostra" }, ...[["tutti", "Tutti"], ["bozza", "Bozze"], ["pubblicato", "Pubblicati"]].map(([v, t]) => h("option", { value: v, text: t, selected: v === filtro })));
  sel.addEventListener("change", () => { filtro = sel.value; list(); });
  const inp = h("input", { type: "search", placeholder: "Cerca per titolo, autore, sezione…", value: cerca, "aria-label": "Cerca negli articoli" });
  inp.addEventListener("input", () => { cerca = inp.value; clearTimeout(inp._t); inp._t = setTimeout(() => { list(); const i = main.querySelector('input[type="search"]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
  const n = { b: ART.filter((a) => a.stato === "bozza").length, p: ART.filter((a) => a.stato === "pubblicato").length };
  main.replaceChildren(
    h("div", { class: "apptitle" }, h("h1", {}, "Redazione ", h("span", { text: "JH NEWS" })), h("p", { text: n.p + " pubblicati · " + n.b + " bozze" })),
    h("div", { class: "rx-bar" }, h("button", { class: "bt main", type: "button", text: "＋ Nuovo articolo", onclick: () => edit(null) }), inp, sel, h("a", { class: "bt", href: "./news.html", target: "_blank", rel: "noopener", text: "Apri il giornale ↗" })),
    h("p", { class: "msg", role: "status" }),
    L.length ? h("ul", { class: "list" }, ...L.map((a) => h("li", { class: "row" },
      h("div", { class: "tx" },
        h("span", { class: "badge" + (a.stato === "pubblicato" ? " cr" : ""), text: a.stato === "pubblicato" ? "Pubblicato" : "Bozza" }), " ",
        a.evidenza ? h("span", { class: "badge", text: "In evidenza" }) : null, a.ultimora ? h("span", { class: "badge bad", text: "Ultim'ora" }) : null, a.sponsor ? h("span", { class: "badge", text: "Sponsorizzato" }) : null,
        h("b", { style: "display:block;margin-top:4px", text: a.titolo }),
        h("small", { text: [CATN[a.cat], a.autore, (a.stato === "pubblicato" ? "pubblicato " + fmtDate(a.pubAt) : "modificato " + fmtDate(a.updated))].filter(Boolean).join(" · ") })),
      h("div", { class: "ac" },
        h("button", { class: "bt sm main", type: "button", text: "Modifica", onclick: () => edit(a) }),
        a.stato === "pubblicato" ? h("a", { class: "bt sm", href: "./news.html#articolo/" + a.id, target: "_blank", rel: "noopener", text: "Apri" }) : null,
        h("button", { class: "bt sm", type: "button", text: a.stato === "pubblicato" ? "Ritira" : "Pubblica", onclick: () => setStato(a, a.stato === "pubblicato" ? "bozza" : "pubblicato") }),
        h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: () => del(a) })))))
      : h("p", { class: "empty", text: ART.length ? "Nessun articolo con questi filtri." : "Nessun articolo ancora: scrivi il primo con «Nuovo articolo»." }));
  if (flash && Date.now() - flash[2] < 10000) say(main.querySelector(".msg"), flash[0], flash[1]);
}
const clean = (a) => { const { id, ...d } = a; return d; };
async function setStato(a, stato) {
  if (stato === "bozza" && !confirm("Ritirare l'articolo? Sparisce dal giornale e torna tra le bozze.")) return;
  const d = { ...clean(a), stato, updated: fs.serverTimestamp() };
  if (stato === "pubblicato" && !a.pubAt) d.pubAt = fs.serverTimestamp();
  try { await fs.setDoc(fs.doc(db, "articoli", a.id), d); note(stato === "pubblicato" ? "Pubblicato: è già sul giornale." : "Articolo ritirato.", "ok"); }
  catch (e) { note("Non riuscito (" + (e.code || e.message) + ").", "err"); }
}
async function del(a) {
  if (!confirm("Eliminare per sempre «" + a.titolo + "»? Non si può annullare.")) return;
  try { await fs.deleteDoc(fs.doc(db, "articoli", a.id)); note("Articolo eliminato.", "ok"); }
  catch (e) { note("Non eliminato (" + (e.code || e.message) + ").", "err"); }
}

/* ---------- scrittura ---------- */
function edit(a) {
  editing = true;
  const v = a || { titolo: "", occhiello: "", sommario: "", testo: "", cat: "palermo", autore: S.user.displayName || "Redazione JH NEWS", img: "", imgCap: "", vid: "", fonti: "", evidenza: false, ultimora: false, sponsor: "", stato: "bozza" };
  const inp = (name, label, o = {}) => { const el = h(o.area ? "textarea" : "input", { name, maxlength: String(o.max || 200), value: o.area ? undefined : v[name] || "", rows: o.rows, placeholder: o.ph || "", required: !!o.req }); if (o.area) el.value = v[name] || ""; return h("label", { class: "fld" + (o.wide ? " wide" : "") }, label, o.help ? h("small", { text: o.help }) : null, el); };
  const cat = h("select", { name: "cat" }, ...CATS.map(([k, t]) => h("option", { value: k, text: t, selected: k === v.cat })));
  const chk = (name, label, help) => h("label", { class: "rx-chk" }, h("input", { type: "checkbox", name, checked: !!v[name] }), h("span", {}, h("b", { text: label }), h("small", { text: help })));
  const form = h("form", { class: "panel rx-form", novalidate: true },
    h("h2", { text: a ? "Modifica articolo" : "Nuovo articolo" }),
    inp("titolo", "Titolo", { max: 160, req: true, wide: true, ph: "Il titolo della notizia" }),
    h("div", { class: "rx-row" }, h("label", { class: "fld" }, "Sezione", cat), inp("occhiello", "Occhiello (facoltativo)", { max: 60, ph: "Es. Mobilità" }), inp("autore", "Autore", { max: 80, req: true })),
    inp("sommario", "Sommario", { area: true, rows: 2, max: 400, wide: true, help: "Due righe che riassumono la notizia: compaiono sotto il titolo e in prima pagina." }),
    inp("testo", "Testo dell'articolo", { area: true, rows: 14, max: 20000, wide: true, help: "Lascia una riga vuota tra i paragrafi. «## » all'inizio di una riga crea un sottotitolo, «> » una citazione." }),
    h("div", { class: "rx-row" }, inp("img", "Immagine (indirizzo https)", { max: 2000, ph: "https://…/foto.jpg" }), inp("imgCap", "Didascalia e crediti foto", { max: 200, ph: "Foto: …" })),
    inp("vid", "Video YouTube (facoltativo)", { max: 200, ph: "https://youtube.com/watch?v=…", wide: true, help: "Per video notizie, servizi e interviste: compare in cima all'articolo e nella sezione Video." }),
    inp("fonti", "Fonti", { area: true, rows: 3, max: 3000, wide: true, help: "Una per riga: «Nome | https://indirizzo» oppure solo il nome." }),
    h("div", { class: "rx-row" }, chk("evidenza", "In evidenza", "Apertura della prima pagina"), chk("ultimora", "Ultim'ora", "Nella striscia rossa per 24 ore")),
    inp("sponsor", "Contenuto sponsorizzato da (lascia vuoto se non lo è)", { max: 80, ph: "Nome dell'azienda", wide: true }),
    h("p", { class: "msg", role: "status" }),
    h("div", { class: "btns rx-btns" },
      h("button", { class: "bt main", type: "submit", value: "pubblicato", text: v.stato === "pubblicato" ? "Aggiorna l'articolo pubblicato" : "Pubblica" }),
      h("button", { class: "bt", type: "submit", value: "bozza", text: v.stato === "pubblicato" ? "Ritira e salva come bozza" : "Salva bozza" }),
      h("button", { class: "bt", type: "button", text: "Anteprima", onclick: () => preview() }),
      h("button", { class: "bt", type: "button", text: "Annulla", onclick: () => { if (!dirty || confirm("Uscire senza salvare?")) list(); } })),
    h("div", { class: "rx-prev", hidden: true }));
  let dirty = false; form.addEventListener("input", () => { dirty = true; });
  const val = () => { const g = (n) => form.elements[n].value.trim(); const yt = g("vid");
    return { titolo: g("titolo"), occhiello: g("occhiello"), sommario: g("sommario"), testo: form.elements.testo.value.replace(/\r/g, "").trim(), cat: form.elements.cat.value, autore: g("autore"), img: g("img"), imgCap: g("imgCap"), vid: yt ? ytId(yt) || "?" : "", fonti: g("fonti"), evidenza: form.elements.evidenza.checked, ultimora: form.elements.ultimora.checked, sponsor: g("sponsor") }; };
  const msg = form.querySelector(".msg");
  function check(d) {
    if (d.titolo.length < 5) return ["titolo", "Scrivi un titolo di almeno 5 caratteri."];
    if (d.autore.length < 2) return ["autore", "Scrivi il nome dell'autore."];
    if (d.img && !/^https:\/\//.test(d.img)) return ["img", "L'immagine deve essere un indirizzo che inizia con https://"];
    if (d.vid === "?") return ["vid", "Non riconosco il link YouTube: incolla l'indirizzo del video."];
    return null;
  }
  function preview() {
    const d = val(), box = form.querySelector(".rx-prev");
    box.hidden = false;
    box.replaceChildren(h("p", { class: "rx-pl", text: "Anteprima" }), h("span", { class: "rx-k", text: d.occhiello || CATN[d.cat] }), h("h1", { text: d.titolo || "(senza titolo)" }), d.sommario ? h("p", { class: "rx-lede", text: d.sommario }) : null,
      h("p", { class: "rx-by", text: d.autore }), d.img ? h("img", { src: d.img, alt: "" }) : null, h("div", { class: "rx-body" }, ...corpo(h, d.testo)),
      fonti(d.fonti).length ? h("p", { class: "rx-by", text: "Fonti: " + fonti(d.fonti).map((f) => f.t).join(", ") }) : null);
    box.scrollIntoView({ behavior: "smooth" });
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const stato = (e.submitter && e.submitter.value) || "bozza", d = val(), bad = check(d);
    if (bad) { form.elements[bad[0]].focus(); return say(msg, bad[1], "err"); }
    const ref = a ? fs.doc(db, "articoli", a.id) : fs.doc(fs.collection(db, "articoli"));
    const doc = { ...d, stato, updated: fs.serverTimestamp(), created: a ? a.created : fs.serverTimestamp(), by: a ? a.by : me };
    if (stato === "pubblicato") doc.pubAt = a && a.pubAt ? a.pubAt : fs.serverTimestamp(); else if (a && a.pubAt) doc.pubAt = a.pubAt;
    form.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try { await fs.setDoc(ref, doc); dirty = false; list(); note(stato === "pubblicato" ? "Pubblicato: «" + d.titolo + "» è sul giornale." : "Bozza salvata.", "ok"); }
    catch (x) { form.querySelectorAll("button").forEach((b) => { b.disabled = false; }); say(msg, "Non salvato (" + (x.code || x.message) + "). Controlla i campi e riprova.", "err"); }
  });
  main.replaceChildren(form);
  form.elements.titolo.focus();
}
