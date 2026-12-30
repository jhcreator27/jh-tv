/* JH TV · collegamento a Firebase (accesso Google, database, file). Usato da sito, JH STUDIO, Admin e pagine canale. */
const V = "12.19.0", B = `https://www.gstatic.com/firebasejs/${V}/`;
let core = null;
export const cfg = window.JHTV_FIREBASE || null;
export const enabled = !!(cfg && cfg.apiKey && cfg.projectId && cfg.authDomain);

export async function fb() {
  if (!enabled) return null;
  if (!core) core = (async () => {
    const ACK = !cfg.emulator && window.JHTV_APPCHECK_KEY; // anti-robot invisibile (reCAPTCHA Enterprise), solo se configurato
    const [a, au, fs, ac] = await Promise.all([import(B + "firebase-app.js"), import(B + "firebase-auth.js"), import(B + "firebase-firestore.js"), ACK ? import(B + "firebase-app-check.js") : null]);
    const app = a.initializeApp(cfg);
    if (ac) { try { ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(ACK), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn("App Check non attivo", e); } }
    const auth = au.getAuth(app), db = fs.getFirestore(app);
    if (cfg.emulator) { // solo per i test automatici (firebase/tests/e2e.mjs)
      au.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
      window.__jhtvTestLogin = (uid, name) => au.signInWithCredential(auth, au.GoogleAuthProvider.credential(JSON.stringify({ sub: uid, email: uid + "@example.com", email_verified: true, name: name || uid })));
    }
    return { app, au, fs, auth, db };
  })().catch((e) => { core = null; const g = document.getElementById("gate"); if (g && /^Caricamento/.test(g.textContent)) g.replaceChildren("Non riesco a collegarmi. Controlla la connessione e riprova.", h("br"), h("button", { class: "bt main", type: "button", style: "margin-top:18px", text: "Riprova", onclick: () => location.reload() })); throw e; });
  return core;
}

/* Stato dell'account: {user, role: "user"|"creator"|"admin", suspended, m} oppure {user:null} */
export async function onAccount(cb) {
  const m = await fb(); if (!m) { cb({ user: null, off: true }); return; }
  const { au, fs, auth, db } = m;
  try { await au.getRedirectResult(auth); } catch (e) { /* popup chiuso o annullato */ }
  au.onAuthStateChanged(auth, async (user) => {
    if (!user) { cb({ user: null, m }); return; }
    let role = "user", suspended = false;
    try {
      const name = (user.displayName || user.email || "Utente").slice(0, 60);
      const photo = /^https:\/\//.test(user.photoURL || "") ? user.photoURL : "";
      const r = await fs.getDoc(fs.doc(db, "roles", user.uid));
      if (r.exists()) { role = r.data().role || "user"; suspended = !!r.data().suspended; }
      // Amministratore riconosciuto dalle regole (es. il proprietario): solo un admin può elencare i ruoli
      if (role !== "admin") { try { await fs.getDocs(fs.query(fs.collection(db, "roles"), fs.limit(1))); role = "admin"; } catch (e) { /* non admin */ } }
      if (!suspended) await fs.setDoc(fs.doc(db, "users", user.uid), { name, photo, updated: fs.serverTimestamp() }, { merge: true });
      const a = fs.doc(db, "accounts", user.uid);
      if (!(await fs.getDoc(a)).exists()) await fs.setDoc(a, { email: user.email, name, created: fs.serverTimestamp() });
    } catch (e) { console.warn("JH TV account:", e.code || e.message); }
    cb({ user, role, suspended, m });
  });
}
/* Dentro Instagram, Facebook, TikTok… Google blocca l'accesso: meglio dirlo prima (stesso elenco in js/main/02-community-app.js) */
export const APP = "l'app JH TV"; // l'app Android si annuncia così: Google non fa accedere dentro le app, si passa al browser
export const inApp = () => /JHTVApp/.test(navigator.userAgent) ? APP : (navigator.userAgent.match(/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|; wv\)/) || [""])[0].replace("; wv)", "un'app").replace(/^FB.*/, "Facebook").replace(/musical_ly|BytedanceWebview/, "TikTok").replace("LinkedInApp", "LinkedIn");
export const loginErr = (e) => e.code === "jh/in-app" && inApp() === APP ? "Con Google si entra dal browser: tocca il mappamondo in alto a destra." : e.code === "jh/in-app" ? "Google non fa accedere da dentro " + inApp() + ". Tocca i tre puntini, scegli «Apri nel browser» e riprova da lì."
  : e.code === "auth/network-request-failed" ? "Non c'è connessione: riprova tra poco."
  : e.code === "auth/user-disabled" ? "Questo account è stato disattivato. Per chiarimenti scrivici dalla pagina Contatti."
  : "Accesso non riuscito. Riprova; se continua, scrivici dalla pagina Contatti (codice: " + (e.code || e.message) + ").";
