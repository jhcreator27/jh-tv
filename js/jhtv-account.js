/* JH TV · account sul sito: accesso Google, profilo, sincronizzazione di lista e cronologia, richiesta Creator,
   fila «Dai creator di JH TV» nell'On Demand. Spento se js/jhtv-firebase-config.js non è compilato. */
const { enabled, onAccount, signIn, signOut, h, fb, ytThumb, deleteAccount, notifyAdmin } = await import("./jhtv-fb.js" + new URL(import.meta.url).search);

const G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const KEYS = ["jh_mylist", "jh_od"];
const notifyCreator = (resubmit) => notifyAdmin("JH TV - Richiesta Creator", resubmit ? "Una richiesta Creator è stata ripresentata: aprila nel pannello Admin." : "È arrivata una nuova richiesta per diventare Creator: aprila nel pannello Admin.", "richieste");
const rawSet = Storage.prototype.setItem;
const readJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
let box, st = { user: null }, pushT = 0, syncMsg = "", deleted = false;
// Arrivo da «Diventa Creator» (./?creator=1#profilo): porta dritto alla richiesta, anche dopo l'accesso con Google
let wantCreator = new URLSearchParams(location.search).has("creator");

if (enabled) init();

function init() {
  const prof = document.getElementById("profilo");
  const wrap = prof && prof.querySelector(".wrap");
  if (!wrap) return;
  box = h("div", { class: "acc", id: "accBox", "aria-live": "polite" }, h("p", { text: "Caricamento account…" }));
  wrap.insertBefore(box, document.getElementById("profBody"));
  const lead = prof.querySelector(".profhd .lead");
  if (lead) lead.textContent = "Accedi con Google per ritrovare lista e cronologia su tutti i tuoi dispositivi e partecipare alla community. Senza accesso, tutto resta su questo dispositivo.";
  // Ogni modifica locale a lista o progressi viene inviata all'account (se connesso).
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === localStorage && KEYS.includes(k) && st.user && !st.suspended) schedulePush(); };
  onAccount(async (s) => { st = s; if (s.user && !s.suspended) { try { await pull(); } catch (e) { syncMsg = "Sincronizzazione non riuscita: riprova più tardi."; } } render(); })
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
  for (const id in H) { const x = H[id]; if (!od[id] && x.d && x.t / x.d < 0.95 && x.t > 30) od[id] = x; }
  rawSet.call(localStorage, "jh_mylist", JSON.stringify(list));
  rawSet.call(localStorage, "jh_od", JSON.stringify(od));
  await fs.setDoc(ref, { mylist: list, history: H, updated: fs.serverTimestamp() });
  st.history = H; syncMsg = "Lista e cronologia sincronizzate con il tuo account.";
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

function titleOf(vid) { try { const it = window.jhLib().find(x => x.vid === vid); return it ? it.title : ""; } catch (e) { return ""; } }

