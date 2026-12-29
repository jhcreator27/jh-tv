/* JH TV · account sul sito: accesso Google, profilo, sincronizzazione di lista e cronologia, richiesta Creator,
   fila «Dai creator di JH TV» nell'On Demand. Spento se js/jhtv-firebase-config.js non è compilato. */
const { enabled, onAccount, signIn, loginErr, inApp, APP, G_ICON, signOut, h, fb, ytThumb, deleteAccount, notifyAdmin } = await import("./jhtv-fb.js" + new URL(import.meta.url).search);

const KEYS = ["jh_mylist", "jh_od"];
const notifyCreator = (resubmit) => notifyAdmin("JH TV - Richiesta Creator", resubmit ? "Una richiesta Creator è stata ripresentata: aprila nel pannello Admin." : "È arrivata una nuova richiesta per diventare Creator: aprila nel pannello Admin.", "richieste");
const rawSet = Storage.prototype.setItem;
const readJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
let box, st = { user: null }, pushT = 0, syncMsg = "", deleted = false, nuovo = false;
// Arrivo da «Diventa Creator» (./?creator=1#profilo): porta dritto alla richiesta, anche dopo l'accesso con Google
let wantCreator = new URLSearchParams(location.search).has("creator");

function init() {
  const prof = document.getElementById("profilo");
  const wrap = prof && prof.querySelector(".wrap");
  if (!wrap) return;
  box = h("div", { class: "acc", id: "accBox" }, h("p", { text: "Caricamento account…" }));
  wrap.insertBefore(box, document.getElementById("profBody"));
  if (!readJ("jh_acc", 0)) render(); // chi non è mai entrato qui vede subito l'invito, senza attese né salti
  addEventListener("hashchange", () => { if (location.hash === "#profilo") aggiorna(); }); setTimeout(aggiorna, 3500); // la Libreria arriva dopo
  // Ogni modifica locale a lista o progressi viene inviata all'account (se connesso).
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === localStorage && KEYS.includes(k) && st.user && !st.suspended) schedulePush(); };
  onAccount(async (s) => { st = s; try { s.user ? rawSet.call(localStorage, "jh_acc", "1") : localStorage.removeItem("jh_acc"); } catch (e) {} if (window.jhTemi) window.jhTemi.utente(!!s.user && !s.suspended); if (s.user && !s.suspended) { try { await pull(); } catch (e) { syncMsg = "Sincronizzazione non riuscita: riprova più tardi."; } } render(); })
    .catch(() => box.replaceChildren(h("p", { class: "msg", text: "Gli account non sono raggiungibili in questo momento: lista e cronologia restano su questo dispositivo." })));
  creatorRail();
}

function refreshSite() { try { window.jhRefresh(); } catch (e) {} }

function mergeHistory(remote, od) {
  const H = Object.assign({}, remote || {});
  for (const id in od) { const o = od[id]; if (o && (!H[id] || (H[id].at || 0) < (o.at || 0))) H[id] = { t: o.t | 0, d: o.d | 0, at: o.at | 0 }; }
  return Object.fromEntries(Object.entries(H).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 300));
}

async function pull() {
  const { fs, db } = st.m, ref = fs.doc(db, "userdata", st.user.uid);
  const snap = await fs.getDoc(ref), R = snap.exists() ? snap.data() : { mylist: [], history: {} };
  const list = [...new Set([...readJ("jh_mylist", []), ...(R.mylist || [])])].filter(x => typeof x === "string").slice(0, 60);
  const od = readJ("jh_od", {}), H = mergeHistory(R.history, od);
  // «Continua a guardare» anche da un altro dispositivo
  for (const id in H) { const x = H[id]; if (!od[id] && x.d && x.t > 30) od[id] = x; } // anche i già visti: etichetta «Visto» e «Visti di recente» uguali ovunque
  rawSet.call(localStorage, "jh_mylist", JSON.stringify(list));
  rawSet.call(localStorage, "jh_od", JSON.stringify(od));
  await fs.setDoc(ref, { mylist: list, history: H, updated: fs.serverTimestamp() });
  st.history = H; syncMsg = "Sincronizzato sui tuoi dispositivi";
  refreshSite();
}

