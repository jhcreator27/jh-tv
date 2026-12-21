/* JH TV · pagina pubblica di un canale creator (?c=uid) e di un video (?v=id): player, mi piace, commenti. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { enabled, fb, onAccount, h, fmtDate, whoBar, gate, signInButton, say, fill, ytThumb, ytEmbed } = F;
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
const card = (id, v) => h("a", { class: "crc", href: "./canale.html?v=" + encodeURIComponent(id) }, h("img", { src: ytThumb(v.yt), alt: "", loading: "lazy" }), h("div", {}, h("b", { text: v.title }), h("small", { text: fmtDate(v.publishAt) + " · " + (v.views || 0) + " visualizzazioni" })));

async function getChannel(u) { try { const c = await fs.getDoc(fs.doc(db, "channels", u)); return c.exists() ? c.data() : null; } catch (e) { return null; } }

// jhtv.eu/@nome (404.html la porta qui come ?h=nome)
async function showHandle(n) {
  let o = ""; try { const s = await fs.getDoc(fs.doc(db, "handles", n)); o = s.exists() ? s.data().owner : ""; } catch (e) {}
  if (!okId(o)) return gate(main, "Canale non trovato", "Nessun creator usa il link jhtv.eu/@" + n + ".", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  try { history.replaceState(null, "", "/@" + n); } catch (e) {}
  showChannel(o);
}
const chLink = (u, c) => c.handle ? "https://jhtv.eu/@" + c.handle : location.origin + "/canale.html?c=" + encodeURIComponent(u);
async function shareChannel(u, c) {
  const url = chLink(u, c);
  try { if (navigator.share) await navigator.share({ title: c.name + " su JH TV", url }); else { await navigator.clipboard.writeText(url); alert("Link copiato: " + url); } } catch (e) {}
}

async function showChannel(u) {
  const c = await getChannel(u);
  if (!c) return gate(main, "Canale non disponibile", "Questo canale non esiste o non è visibile.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  document.title = c.name + " · JH TV";
  const grid = h("div", { class: "crgrid" }, h("p", { class: "msg", text: "Caricamento dei video…" }));
  fill(main, 
    h("div", { class: "cover" }, c.coverUrl ? h("img", { src: c.coverUrl, alt: "" }) : null),
    h("div", { class: "chhead" }, h("img", { class: "logo", src: c.logoUrl || "logo-bug.png", alt: "" }), h("div", {}, h("h1", { text: c.name }), h("span", { class: "badge cr", text: "Creator JH TV" }), c.handle ? h("span", { class: "badge mut", style: "margin-left:6px", text: "@" + c.handle }) : null),
      h("button", { class: "bt", type: "button", style: "margin-left:auto", text: "Condividi il canale", onclick: () => shareChannel(u, c) })),
    c.description ? h("p", { style: "white-space:pre-wrap;max-width:780px", text: c.description }) : null,
    c.info ? h("p", { class: "msg", style: "white-space:pre-wrap", text: c.info }) : null,
    h("h2", { style: "font:800 20px Sora,Inter,sans-serif;margin:26px 0 12px", text: "Video" }), grid);
  try {
    const snap = await fs.getDocs(pubQuery(u));
    grid.replaceChildren(...(snap.empty ? [h("p", { class: "empty", text: "Questo canale non ha ancora pubblicato video." })] : snap.docs.map(d => card(d.id, d.data()))));
  } catch (e) { grid.replaceChildren(h("p", { class: "msg err", text: "Non riesco a caricare i video." })); }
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
  fill(main, 
    h("iframe", { class: "player", src: ytEmbed(v.yt), title: v.title, allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin", loading: "lazy", style: "border:0;display:block" }),
    h("h1", { style: "font:800 clamp(20px,3vw,28px) Sora,Inter,sans-serif;margin:16px 0 6px", text: v.title }),
    h("div", { class: "acch", style: "justify-content:space-between" },
      h("a", { href: "./canale.html?c=" + encodeURIComponent(v.owner), class: "acch", style: "color:inherit;text-decoration:none" }, h("img", { class: "accav", src: c?.logoUrl || "logo-bug.png", alt: "" }), h("div", { class: "accn" }, h("b", { text: c?.name || "Creator JH TV" }), h("small", { text: fmtDate(v.publishAt) + " · " + ((v.views || 0) + 1) + " visualizzazioni" }))),
      h("div", { class: "btns", style: "margin:0" }, likeBtn, h("button", { class: "bt", type: "button", text: "Condividi", onclick: share }))),
    v.categories?.length ? h("p", {}, ...v.categories.map(x => h("span", { class: "badge mut", style: "margin-right:6px", text: x }))) : null,
    v.description ? h("p", { style: "white-space:pre-wrap;max-width:860px", text: v.description }) : null,
    h("section", { class: "panel", style: "margin-top:22px" }, h("h2", { text: "Commenti" }), cForm, cList));
  likeBtn.addEventListener("click", toggleLike);
  refreshVideoActions();
  loadComments();
}
async function share() {
  const url = location.origin + location.pathname + "?v=" + encodeURIComponent(VID.id);
  try { if (navigator.share) await navigator.share({ title: VID.title, url }); else { await navigator.clipboard.writeText(url); alert("Link copiato."); } } catch (e) {}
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
  if (!S.user) return alert("Accedi con Google per mettere «Mi piace».");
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
        h("div", { style: "flex:1;min-width:0" }, h("b", { text: c.name }), " ", h("small", { class: "msg", text: fmtDate(c.created) }), h("p", { text: c.text }),
          mine || mod ? h("div", { class: "btns", style: "margin-top:4px" },
            mod && !mine ? h("button", { class: "bt sm", type: "button", text: "Nascondi", onclick: async () => { await fs.updateDoc(d.ref, { hidden: true }).catch(() => {}); loadComments(); } }) : null,
            h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: async () => { if (confirm("Eliminare il commento?")) { await fs.deleteDoc(d.ref).catch(() => {}); loadComments(); } } })) : null)); }));
  } catch (e) { cList.replaceChildren(h("li", { class: "msg err", text: "Non riesco a caricare i commenti." })); }
}