export async function signIn() {
  if (inApp()) throw { code: "jh/in-app" };
  const m = await fb(); if (!m) return;
  const p = new m.au.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
  try { await m.au.signInWithPopup(m.auth, p); }
  catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || "")) await m.au.signInWithRedirect(m.auth, p); else if (!/popup-closed|cancelled-popup/.test(e.code || "")) throw e; }
}
export async function signOut() { const m = await fb(); if (m) await m.au.signOut(m.auth); }

/* ---------- JH Social: cancellazioni complete (js/jhsocial-comune.js e «Elimina il mio account») ---------- */
const tuttiVia = async (m, ...p) => { const s = await m.fs.getDocs(m.fs.collection(m.db, ...p)); await Promise.all(s.docs.map((d) => m.fs.deleteDoc(d.ref))); };
export async function socialPostVia(m, p) {
  const { fs, db } = m, b = fs.writeBatch(db);
  for (const k of ["u:" + p.uid, ...(p.tags || []).map((x) => "t:" + x), ...(p.kind === "short" ? ["short"] : [])]) b.delete(fs.doc(db, "sidx", k, "p", p.id));
  for (const s of ["like", "commenti"]) await tuttiVia(m, "post", p.id, s);
  b.delete(fs.doc(db, "post", p.id)); await b.commit();
}
export async function socialStoriaVia(m, id) { await tuttiVia(m, "storie", id, "viste"); await m.fs.deleteDoc(m.fs.doc(m.db, "storie", id)); }
export async function socialChatVia(m, id) { await tuttiVia(m, "chat", id, "msg"); await m.fs.deleteDoc(m.fs.doc(m.db, "chat", id)); }
export async function deleteSocial(m, uid) {
  const { fs, db } = m, d = (...p) => fs.doc(db, ...p), L = async (...p) => (await fs.getDocs(fs.collection(db, ...p))).docs, dove = async (c, k, op) => (await fs.getDocs(fs.query(fs.collection(db, c), fs.where(k, op, uid)))).docs;
  const io = await fs.getDoc(d("profili", uid)); if (!io.exists()) return;
  for (const x of await L("sidx", "u:" + uid, "p")) { const p = await fs.getDoc(d("post", x.id)).catch(() => null); if (p?.exists()) await socialPostVia(m, { id: x.id, ...p.data() }); else await fs.deleteDoc(x.ref); }
  for (const x of await dove("storie", "uid", "==")) await socialStoriaVia(m, x.id);
  for (const x of await dove("chat", "u", "array-contains")) await socialChatVia(m, x.id);
  for (const k of ["a", "da"]) for (const x of await dove("proposte", k, "==")) await fs.deleteDoc(x.ref);
  for (const x of await L("profili", uid, "traccia")) { // like e commenti lasciati sui post degli altri, con il numero che scende
    const [, post, tipo, id] = x.data().p.split("/"), b = fs.writeBatch(db); b.delete(d("post", post, tipo, id)); b.update(d("post", post), tipo === "like" ? { nl: fs.increment(-1) } : { nc: fs.increment(-1), lc: id });
    const p = await fs.getDoc(d("post", post)).catch(() => null); if (p?.exists()) { await b.commit().catch(() => fs.deleteDoc(d("post", post, tipo, id)).catch(() => {})); await fs.deleteDoc(d("profili", p.data().uid, "avvisi", tipo === "like" ? "l_" + post + "_" + uid : id)).catch(() => {}); } else await fs.deleteDoc(d("post", post, tipo, id)).catch(() => {});
  }
  for (const x of await L("profili", uid, "segue")) { const b = fs.writeBatch(db); b.delete(d("profili", x.id, "seguaci", uid)); b.update(d("profili", x.id), { nf: fs.increment(-1) }); await b.commit().catch(() => {}); await fs.deleteDoc(d("profili", x.id, "avvisi", "s_" + uid)).catch(() => {}); }
  for (const k of ["segue", "seguaci", "salvati", "bloccati", "traccia", "avvisi"]) await tuttiVia(m, "profili", uid, k);
  const n = io.data().handle; if (n) { const ch = await fs.getDoc(d("channels", uid)).catch(() => null); if (!ch?.exists() || ch.data().handle !== n) await fs.deleteDoc(d("handles", n)).catch(() => {}); }
  await fs.deleteDoc(d("profili", uid));
}

