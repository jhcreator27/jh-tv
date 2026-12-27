/* JH TV · pagina pubblica di un canale creator (?c=uid) e di un video (?v=id): player, mi piace, commenti. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { enabled, fb, onAccount, h, fmtDate, whoBar, gate, signInButton, say, fill, plur, shareLink, linkify, follows, followToggle, ytThumb, ytEmbed } = F;
const L = await import("./jhtv-livechat.js" + new URL(import.meta.url).search);
const main = document.getElementById("main");
const P = new URLSearchParams(location.search), C = P.get("c") || "", V = P.get("v") || "", HN = (P.get("h") || "").toLowerCase();
const okHandle = (x) => /^[a-z0-9][a-z0-9._-]{2,29}$/.test(x);
const okId = (x) => /^[A-Za-z0-9_-]{1,128}$/.test(x);
let S = { user: null }, fs, db;

if (!enabled) gate(main, "Pagina non disponibile", "I canali dei creator di JH TV non sono ancora attivi.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
else if (!(okId(C) || okId(V) || okHandle(HN))) gate(main, "Pagina non trovata", "Il collegamento non è valido.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
else {
  ({ fs, db } = await fb());
  let first = true;
  onAccount((s) => { S = s; whoBar(document.getElementById("who"), s); if (!s.user) document.getElementById("who").replaceChildren(signInButton("Accedi")); if (first) { first = false; V ? showVideo() : HN && !C ? showHandle(HN) : showChannel(C); } else if (V) refreshVideoActions(); });
}

const pubQuery = (owner) => fs.query(fs.collection(db, "videos"), fs.where("owner", "==", owner), fs.where("status", "==", "approved"), fs.where("publishAt", "<=", fs.Timestamp.fromMillis(Date.now() - 120000)), fs.orderBy("publishAt", "desc"), fs.limit(60));
const mmss = (s) => (s >= 3600 ? Math.floor(s / 3600) + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0") : Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0");
const ago = (ts) => { const n = Math.floor((Date.now() - (ts?.toMillis?.() || Date.now())) / 864e5); return n < 1 ? "oggi" : n === 1 ? "ieri" : n < 30 ? n + " giorni fa" : ts.toDate().toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" }); };
const card = (id, v, big) => h("a", { class: "crc" + (big ? " feat" : ""), href: "./canale.html?v=" + encodeURIComponent(id) }, h("span", { class: "crt" }, h("img", { src: ytThumb(v.yt), alt: "", loading: "lazy" }), v.duration ? h("em", { text: mmss(v.duration) }) : null), h("div", {}, big ? h("span", { class: "crk", text: "Ultimo video" }) : null, h("b", { text: v.title }), h("small", { text: ago(v.publishAt) + " · " + plur(v.views || 0, "visualizzazione", "visualizzazioni") }), big && v.description ? h("p", { text: v.description.slice(0, 220) }) : null, big ? h("span", { class: "bt main", text: "Guarda ora" }) : null));
const followBtn = (u, name) => { const b = h("button", { class: "bt", type: "button" }); const p = (on) => { b.textContent = on ? "✓ Segui già" : "Segui"; b.setAttribute("aria-pressed", String(on)); b.classList.toggle("main", !on); }; p(!!follows()[u]);
  b.addEventListener("click", () => { const on = followToggle(u, name); p(on); toast(on ? "Trovi i nuovi video di " + name + " nella Home di JH TV." : "Non segui più " + name + "."); }); return b; };
let toastT = 0; function toast(t) { let e = document.getElementById("crtoast"); if (!e) document.body.append(e = h("p", { id: "crtoast", role: "status" })); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 4000); }

async function getChannel(u) { try { const c = await fs.getDoc(fs.doc(db, "channels", u)); return c.exists() ? c.data() : null; } catch (e) { return null; } }

// jhtv.eu/@nome (404.html la porta qui come ?h=nome)
async function showHandle(n) {
  let o = ""; try { const s = await fs.getDoc(fs.doc(db, "handles", n)); o = s.exists() ? s.data().owner : ""; } catch (e) {}
  if (!okId(o)) return gate(main, "Canale non trovato", "Nessun creator usa il link jhtv.eu/@" + n + ".", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  if (!await getChannel(o)) return location.replace("/social.html#u/" + encodeURIComponent(o)); // nome di chi usa solo JH Social
  try { history.replaceState(null, "", "/@" + n); } catch (e) {}
  showChannel(o);
}
const chLink = (u, c) => c.handle ? "https://jhtv.eu/@" + c.handle : location.origin + "/canale.html?c=" + encodeURIComponent(u);
const shareMsg = () => ({ set textContent(t) { toast(t); }, className: "" }); // l'esito della condivisione compare nell'avviso in basso

async function showChannel(u) {
  const c = await getChannel(u);
  if (!c) return gate(main, "Canale non disponibile", "Questo canale non esiste o non è visibile.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  document.title = c.name + " · JH TV";
  const grid = h("div", { class: "crgrid" }, h("p", { class: "msg", text: "Caricamento dei video…" })), top = h("div"), tools = h("div", { class: "stchips", role: "group", "aria-label": "Ordina i video" }), live = h("div"), num = h("small");
  document.body.classList.add("crpage");
  fs.getDoc(fs.doc(db, "profili", u)).then((x) => { if (x.exists()) main.querySelector(".chhead .btns")?.append(h("a", { class: "bt", href: "/social.html#u/" + encodeURIComponent(u), text: "JH Social" })); }).catch(() => {});
  fill(main,
    h("div", { class: "cover" + (c.coverUrl ? "" : " none") }, c.coverUrl ? h("img", { src: c.coverUrl, alt: "" }) : null),
    h("div", { class: "chhead" }, h("img", { class: "logo", src: c.logoUrl || "logo-bug.png", alt: "" }), h("div", { class: "chn" }, h("h1", { text: c.name }), h("p", {}, c.handle ? h("span", { text: "@" + c.handle }) : null, num)),
      h("div", { class: "btns" }, followBtn(u, c.name), h("button", { class: "bt", type: "button", text: "Condividi", "aria-label": "Condividi il canale", onclick: () => shareLink(c.name + " su JH TV", chLink(u, c), shareMsg()) }))),
    live,
    c.description ? h("p", { class: "crdesc" }, ...linkify(c.description)) : null,
    c.info ? h("p", { class: "crdesc info" }, ...linkify(c.info)) : null,
    top, h("div", { class: "sthd" }, h("h2", { text: "Video" }), tools), grid);
  fs.onSnapshot(fs.doc(db, "lives", u), (x) => { const d = x.exists() ? x.data() : null; live.replaceChildren(...(L.liveOn(d) ? [h("a", { class: "crlive", href: L.liveHref(u) }, h("span", { class: "lvbadge", text: "IN DIRETTA" }), h("b", { text: d.title }), h("span", { class: "bt main", text: "Guarda la diretta" }))] : [])); }, () => {});
  const prox = h("div"); live.after(prox);
  fs.onSnapshot(fs.doc(db, "programmate", u), (x) => { const p = x.exists() ? x.data() : null; prox.replaceChildren(...(L.progOn(p) ? [h("a", { class: "crlive crprox", href: L.liveHref(u) }, h("span", { text: L.progWhen(p) }), h("b", { text: p.title }), h("span", { class: "bt", text: "Dettagli" }))] : [])); }, () => {});
  try {
    const snap = await fs.getDocs(pubQuery(u)), V = snap.docs.map(d => ({ id: d.id, v: d.data() }));
    if (!V.length) return grid.replaceChildren(h("p", { class: "empty", text: "Questo canale non ha ancora pubblicato video." }));
    num.textContent = V.length + " video · " + plur(V.reduce((a, x) => a + (x.v.views || 0), 0), "visualizzazione", "visualizzazioni");
    top.replaceChildren(card(V[0].id, V[0].v, true)); const rest = V.slice(1);
    if (!rest.length) return main.querySelector(".sthd").remove(), grid.remove();
    const cats = [...new Set(rest.flatMap(x => x.v.categories || []))]; let sort = "new", cat = "";
    const paint = () => { const O = rest.filter(x => !cat || (x.v.categories || []).includes(cat)); if (sort === "top") O.sort((a, b) => (b.v.views || 0) - (a.v.views || 0)); grid.replaceChildren(...O.map(x => card(x.id, x.v)));
      const b = (t, on, f) => h("button", { type: "button", "aria-pressed": String(on), text: t, onclick: () => { f(); paint(); } });
      tools.replaceChildren(...(rest.length > 2 ? [b("Più recenti", sort === "new", () => { sort = "new"; }), b("Più visti", sort === "top", () => { sort = "top"; })] : []), ...(rest.length > 5 && cats.length > 1 ? cats.slice(0, 6).map(k => b(k, cat === k, () => { cat = cat === k ? "" : k; })) : [])); };
    paint();
  } catch (e) { grid.replaceChildren(h("p", { class: "msg err", text: "Non riesco a caricare i video. Ricarica la pagina tra poco." })); }
}

let VID = null, likeBtn, likeN, cList, cForm, cFormFor = null;
async function showVideo() {
  let snap;
  try { snap = await fs.getDoc(fs.doc(db, "videos", V)); } catch (e) { snap = null; }
  if (!snap || !snap.exists()) return gate(main, "Video non disponibile", "Questo video non esiste, non è ancora uscito o è stato rimosso.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  VID = { id: snap.id, ...snap.data() };
  const v = VID, c = await getChannel(v.owner);
  document.title = v.title + " · JH TV";
  // una visualizzazione per sessione
  const k = "jh_view_" + v.id;
  try { if (!sessionStorage.getItem(k) && v.status === "approved") { sessionStorage.setItem(k, "1"); fs.updateDoc(snap.ref, { views: fs.increment(1) }).catch(() => {}); } } catch (e) {}
  likeN = h("span", { text: "0" });
  likeBtn = h("button", { class: "bt", type: "button", "aria-pressed": "false" }, "♥ Mi piace · ", likeN);
  cList = h("ul", { class: "cmts" }); cForm = h("div");
  const nm = c?.name || "Creator JH TV", more = h("aside", { class: "crmore" }), desc = v.description ? h("div", { class: "crtext" }, h("p", { class: "crdesc" }, ...linkify(v.description))) : null;
  if (desc && (v.description.length > 260 || v.description.split("\n").length > 4)) { desc.classList.add("cut"); desc.append(h("button", { type: "button", "aria-expanded": "false", text: "Leggi tutto", onclick: (e) => { const on = desc.classList.toggle("cut"); e.target.textContent = on ? "Leggi tutto" : "Mostra meno"; e.target.setAttribute("aria-expanded", String(!on)); } })); }
  const inList = () => { try { return JSON.parse(localStorage.getItem("jh_mylist") || "[]"); } catch (e) { return []; } };
  const listBtn = h("button", { class: "bt", type: "button" }), lp = () => { const on = inList().includes(v.yt); listBtn.textContent = on ? "✓ Nella tua lista" : "＋ La mia lista"; listBtn.setAttribute("aria-pressed", String(on)); }; lp();
  listBtn.addEventListener("click", () => { const l = inList(), i = l.indexOf(v.yt); if (i >= 0) l.splice(i, 1); else l.unshift(v.yt); try { localStorage.setItem("jh_mylist", JSON.stringify(l.slice(0, 60))); } catch (e) {} lp(); toast(i >= 0 ? "Tolto dalla tua lista." : "Lo ritrovi nella tua lista su JH TV."); });
  document.body.classList.add("crpage");
  fill(main, h("div", { class: "crwatch" }, h("div", {},
    h("iframe", { class: "player", src: ytEmbed(v.yt), title: v.title, allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin", loading: "lazy" }),
    h("h1", { text: v.title }),
    h("p", { class: "crmeta", text: [plur((v.views || 0) + 1, "visualizzazione", "visualizzazioni"), ago(v.publishAt), ...(v.categories || [])].join(" · ") }),
    h("div", { class: "btns cract" }, likeBtn, listBtn, h("button", { class: "bt", type: "button", text: "Condividi", onclick: () => shareLink(v.title, "https://jhtv.eu/canale.html?v=" + encodeURIComponent(v.id), shareMsg()) })),
    h("div", { class: "crby" }, h("a", { href: "./canale.html?c=" + encodeURIComponent(v.owner) }, h("img", { src: c?.logoUrl || "logo-bug.png", alt: "" }), h("b", { text: nm })), followBtn(v.owner, nm)),
    desc,
    h("section", { class: "crcom" }, h("h2", { text: "Commenti" }), cForm, cList)), more));
  fs.getDocs(pubQuery(v.owner)).then((sn) => { const o = sn.docs.filter(d => d.id !== v.id).slice(0, 8);
    fill(more, h("h2", { text: o.length ? "Altri video di " + nm : "Continua su JH TV" }), ...o.map(d => card(d.id, d.data())), h("a", { class: "bt", href: "./#ondemand", text: "Esplora l'On Demand" })); }).catch(() => {});
  likeBtn.addEventListener("click", toggleLike);
  refreshVideoActions();
  loadComments();
}
async function refreshVideoActions() {
  if (!VID) return;
  try { likeN.textContent = String((await fs.getCountFromServer(fs.collection(db, "videos", VID.id, "likes"))).data().count); } catch (e) {}
  let liked = false;
  if (S.user) { try { liked = (await fs.getDoc(fs.doc(db, "videos", VID.id, "likes", S.user.uid))).exists(); } catch (e) {} }
  likeBtn.setAttribute("aria-pressed", String(liked)); likeBtn.classList.toggle("main", liked);
  // il riquadro del commento si ricostruisce solo se cambia l'utente: non cancella un testo già scritto
  const who = S.user ? S.user.uid + (S.suspended ? ":s" : "") : "-";
  if (who === cFormFor) return;
  cFormFor = who;
  const msg = h("p", { class: "msg", role: "status" });
  if (!S.user) cForm.replaceChildren(h("p", { class: "msg", text: "Accedi con Google per commentare." }), signInButton());
  else if (S.suspended) cForm.replaceChildren(h("p", { class: "msg err", text: "Il tuo account è sospeso: non puoi commentare." }));
  else {
    const ta = h("textarea", { maxlength: "1000", placeholder: "Scrivi un commento rispettoso…", "aria-label": "Il tuo commento" });
    const send = h("button", { class: "bt main", type: "button", text: "Pubblica commento" });
    send.addEventListener("click", async () => {
      const t = ta.value.trim(); if (!t) { ta.focus(); return say(msg, "Scrivi il commento.", "err"); }
      send.disabled = true;
      try {
        await fs.addDoc(fs.collection(db, "videos", VID.id, "comments"), { uid: S.user.uid, name: (S.user.displayName || "Utente").slice(0, 60), photo: /^https:\/\//.test(S.user.photoURL || "") ? S.user.photoURL : "", text: t, hidden: false, created: fs.serverTimestamp() });
        ta.value = ""; say(msg, "Commento pubblicato.", "ok"); loadComments();
      } catch (e) { say(msg, "Commento non pubblicato (" + (e.code || e.message) + ").", "err"); }
      send.disabled = false;
    });
    cForm.replaceChildren(h("label", { class: "fld" }, ta), send, msg);
  }
}
async function toggleLike() {
  if (!S.user) return toast("Accedi con Google, in alto a destra, per mettere «Mi piace».");
  if (S.suspended) return;
  const ref = fs.doc(db, "videos", VID.id, "likes", S.user.uid);
  likeBtn.disabled = true;
  try { if (likeBtn.getAttribute("aria-pressed") === "true") await fs.deleteDoc(ref); else await fs.setDoc(ref, { at: fs.serverTimestamp(), uid: S.user.uid }); } catch (e) {}
  likeBtn.disabled = false; refreshVideoActions();
}
async function loadComments() {
  try {
    const snap = await fs.getDocs(fs.query(fs.collection(db, "videos", VID.id, "comments"), fs.where("hidden", "==", false), fs.orderBy("created", "desc"), fs.limit(100)));
    if (snap.empty) return cList.replaceChildren(h("li", { class: "empty", text: "Ancora nessun commento: scrivi il primo!" }));
    const mod = S.user && (S.user.uid === VID.owner || S.role === "admin");
    cList.replaceChildren(...snap.docs.map(d => { const c = d.data(), mine = S.user && c.uid === S.user.uid;
      return h("li", { class: "cmt" }, h("img", { src: c.photo || "", alt: "" }),
        h("div", { style: "flex:1;min-width:0" }, h("b", { text: c.name }), c.uid === VID.owner ? h("em", { text: "Creator" }) : null, " ", h("small", { class: "msg", text: fmtDate(c.created) }), h("p", { text: c.text }),
          mine || mod ? h("div", { class: "btns", style: "margin-top:4px" },
            mod && !mine ? h("button", { class: "bt sm", type: "button", text: "Nascondi", onclick: async () => { await fs.updateDoc(d.ref, { hidden: true }).catch(() => {}); loadComments(); } }) : null,
            h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: async () => { if (confirm("Eliminare il commento?")) { await fs.deleteDoc(d.ref).catch(() => {}); loadComments(); } } })) : null)); }));
  } catch (e) { cList.replaceChildren(h("li", { class: "msg err", text: "Non riesco a caricare i commenti." })); }
}