function schedulePush() {
  clearTimeout(pushT);
  pushT = setTimeout(async () => {
    try {
      const { fs, db } = st.m, ref = fs.doc(db, "userdata", st.user.uid);
      const H = mergeHistory(st.history, readJ("jh_od", {}));
      st.history = H;
      await fs.setDoc(ref, { mylist: readJ("jh_mylist", []).slice(0, 60), history: H, updated: fs.serverTimestamp() });
    } catch (e) { console.warn("JH TV sync:", e.code || e.message); }
  }, 1500);
}

/* «Cancella tutto» in Profilo: toglie la cronologia anche dall'account, altrimenti tornerebbe al prossimo accesso */
window.jhHistClear = async () => { if (!st.user) return; clearTimeout(pushT); st.history = {}; try { const { fs, db } = st.m; await fs.setDoc(fs.doc(db, "userdata", st.user.uid), { mylist: readJ("jh_mylist", []).slice(0, 60), history: {}, updated: fs.serverTimestamp() }); } catch (e) { console.warn("JH TV sync:", e.code || e.message); } };

/* ---------- invito a iscriversi ---------- */
const MIO = () => { const L = readJ("jh_mylist", []), od = readJ("jh_od", {}), C = Object.entries(od).filter(([, x]) => x && x.d && x.t > 30 && x.t < x.d * .95).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)); return { lista: Array.isArray(L) ? L.length : 0, corso: C }; };
const mmss = (s) => { s = Math.floor(s); const o = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (o ? o + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0"); };
const quanti = ({ lista, corso }) => [lista && lista + (lista === 1 ? " titolo in lista" : " titoli in lista"), corso.length && corso.length + (corso.length === 1 ? " video da riprendere" : " video da riprendere")].filter(Boolean).join(" e ");
const ICO = { riprendi: "M12 5a7 7 0 1 1-6.700 5M5 4v6h6M12 9v4l2.500 1.500", social: "M4 5h16v11h-8l-4 4v-4H4zM8 9.500h8M8 12.500h5", temi: "M12 3l2.500 5.500 6 .7-4.400 4.100 1.200 5.900L12 16.200 6.700 19.200l1.200-5.900L3.500 9.200l6-.7z" };
const ico = (k) => { const s = h("span", { class: "ei", "aria-hidden": "true" }); s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg>`; return s; };
/* TV e telefono con lo stesso video allo stesso minuto: l'ultimo che hai lasciato a metà qui, altrimenti un nostro programma come esempio */
function schermi() {
  const [id, x] = MIO().corso[0] || [], it = id && (window.jhLib ? window.jhLib() : []).find((v) => v.vid === id);
  const t = it ? it.title : "JH Talk Show", s = it ? x.t : 760, d = it ? x.d : 2113, src = it ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : "./img/accesso-schermi.webp";
  const schermo = (c, ...k) => h("div", { class: c }, h("div", { class: "evid" }, h("img", { src, alt: "", loading: "lazy", decoding: "async" }), h("div", { class: "etx" }, ...k, h("i", {}, h("u", { style: "width:" + Math.round(s / d * 100) + "%" })))));
  return h("div", { class: "eschermi", "aria-hidden": "true" }, schermo("etv", h("b", { text: t }), h("small", { text: mmss(s) + " di " + mmss(d) })), schermo("etel", h("b", { text: t }), h("em", { text: "Riprendi da " + mmss(s) })));
}
const frase = () => { const q = quanti(MIO()); return wantCreator ? "Entra con Google: subito dopo compili qui la richiesta. La redazione valuta ogni richiesta." : q ? "Hai " + q + ", ma solo su questo dispositivo. Con l'account li ritrovi su telefono, computer e TV." : "Quello che guardi e quello che salvi ti seguono su telefono, computer e TV."; };
function aggiorna() { if (st.user || !box) return; const p = box.querySelector(".efr"), v = box.querySelector(".eschermi"); if (p) p.textContent = frase(); if (v) v.replaceWith(schermi()); }
function ingresso() {
  const app = inApp(), msg = h("p", { class: "msg", role: "status" }), tb = h("span", { text: "Continua con Google" }), g = h("span", { class: "gic", "aria-hidden": "true" }); g.innerHTML = G_ICON;
  const di = (t, err) => { msg.textContent = t; msg.className = err ? "msg err" : "msg"; };
  const b = h("button", { class: "bt g", type: "button", onclick: async () => {
    b.disabled = true; b.classList.add("attesa"); tb.textContent = "Apro Google…"; di(""); nuovo = true;
    try { await signIn(); const m = await fb(); if (m && !m.auth.currentUser) { nuovo = false; di("Non sei entrato: la finestra di Google si è chiusa. Riprova quando vuoi."); } }
    catch (e) { nuovo = false; di(loginErr(e), true); }
    b.disabled = false; b.classList.remove("attesa"); tb.textContent = "Continua con Google";
  } }, g, tb);
  const copia = app === APP ? h("a", { class: "bt g", href: "./?apri=browser", text: "Apri nel browser" }) : app && h("button", { class: "bt g", type: "button", text: "Copia il link di JH TV", onclick: async () => { try { await navigator.clipboard.writeText("https://jhtv.eu/#profilo"); di("Link copiato: incollalo in Safari o Chrome."); } catch (e) { di("Scrivi jhtv.eu in Safari o Chrome."); } } });
  const privacy = h("details", { class: "accd" }, h("summary", { text: "Quali dati salviamo" }), h("p", {}, "Nome, email e foto del profilo Google, la tua lista, la cronologia di visione e quello che pubblichi. Non riceviamo la tua password. ", h("a", { href: "./privacy.html", text: "Informativa privacy" })));
  const chiuso = !wantCreator && readJ("jh_noacc", 0);
  box.className = "acc " + (chiuso ? "ebreve" : "eing");
  if (chiuso) return [h("div", { class: "acch" }, h("div", { class: "accn" }, h("b", { text: "Entra nel tuo account" }), h("p", { class: "efr", text: frase() })), copia || b), msg];
  const no = !wantCreator && h("button", { class: "eno", type: "button", text: "Non ora", onclick: () => { try { rawSet.call(localStorage, "jh_noacc", "1"); } catch (e) {} render(); box.querySelector("button").focus({ preventScroll: true }); } });
  return [h("div", { class: "etesto" },
    h("h3", { text: wantCreator ? "Diventa Creator di JH TV" : "Inizi sul telefono, finisci in TV" }), h("p", { class: "efr", text: frase() }),
    app ? null : h("ul", {}, ...(wantCreator ? [["riprendi", "Pubblichi incollando il link YouTube"], ["social", "Hai la tua pagina canale su JH TV"], ["temi", "Le visualizzazioni restano tue"]] : [["riprendi", "Riprendi ogni film dal minuto esatto"], ["social", "Commenta ed entra in JH Social"], ["temi", "Scegli i temi speciali riservati agli iscritti"]]).map(([k, t]) => h("li", {}, ico(k), t))),
    app ? h("p", { class: "eapp", text: app === APP ? "Con Google si entra dal browser. L'account funziona su jhtv.eu; nell'app resti ospite e la tua lista è salvata sul telefono." : "Sei dentro " + app + ", dove Google non fa entrare. Apri JH TV nel browser: copia il link e incollalo in Safari o Chrome." }) : null,
    h("div", { class: "eaz" }, copia || b, no || null), msg,
    h("p", { class: "epat", text: "Gratis. Iscrizione e accesso con lo stesso pulsante, senza una nuova password. Puoi cancellare l'account da solo, quando vuoi." }), privacy), schermi()];
}

async function render() {
  if (!box) return;
  const s = st;
  if (!s.user && deleted) { box.replaceChildren(h("h3", { text: "Account eliminato" }), h("p", { text: "Tutti i tuoi dati sono stati cancellati da JH TV. Puoi sempre creare un nuovo account accedendo di nuovo con Google." })); deleted = false; return; }
  if (!s.user) {
    box.replaceChildren(...ingresso());
    if (wantCreator) { box.classList.add("acchl"); box.scrollIntoView({ block: "start" }); }
    return;
  }
  box.className = "acc";
  const role = s.role, badge = role === "admin" ? h("span", { class: "badge ad", text: "Admin" }) : role === "creator" ? h("span", { class: "badge cr", text: "Creator" }) : h("span", { class: "badge", text: "Account personale" });
  const head = h("div", { class: "acch" },
    h("img", { class: "accav", src: s.user.photoURL || "", alt: "" }),
    h("div", { class: "accn" }, h("b", { text: s.user.displayName || "Utente" }), h("small", { text: s.suspended ? s.user.email || "" : syncMsg })), badge);
  const btns = h("div", { class: "btns" });
  if (!s.suspended && (role === "creator" || role === "admin")) btns.append(h("a", { class: "bt main", href: "./jhstudio.html", text: "Apri JH STUDIO" }));
  if (role === "admin") btns.append(h("a", { class: "bt", href: "./admin.html", text: "Pannello Admin" }));
  if (!s.suspended) btns.append(h("a", { class: "bt", href: "./social.html#u/" + s.user.uid, text: "JH Social" }));
  btns.append(h("button", { class: "bt", type: "button", text: "Esci", onclick: () => signOut() }));
  const parts = [head];
  if (s.suspended) parts.push(h("p", { class: "msg err", text: "Il tuo account è sospeso dall'amministrazione di JH TV: non puoi commentare né pubblicare. Per chiarimenti scrivi alla redazione." }));
  head.append(btns);
  const dets = h("div", { class: "accds" }); parts.push(dets);
  if (!s.suspended && role === "user") dets.append(await creatorBox());
  dets.append(privacyBox());
  if (nuovo && !s.suspended) { nuovo = false; const q = quanti(MIO()); parts.unshift(h("p", { class: "eok", role: "status", text: "Sei dentro, " + (s.user.displayName || "ciao").split(" ")[0] + ". " + (q ? "Nel tuo account ci sono " + q + "." : "Da ora quello che guardi e salvi ti segue ovunque.") })); }
  box.replaceChildren(...parts);
  box.classList.remove("acchl");
  if (wantCreator) { wantCreator = false; const f = box.querySelector("form input"); box.scrollIntoView({ block: "start" }); if (f) f.focus({ preventScroll: true }); }
}

function privacyBox() {
  const msg = h("p", { class: "msg", role: "status" });
  const btn = h("button", { class: "bt sm danger", type: "button", text: "Elimina il mio account" });
  btn.addEventListener("click", async () => {
    const creator = st.role === "creator" || st.role === "admin";
    if (!confirm("Eliminare definitivamente il tuo account JH TV?\n\nVerranno cancellati: profilo, email, lista e cronologia sincronizzate, commenti, «mi piace» e richieste Creator" + (creator ? ", e anche il tuo canale e tutti i tuoi video su JH TV (su YouTube restano)" : "") + ".\nL'operazione non si può annullare.")) return;
    const local = confirm("Vuoi cancellare anche la lista e i progressi salvati su questo dispositivo?\n\nOK = cancella anche qui · Annulla = tienili su questo dispositivo");
    btn.disabled = true;
    try {
      await deleteAccount(st.m, st.user, (t) => { msg.textContent = "Eliminazione in corso: " + t; msg.className = "msg"; });
      if (local) for (const k of KEYS) localStorage.removeItem(k);
      deleted = true; st = { user: null, m: st.m }; render(); deleted = true; // resta visibile anche quando Google conferma l'uscita
      refreshSite();
    } catch (e) {
      msg.textContent = "Eliminazione non completata (" + (e.code || e.message) + "). Riprova: i dati già cancellati non tornano."; msg.className = "msg err"; btn.disabled = false;
    }
  });
  return h("details", { class: "accd" }, h("summary", { text: "Privacy e dati" }),
    h("div", { style: "margin-top:10px" },
      h("p", { text: "Accesso con " + (st.user.email || "Google") + "." }), h("p", {}, "Cosa salviamo, perché e per quanto: ", h("a", { href: "./privacy.html", text: "Informativa privacy" }), "."),
      btn, msg));
}

async function creatorBox() {
  const { fs, db } = st.m, uid = st.user.uid, ref = fs.doc(db, "creatorRequests", uid);
  let r = null; try { const s = await fs.getDoc(ref); r = s.exists() ? s.data() : null; } catch (e) {}
  const sec = h("details", { class: "accd", open: !!(wantCreator || r) }, h("summary", { text: "Diventa Creator di JH TV" })); // chiuso finché non serve: la lista viene prima
  if (r && r.status === "pending") { sec.append(h("p", {}, h("span", { class: "badge warn", text: "In revisione" }), " La tua richiesta per «" + r.channelName + "» è in revisione dall'amministrazione.")); return sec; }
  if (r && r.status === "approved") { sec.append(h("p", { text: "Richiesta approvata: ricarica la pagina per aprire JH STUDIO." })); return sec; }
  if (r && r.status === "rejected") sec.append(h("p", {}, h("span", { class: "badge bad", text: "Non approvata" }), " " + (r.note ? "Motivo: " + r.note : "Puoi correggere e ripresentare la richiesta.")));
  else sec.append(h("p", { text: "Pubblichi i tuoi video YouTube su JH TV e hai la tua pagina, con JH STUDIO. La redazione valuta ogni richiesta." }));
  const f = h("form", { novalidate: true });
  const chn = h("input", { name: "ch", maxlength: "60", required: true, value: r?.channelName || "" });
  const desc = h("textarea", { name: "desc", maxlength: "1500", required: true }); desc.value = r?.description || "";
  const links = h("input", { name: "links", maxlength: "600", placeholder: "https://youtube.com/@…", value: r?.links || "" });
  const msg = h("p", { class: "msg", role: "status" });
  f.append(
    h("label", { class: "fld" }, "Nome del canale", chn),
    h("label", { class: "fld" }, "Di cosa parlano i tuoi video", h("small", { text: "Almeno 10 caratteri: genere, pubblico, chi li produce." }), desc),
    h("label", { class: "fld" }, "Link ai tuoi lavori (facoltativo)", links),
    h("button", { class: "bt main", type: "submit", text: r ? "Ripresenta la richiesta" : "Invia la richiesta" }), msg);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = chn.value.trim(), d = desc.value.trim(), l = links.value.trim();
    if (!c) { msg.textContent = "Scrivi il nome del canale."; msg.className = "msg err"; chn.focus(); return; }
    if (d.length < 10) { msg.textContent = "Descrivi i tuoi video in almeno 10 caratteri."; msg.className = "msg err"; desc.focus(); return; }
    f.querySelector("button").disabled = true;
    try {
      if (r) await fs.updateDoc(ref, { channelName: c, description: d, links: l, status: "pending", note: fs.deleteField(), updated: fs.serverTimestamp() });
      else await fs.setDoc(ref, { name: (st.user.displayName || "Utente").slice(0, 60), email: st.user.email, channelName: c, description: d, links: l, status: "pending", created: fs.serverTimestamp(), updated: fs.serverTimestamp() });
      notifyCreator(!!r);
      render();
    } catch (x) { msg.textContent = "Invio non riuscito (" + (x.code || x.message) + ")."; msg.className = "msg err"; f.querySelector("button").disabled = false; }
  });
  sec.append(f);
  return sec;
}

/* Video dei creator: nel catalogo On Demand (categorie, ricerca, suggerimenti), fila dedicata e visualizzazioni */
const CREATOR = new Map(); // ID YouTube → { id documento, owner }
async function creatorRail() {
  try {
    const m = await fb(); const { fs, db } = m;
    const q = fs.query(fs.collection(db, "videos"), fs.where("status", "==", "approved"), fs.where("publishAt", "<=", fs.Timestamp.fromMillis(Date.now() - 120000)), fs.orderBy("publishAt", "desc"), fs.limit(200));
    const snap = await fs.getDocs(q);
    if (snap.empty) return;
    const names = {};
    await Promise.all([...new Set(snap.docs.map(d => d.data().owner))].map(async o => { try { const c = await fs.getDoc(fs.doc(db, "channels", o)); if (c.exists() && !c.data().hidden) names[o] = c.data().name; } catch (e) {} }));
    const docs = snap.docs.filter(d => names[d.data().owner]); // canali nascosti dall'amministrazione: fuori anche i video
    docs.forEach(d => CREATOR.set(d.data().yt, { id: d.id, owner: d.data().owner }));
    if (typeof window.setCreatorVideos === "function") window.setCreatorVideos(docs.map(d => { const v = d.data(), t = v.publishAt.toDate();
      return { yt: v.yt, title: v.title, channel: names[v.owner], dur: v.duration || 0, cats: v.categories || [], pub: t.getDate() + "/" + (t.getMonth() + 1) + "/" + t.getFullYear(), desc: v.description || "", yr: String(t.getFullYear()), owner: v.owner }; }));
    countView();
    const anchor = document.querySelector("#ondemand .odseg") || document.getElementById("odlist"); // sopra Esplora/Catalogo, sempre visibile
    if (!anchor || !docs.length) return;
    const grid = h("div", { class: "crgrid" });
    for (const d of docs.slice(0, 24)) {
      const v = d.data();
      grid.append(h("a", { class: "crc", href: "#guarda/" + encodeURIComponent(v.yt) },
        h("img", { src: ytThumb(v.yt), alt: "", loading: "lazy" }),
        h("div", {}, h("b", { text: v.title }), h("small", { text: names[v.owner] }))));
    }
    anchor.parentNode.insertBefore(h("section", { class: "crrail", "aria-labelledby": "crrailh" }, h("div", { class: "crrh" }, h("h3", { id: "crrailh", text: "Dai creator di JH TV" }), h("a", { href: "./?creator=1#profilo", text: "Sei un creator? Pubblica qui →" })), grid), anchor);
  } catch (e) { console.warn("JH TV creator:", e.code || e.message); }
}

/* Pagina video del sito: visualizzazione (una per sessione) e collegamento al canale del creator */
async function countView() {
  const mm = (location.hash || "").match(/^#guarda\/([\w-]{11})/), c = mm && CREATOR.get(mm[1]);
  const old = document.getElementById("wcrlink"); if (old) old.remove();
  if (!c) return;
  const at = document.getElementById("wcrs");
  if (at) at.after(h("a", { id: "wcrlink", class: "bt sm", style: "margin-top:6px", href: "./canale.html?c=" + encodeURIComponent(c.owner), text: "Pagina del canale ↗" }));
  try { const k = "jh_view_" + c.id; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1");
    const { fs, db } = await fb(); await fs.updateDoc(fs.doc(db, "videos", c.id), { views: fs.increment(1) }); } catch (e) {}
}
window.addEventListener("hashchange", () => setTimeout(countView, 300));

if (enabled) init(); // in fondo: usa le costanti definite sopra