/* «Elimina il mio account»: cancella tutti i dati della persona, poi l'accesso Google.
   Resta solo l'eventuale documento roles/{uid} (gestito dall'amministrazione: contiene ruolo e sospensione, nessun dato personale). */
export async function deleteAccount(m, user, step = () => {}) {
  const { fs, db, au } = m, uid = user.uid;
  step("Video e canale…");
  const vids = await fs.getDocs(fs.query(fs.collection(db, "videos"), fs.where("owner", "==", uid)));
  for (const v of vids.docs) {
    for (const sub of ["likes", "comments"]) { const s = await fs.getDocs(fs.collection(v.ref, sub)); await Promise.all(s.docs.map(d => fs.deleteDoc(d.ref))); }
    await fs.deleteDoc(v.ref);
  }
  await fs.deleteDoc(fs.doc(db, "channels", uid));
  for (const c of ["lives", "programmate"]) await fs.deleteDoc(fs.doc(db, c, uid)).catch(() => {});
  step("JH Social: post, storie, messaggi…");
  await deleteSocial(m, uid).catch((e) => { if (e.code !== "permission-denied") throw e; }); // regole nuove non ancora pubblicate: non c'è niente da cancellare
  step("Commenti e «mi piace»…");
  for (const g of ["comments", "likes"]) { const s = await fs.getDocs(fs.query(fs.collectionGroup(db, g), fs.where("uid", "==", uid))); await Promise.all(s.docs.map(d => fs.deleteDoc(d.ref))); }
  // LA SFIDA: i commenti pubblici non contengono UID; il registro privato
  // consente a chi li ha scritti di cancellarli e di rimuovere le risposte.
  try {
    const Q=await fs.getDocs(fs.collection(db,"quizUsers",uid,"quizQuota"));
    for(const x of Q.docs){
      for(const mid of x.data().ids||[])await fs.deleteDoc(fs.doc(db,"quizLive",x.id,"messages",mid));
      // Durante una sfida aperta resta solo il registro anti-spam senza testo:
      // rimuoverlo prima del cutoff consentirebbe di aggirare il limite.
      await fs.deleteDoc(x.ref).catch(e=>{if(e.code!=="permission-denied")throw e;});
    }
    const A=await fs.getDocs(fs.collection(db,"quizUsers",uid,"quizAnswers"));
    for(const x of A.docs)await fs.deleteDoc(x.ref);
    const claims=await fs.getDocs(fs.collection(db,"quizUsers",uid,"quizClaims"));
    for(const x of claims.docs)await fs.deleteDoc(x.ref).catch(e=>{if(e.code!=="permission-denied")throw e;});
  } catch(e){if(e.code!=="permission-denied")throw e;} // rules not installed: no quiz data in old deployment
  try {
    const votes=await fs.getDocs(fs.collection(db,"quizUsers",uid,"quizVotes"));
    for(const x of votes.docs){const d=x.data();if(d.publicId)await fs.deleteDoc(fs.doc(db,"quizLive",d.episode,"votes",d.publicId)).catch(e=>{if(e.code!=="permission-denied")throw e;});
      await fs.deleteDoc(x.ref).catch(async e=>{if(e.code!=="permission-denied")throw e;await fs.updateDoc(x.ref,{nickname:"",letter:"",publicId:""})});}
    const comments=await fs.getDocs(fs.query(fs.collectionGroup(db,"studioSubmissions"),fs.where("uid","==",uid)));
    for(const x of comments.docs){const id=x.ref.parent.parent.id,b=fs.writeBatch(db);b.delete(fs.doc(db,"studioLive",id,"approved",x.id));b.delete(x.ref);await b.commit();}
    const quotas=await fs.getDocs(fs.collection(db,"studioUsers",uid,"studioQuota"));
    for(const x of quotas.docs)await fs.deleteDoc(x.ref).catch(e=>{if(e.code!=="permission-denied")throw e});
  }catch(e){if(e.code!=="permission-denied")throw e;}
  step("Profilo, lista e cronologia…");
  for (const c of ["creatorRequests", "userdata", "users", "accounts"]) await fs.deleteDoc(fs.doc(db, c, uid));
  step("Accesso con Google…");
  try { await au.deleteUser(user); }
  catch (e) { if (e.code !== "auth/requires-recent-login") throw e; await au.reauthenticateWithPopup(user, new au.GoogleAuthProvider()); await au.deleteUser(user); }
}