async function render() {
  if (!box) return;
  const s = st;
  if (!s.user && deleted) { box.replaceChildren(h("h3", { text: "Account eliminato" }), h("p", { text: "Tutti i tuoi dati sono stati cancellati da JH TV. Puoi sempre creare un nuovo account accedendo di nuovo con Google." })); deleted = false; return; }
  if (!s.user) {
    const b = h("button", { class: "bt g", type: "button", onclick: async () => { b.disabled = true; try { await signIn(); } catch (e) { msg.textContent = "Accesso non riuscito: " + (e.code || e.message); msg.className = "msg err"; } b.disabled = false; } });
    b.innerHTML = G_ICON; b.append(" Accedi con Google");
    const msg = h("p", { class: "msg", role: "status" });
    box.replaceChildren(h("h3", { text: wantCreator ? "Diventa Creator di JH TV" : "Il tuo account JH TV" }),
      h("p", { text: wantCreator ? "Accedi con Google: subito dopo compili qui la richiesta per pubblicare i tuoi video con JH STUDIO. È gratis." : "Un solo accesso con Google: lista, cronologia e community su tutti i tuoi dispositivi. I creator possono chiedere l'accesso a JH STUDIO." }), b,
      h("p", { class: "msg", style: "font-size:12px;font-weight:500" }, "Con l'accesso JH TV salva il tuo nome, email e foto del profilo Google, la tua lista, la cronologia di visione e i commenti che pubblichi. Non riceviamo la tua password. ", h("a", { href: "./privacy.html", text: "Informativa privacy" })), msg);
    if (wantCreator) { box.classList.add("acchl"); box.scrollIntoView({ block: "start" }); }
    return;
  }
  const role = s.role, badge = role === "admin" ? h("span", { class: "badge ad", text: "Admin" }) : role === "creator" ? h("span", { class: "badge cr", text: "Creator" }) : h("span", { class: "badge", text: "Account personale" });
  const head = h("div", { class: "acch" },
    h("img", { class: "accav", src: s.user.photoURL || "", alt: "" }),
    h("div", { class: "accn" }, h("b", { text: s.user.displayName || "Utente" }), h("small", { text: s.user.email || "" })), badge);
  const btns = h("div", { class: "btns" });
  if (!s.suspended && (role === "creator" || role === "admin")) btns.append(h("a", { class: "bt main", href: "./jhstudio.html", text: "Apri JH STUDIO" }));
  if (role === "admin") btns.append(h("a", { class: "bt", href: "./admin.html", text: "Pannello Admin" }));
  btns.append(h("button", { class: "bt", type: "button", text: "Esci", onclick: () => signOut() }));
  const parts = [head];
  if (s.suspended) parts.push(h("p", { class: "msg err", text: "Il tuo account è sospeso dall'amministrazione di JH TV: non puoi commentare né pubblicare. Per chiarimenti scrivi alla redazione." }));
  else parts.push(h("p", { class: "msg ok", text: syncMsg }));
  parts.push(btns);
  if (!s.suspended && role === "user") parts.push(await creatorBox());
  if (!s.suspended) parts.push(historyBox());
  parts.push(privacyBox());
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
  return h("details", { style: "margin-top:16px" }, h("summary", { class: "bt sm", text: "Privacy e dati" }),
    h("div", { style: "margin-top:10px" },
      h("p", { class: "msg" }, "Cosa salviamo, perché e per quanto: ", h("a", { href: "./privacy.html", text: "Informativa privacy" }), "."),
      btn, msg));
}

function historyBox() {
  const H = Object.entries(st.history || {}).slice(0, 12);
  const wrap = h("details", { style: "margin-top:16px" }, h("summary", { class: "bt sm", text: "Cronologia di visione (" + Object.keys(st.history || {}).length + ")" }));
  if (!H.length) { wrap.append(h("p", { class: "empty", style: "margin-top:10px", text: "Ancora nessun programma guardato con questo account." })); return wrap; }
  const ul = h("ul", { class: "list", style: "margin-top:10px" });
  for (const [vid, x] of H) {
    const pct = x.d ? Math.min(100, Math.round(x.t / x.d * 100)) : 0;
    ul.append(h("li", { class: "row" },
      h("img", { class: "th", src: "https://i.ytimg.com/vi/" + encodeURIComponent(vid) + "/mqdefault.jpg", alt: "", loading: "lazy" }),
      h("div", { class: "tx" }, h("b", { text: titleOf(vid) || "Video " + vid }), h("small", { text: (pct ? pct + "% visto · " : "") + (x.at ? new Date(x.at).toLocaleDateString("it-IT") : "") })),
      h("div", { class: "ac" }, h("a", { class: "bt sm", href: "#guarda/" + encodeURIComponent(vid), text: pct && pct < 95 ? "Riprendi" : "Guarda" }))));
  }
  wrap.append(ul);
  return wrap;
}

async function creatorBox() {
  const { fs, db } = st.m, uid = st.user.uid, ref = fs.doc(db, "creatorRequests", uid);
  let r = null; try { const s = await fs.getDoc(ref); r = s.exists() ? s.data() : null; } catch (e) {}
  const sec = h("div", { style: "margin-top:18px;padding-top:16px;border-top:1px solid var(--line)" }, h("h3", { text: "Diventa Creator di JH TV" }));
  if (r && r.status === "pending") { sec.append(h("p", {}, h("span", { class: "badge warn", text: "In revisione" }), " La tua richiesta per «" + r.channelName + "» è in revisione dall'amministrazione.")); return sec; }
  if (r && r.status === "approved") { sec.append(h("p", { text: "Richiesta approvata: ricarica la pagina per aprire JH STUDIO." })); return sec; }
  if (r && r.status === "rejected") sec.append(h("p", {}, h("span", { class: "badge bad", text: "Non approvata" }), " " + (r.note ? "Motivo: " + r.note : "Puoi correggere e ripresentare la richiesta.")));
  else sec.append(h("p", { text: "Con un account Creator gestisci il tuo canale su JH TV con JH STUDIO: carica video, programma le uscite, segui statistiche e commenti. Ogni richiesta viene valutata dall'amministrazione." }));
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