/* Costruisce elementi senza innerHTML: i testi degli utenti restano testo. */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"; // immagine vuota: resta lo sfondo, niente icona rotta
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === "class") e.className = v; else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "src" && !v && tag === "img") e.setAttribute("src", BLANK);
    else if (k === "src" || k === "href" || k === "poster") { if (/^(https:|\.\/|#|blob:|mailto:|tel:|logo-bug)/.test(String(v))) e.setAttribute(k, v); }
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}
export const CATS = ["Animazione","Azione","Avventura","Commedia","Cortometraggi","Documentari","Drammatico","Famiglia","Fantasy","Fantascienza","Film cristiani","Horror","Kids","Musica","Mistero","Romantico","Sport","Storia","Thriller","Vlog","Tutorial","Approfondimento","Dirette"];
export const STATUS = { draft: "Bozza", review: "In revisione", approved: "Pubblicato", scheduled: "Programmato", rejected: "Rifiutato", removed: "Rimosso", suspended: "Sospeso" };
export function videoState(v) { const t = v.publishAt?.toMillis?.() || 0; return v.status === "approved" && t > Date.now() ? "scheduled" : v.status; }
export const fmtDate = (ts) => { const d = ts?.toDate?.() || (ts instanceof Date ? ts : null); return d ? d.toLocaleString("it-IT", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""; };

/* Link YouTube → ID di 11 caratteri (stesse forme accettate dal resto del sito) */
export function ytId(u) { u = String(u || "").trim(); if (/^[\w-]{11}$/.test(u)) return u; if (/\/playlist\?/.test(u)) return ""; const m = u.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/); return m ? m[1] : ""; }
export const ytThumb = (id) => "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/hqdefault.jpg";
export const ytEmbed = (id) => "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?rel=0&modestbranding=1";

/* Intestazione e cancello d'accesso delle pagine dedicate */
export function whoBar(el, s) {
  if (!el) return;
  if (!s.user) { el.replaceChildren(); return; }
  el.replaceChildren(h("img", { src: s.user.photoURL || "", alt: "" }), h("span", { text: s.user.displayName || s.user.email || "" }),
    h("button", { class: "bt sm", type: "button", text: "Esci", onclick: () => signOut().then(() => location.reload()) }));
}
/* Avviso sul telefono dell'amministrazione (app ntfy, canale qui sotto). Mai dati personali nel messaggio:
   chi lo riceve apre il pannello Admin per i dettagli. */
const NTFY_TOPIC = "jhtv-richieste-dae8252b6ef26aee50";
export function notifyAdmin(title, body, tab) {
  return fetch("https://ntfy.sh/" + NTFY_TOPIC, { method: "POST", body, headers: { Title: title, Tags: "clapper", Click: "https://jhtv.eu/admin.html#" + tab } }).catch(() => {});
}
export function gate(main, title, text, ...actions) {
  main.replaceChildren(h("section", { class: "gate" }, h("h1", { text: title }), h("p", { text }), h("div", { class: "btns", style: "justify-content:center" }, ...actions)));
}
/* Il pulsante di Google è uguale in tutto il sito: logo ufficiale e «Continua con Google», che vale per iscriversi e per rientrare */
export const G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
export function signInButton(label) {
  const g = h("span", { class: "gic", "aria-hidden": "true" }); g.innerHTML = G_ICON;
  return h("button", { class: "bt g", type: "button", onclick: async (e) => { const b = e.currentTarget; b.disabled = true; if (b.nextElementSibling?.classList.contains("loge")) b.nextElementSibling.remove();
    try { await signIn(); } catch (x) { b.after(h("p", { class: "msg err loge", role: "alert", text: loginErr(x) })); } b.disabled = false; } }, g, h("span", { text: label || "Continua con Google" }));
}
export function tabs(main, names, onPick) {
  const bar = h("div", { class: "tabs", role: "tablist" }), area = h("div", { role: "tabpanel" });
  const bs = names.map(([id, label]) => h("button", { type: "button", role: "tab", "aria-selected": "false", "data-tab": id, text: label, onclick: () => pick(id) }));
  bar.append(...bs);
  function pick(id) { bs.forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === id))); history.replaceState(null, "", "#" + id); onPick(id, area); }
  main.append(bar, area);
  const start = names.find(n => "#" + n[0] === location.hash) ? location.hash.slice(1) : names[0][0];
  pick(start);
  return pick;
}
/* Come replaceChildren, ma ignora i pezzi vuoti (null/false) invece di scriverli come testo. */
export function fill(el, ...kids) { el.replaceChildren(...kids.flat().filter(k => k != null && k !== false)); return el; }
export function say(el, text, kind) { el.textContent = text; el.className = "msg" + (kind ? " " + kind : ""); }
/* Aiuti comuni a JH STUDIO e alle pagine dei creator */
export const plur = (n, one, many) => n.toLocaleString("it-IT") + " " + (n === 1 ? one : many);
export async function copyText(t, el, ok) { try { await navigator.clipboard.writeText(t); say(el, ok, "ok"); } catch (e) { say(el, t); } }
export async function shareLink(title, url, el) { if (navigator.share) { try { await navigator.share({ title, url }); } catch (e) { /* annullato */ } } else copyText(url, el, "Link copiato."); }
/* Testo scritto da un utente: gli indirizzi https diventano link, il resto rimane testo */
export function linkify(t) { return String(t || "").split(/(https:\/\/[^\s<>"]+)/).map((x, i) => i % 2 ? h("a", { href: x, target: "_blank", rel: "noopener nofollow ugc", text: x.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "") }) : x); }
/* Creator seguiti, su questo dispositivo: { uid: nome } */
export const follows = () => { try { return JSON.parse(localStorage.getItem("jh_follow") || "{}") || {}; } catch (e) { return {}; } };
export function followToggle(u, name) { const f = follows(); if (f[u]) delete f[u]; else f[u] = String(name).slice(0, 60); try { localStorage.setItem("jh_follow", JSON.stringify(f)); } catch (e) {} return !!f[u]; }
