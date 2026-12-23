/* JH TV · pannello Admin: richieste Creator, moderazione dei video, canali, account e sospensioni. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { enabled, onAccount, h, ytThumb, STATUS, videoState, fmtDate, whoBar, gate, signInButton, tabs, say } = F;
const main = document.getElementById("main");
let S, fs, db, me;

if (!enabled) gate(main, "Pannello Admin non attivo", "Gli account JH TV non sono ancora collegati.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
else onAccount(start);

function start(s) {
  S = s; whoBar(document.getElementById("who"), s);
  if (!s.user) return gate(main, "Pannello Admin", "Accesso riservato all'amministrazione di JH TV.", signInButton());
  if (s.role !== "admin" || s.suspended) return gate(main, "Accesso negato", "Questo account non è un amministratore di JH TV.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  ({ fs, db } = s.m); me = s.user.uid;
  main.replaceChildren(h("div", { class: "apptitle" }, h("h1", {}, "Pannello ", h("span", { text: "Admin" }))));
  tabs(main, [["contatti", "Contatti"], ["richieste", "Richieste Creator"], ["moderazione", "Moderazione"], ["canali", "Canali"], ["account", "Account"], ["errori", "Errori"]], (id, area) => ({ contatti: tabLeads, richieste: tabReq, moderazione: tabMod, canali: tabCh, account: tabAcc, errori: tabErr })[id](area));
}
/* «Proponi per la TV»: il video entra in Libreria con l'app Google della Regia (conferma in una finestra di Google). */
const LIB_CATS = ["Film cristiani","Cortometraggi","Sport","Live e dirette","Azione","Azione e avventura","Avventura","Animazione","Commedia","Crime","Documentari","Drammatico","Famiglia","Fantasy","Storia","Horror","Kids","Korean Drama","Musica","Mistero","Reality","Romantico","Sci-Fi & Fantasy","Fantascienza","Soap Opera","Thriller","Film TV","Guerra","Guerra e politica","Western"];
const libApp = (() => { try { const u = new URL(document.querySelector('meta[name="jhtv-libreria-app-url"]')?.content || ""); return u.origin === "https://script.google.com" && /^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname) ? u : null; } catch (e) { return null; } })();
function toTv(v, channel) {
  let secs = v.duration || 0;
  if (!secs) { const t = prompt("Durata del video (es. 12:30 oppure 1:05:00), serve per il palinsesto:", ""); if (t === null) return; const p = String(t).trim().split(":").map(Number); secs = p.some(isNaN) || !p.length ? 0 : p.reduce((a, n) => a * 60 + n, 0); if (p.length === 1) secs = p[0] * 60; if (!(secs > 0 && secs < 86400)) return alert("Durata non valida."); }
  const u = new URL(libApp.href);
  const q = { view: "libreria", action: "add", title: v.title, channel, category: (v.categories || []).find(c => LIB_CATS.includes(c)) || "Cortometraggi", seconds: secs, url: "https://youtu.be/" + v.yt, own: "0", creator: "1" };
  for (const k in q) u.searchParams.set(k, String(q[k]));
  window.open(u.href, "_blank", "noopener,noreferrer");
}
const err = (e) => "Operazione non riuscita (" + (e.code || e.message) + ").";
const busy = (area, on) => area.querySelectorAll("button,select").forEach(b => b.disabled = on);

/* ---------- Contatti dai moduli del sito: sponsor, proposte di programmi, candidature ---------- */
const KIND = { sponsor: "Pubblicità", programma: "Proposta di programma", candidatura: "Candidatura", contatto: "Messaggi e rimozioni" };
/* i messaggi della pagina Contatti si riconoscono da «Contatti · …» nel campo tipo (js/jhtv-contatti.js) */
const daContatti = r => /^Contatti · /.test(r.tipo || ""), kindOf = r => daContatti(r) ? "contatto" : r.kind, kindTxt = r => daContatti(r) ? r.tipo.slice(11) : KIND[r.kind] || r.kind;
/* Errori JavaScript dai dispositivi veri, raggruppati: messaggio + file + riga */
async function tabErr(area) {
  const list = h("ul", { class: "list" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "errori"), fs.orderBy("at", "desc"), fs.limit(500)));
      const G = new Map();
      snap.docs.forEach(d => { const e = d.data(), k = e.msg + "|" + e.src + "|" + e.line;
        const g = G.get(k) || { e, n: 0, last: e.at, pages: new Set(), uas: new Set(), vers: new Set(), refs: [] };
        g.n++; g.pages.add(e.page || "?"); g.uas.add(e.ua || "?"); if (e.ver) g.vers.add(e.ver); g.refs.push(d.ref); G.set(k, g); });
      const groups = [...G.values()].sort((a, b) => b.n - a.n);
      if (!groups.length) return list.replaceChildren(h("li", { class: "empty", text: "Nessun errore registrato. Ottimo segno." }));
      list.replaceChildren(...groups.map(g => h("li", { class: "row" },
        h("div", { class: "tx" }, h("span", { class: "badge" + (g.n >= 10 ? " bad" : g.n >= 3 ? " warn" : ""), text: g.n + (g.n === 1 ? " volta" : " volte") }), " ", h("b", { style: "overflow-wrap:anywhere", text: g.e.msg }),
          h("small", { text: (g.e.src || "file sconosciuto") + (g.e.line ? ":" + g.e.line + ":" + g.e.col : "") + " · ultimo " + fmtDate(g.last) }),
          h("small", { text: "Pagine: " + [...g.pages].join(", ") + " · " + [...g.uas].slice(0, 4).join(", ") + (g.vers.size ? " · versioni: " + [...g.vers].slice(0, 3).join(", ") : "") })),
        h("div", { class: "ac" }, h("button", { class: "bt sm", type: "button", text: "Risolto: elimina", onclick: async (ev) => { ev.currentTarget.disabled = true; try { await Promise.all(g.refs.map(r => fs.deleteDoc(r))); } catch (x) {} load(); } })))));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Errori dai dispositivi" }),
    h("p", { class: "msg", text: "Gli errori JavaScript che capitano a chi usa JH TV su telefoni, computer e Smart TV. Senza dati personali. Quando un errore è sistemato, eliminalo: se ricompare vuol dire che non è risolto." }),
    h("div", { class: "btns" }, h("button", { class: "bt sm", type: "button", text: "Aggiorna", onclick: load })), list));
  load();
}

async function tabLeads(area) {
  const filter = h("select", {}, ...[["nuovo", "Nuovi"], ["in corso", "In corso"], ["chiuso", "Chiusi"]].map(([v, t]) => h("option", { value: v, text: t })));
  const kind = h("select", {}, h("option", { value: "", text: "Tutti i tipi" }), ...Object.entries(KIND).map(([v, t]) => h("option", { value: v, text: t })));
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "contatti"), fs.where("status", "==", filter.value), fs.limit(300)));
      const docs = snap.docs.filter(d => !kind.value || kindOf(d.data()) === kind.value).sort((a, b) => (b.data().created?.toMillis?.() || 0) - (a.data().created?.toMillis?.() || 0));
      if (!docs.length) return list.replaceChildren(h("li", { class: "empty", text: "Nessun contatto in questo stato." }));
      list.replaceChildren(...docs.map(d => { const r = d.data();
        const subj = "JH TV · " + kindTxt(r);
        const st = h("select", { "aria-label": "Stato" }, ...["nuovo", "in corso", "chiuso"].map(v => h("option", { value: v, text: v[0].toUpperCase() + v.slice(1), selected: v === r.status })));
        st.addEventListener("change", () => setStatus(d.id, st.value));
        return h("li", { class: "row" },
          h("div", { class: "tx" }, h("span", { class: "badge" + (/^Contatti · Togliere/.test(r.tipo) ? " bad" : r.kind === "sponsor" ? " cr" : ""), text: kindTxt(r) }), " ", h("b", { text: r.nome }),
            h("small", { text: [r.mail, r.tel, r.area, fmtDate(r.created)].filter(Boolean).join(" · ") }),
            h("p", { style: "margin:8px 0 0;white-space:pre-wrap", text: r.msg }),
            r.link ? h("small", { text: "Link: " + r.link }) : null, r.note ? h("small", { text: "Nota: " + r.note }) : null),
          h("div", { class: "ac" },
            h("a", { class: "bt sm main", href: "mailto:" + encodeURIComponent(r.mail) + "?subject=" + encodeURIComponent(subj), text: "Rispondi" }),
            r.tel ? h("a", { class: "bt sm", href: "tel:" + r.tel.replace(/[^\d+]/g, ""), text: "Chiama" }) : null,
            st,
            h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: () => del(d.id, r.nome) }))); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  async function setStatus(id, v) {
    try { await fs.updateDoc(fs.doc(db, "contatti", id), { status: v }); say(msg, "Stato aggiornato.", "ok"); } catch (e) { say(msg, err(e), "err"); }
    load();
  }
  async function del(id, who) {
    if (!confirm("Eliminare definitivamente il contatto di «" + who + "»?")) return;
    busy(area, true);
    try { await fs.deleteDoc(fs.doc(db, "contatti", id)); say(msg, "Contatto eliminato.", "ok"); } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load();
  }
  filter.addEventListener("change", load); kind.addEventListener("change", load);
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Contatti dai moduli del sito" }),
    h("p", { class: "msg", text: "Messaggi, richieste di rimozione, pubblicità, proposte di programmi e candidature arrivati da jhtv.eu. Rispondi via email e aggiorna lo stato." }),
    h("div", { style: "display:flex;gap:12px;flex-wrap:wrap" }, h("label", { class: "fld", style: "max-width:220px" }, "Stato", filter), h("label", { class: "fld", style: "max-width:240px" }, "Tipo", kind)), msg, list));
  load();
}

/* ---------- Richieste Creator ---------- */
async function tabReq(area) {
  const filter = h("select", {}, h("option", { value: "pending", text: "In attesa" }), h("option", { value: "approved", text: "Approvate" }), h("option", { value: "rejected", text: "Rifiutate" }));
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "creatorRequests"), fs.where("status", "==", filter.value), fs.limit(200)));
      const docs = snap.docs.sort((a, b) => (b.data().updated?.toMillis?.() || 0) - (a.data().updated?.toMillis?.() || 0));
      if (!docs.length) return list.replaceChildren(h("li", { class: "empty", text: "Nessuna richiesta in questo stato." }));
      list.replaceChildren(...docs.map(d => { const r = d.data(); return h("li", { class: "row" },
        h("div", { class: "tx" }, h("b", { text: r.channelName }), h("small", { text: r.name + " · " + r.email + " · " + fmtDate(r.updated) }),
          h("p", { style: "margin:8px 0 0;white-space:pre-wrap", text: r.description }),
          r.links ? h("small", { text: "Link: " + r.links }) : null, r.note ? h("small", { text: "Nota: " + r.note }) : null),
        h("div", { class: "ac" },
          r.status !== "approved" ? h("button", { class: "bt sm main", type: "button", text: "Approva", onclick: () => approve(d.id, r) }) : null,
          r.status !== "rejected" ? h("button", { class: "bt sm danger", type: "button", text: "Rifiuta", onclick: () => reject(d.id) }) : null)); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  async function approve(u, r) {
    if (!confirm("Approvare «" + r.channelName + "» di " + r.email + " come Creator?")) return;
    busy(area, true);
    try {
      const role = await fs.getDoc(fs.doc(db, "roles", u)), ch = await fs.getDoc(fs.doc(db, "channels", u));
      const b = fs.writeBatch(db);
      if (!role.exists() || role.data().role === "user") b.set(fs.doc(db, "roles", u), { role: "creator", suspended: role.exists() ? !!role.data().suspended : false, note: "", updated: fs.serverTimestamp() });
      b.update(fs.doc(db, "creatorRequests", u), { status: "approved", note: "", updated: fs.serverTimestamp(), decidedBy: me });
      if (!ch.exists()) b.set(fs.doc(db, "channels", u), { name: r.channelName, description: r.description, info: "", logoUrl: "", coverUrl: "", hidden: false, updated: fs.serverTimestamp() });
      await b.commit(); say(msg, "«" + r.channelName + "» è ora un Creator.", "ok");
    } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load();
  }
  async function reject(u) {
    const note = prompt("Motivo del rifiuto (lo vedrà il richiedente):", ""); if (note === null) return;
    busy(area, true);
    try { await fs.updateDoc(fs.doc(db, "creatorRequests", u), { status: "rejected", note: note.slice(0, 500), updated: fs.serverTimestamp(), decidedBy: me }); say(msg, "Richiesta rifiutata.", "ok"); }
    catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load();
  }
  filter.addEventListener("change", load);
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Richieste per diventare Creator" }), h("label", { class: "fld", style: "max-width:260px" }, "Mostra", filter), msg, list));
  load();
}

/* ---------- Moderazione video ---------- */
async function tabMod(area) {
  const filter = h("select", {}, ...[["review", "Da approvare"], ["approved", "Pubblicati e programmati"], ["rejected", "Rifiutati"], ["removed", "Rimossi"], ["suspended", "Sospesi"]].map(([v, t]) => h("option", { value: v, text: t })));
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  const set = async (id, status, ask) => {
    let note = "";
    if (ask) { note = prompt(ask, ""); if (note === null) return; }
    busy(area, true);
    try { await fs.updateDoc(fs.doc(db, "videos", id), { status, modNote: note.slice(0, 500), updated: fs.serverTimestamp() }); say(msg, "Stato aggiornato: " + STATUS[status] + ".", "ok"); }
    catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load();
  };
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "videos"), fs.where("status", "==", filter.value), fs.limit(100)));
      if (snap.empty) return list.replaceChildren(h("li", { class: "empty", text: "Nessun video in questo stato." }));
      const owners = {}; await Promise.all([...new Set(snap.docs.map(d => d.data().owner))].map(async o => { try { const c = await fs.getDoc(fs.doc(db, "channels", o)); owners[o] = c.exists() ? c.data().name : o; } catch (e) { owners[o] = o; } }));
      list.replaceChildren(...snap.docs.map(d => { const v = d.data(), s = videoState(v); return h("li", { class: "row", style: "align-items:flex-start" },
        h("a", { href: "https://www.youtube.com/watch?v=" + encodeURIComponent(v.yt), target: "_blank", rel: "noopener", "aria-label": "Guarda «" + v.title + "» su YouTube", style: "flex:none" }, h("img", { class: "th vid", src: ytThumb(v.yt), alt: "" })),
        h("div", { class: "tx" }, h("b", { text: v.title }), h("small", { text: owners[v.owner] + " · " + STATUS[s] + " · uscita " + fmtDate(v.publishAt) + " · " + (v.categories || []).join(", ") }),
          v.description ? h("p", { style: "margin:6px 0 0;white-space:pre-wrap;max-height:120px;overflow:auto", text: v.description }) : null,
          v.modNote ? h("small", { text: "Nota: " + v.modNote }) : null,
          h("a", { class: "bt sm", style: "margin-top:8px", href: "https://www.youtube.com/watch?v=" + encodeURIComponent(v.yt), target: "_blank", rel: "noopener", text: "Guarda su YouTube ↗" })),
        h("div", { class: "ac" },
          v.status !== "approved" ? h("button", { class: "bt sm main", type: "button", text: "Approva", onclick: () => set(d.id, "approved") }) : null,
          v.status === "review" ? h("button", { class: "bt sm danger", type: "button", text: "Rifiuta", onclick: () => set(d.id, "rejected", "Motivo del rifiuto (lo vedrà il creator):") }) : null,
          v.status === "approved" && libApp ? h("button", { class: "bt sm", type: "button", text: "Proponi per la TV", title: "Aggiunge il video alla Libreria: entra nel palinsesto da domani", onclick: () => { toTv(v, owners[v.owner]); say(msg, "Conferma nella finestra di Google: il video entra in Libreria e nel palinsesto da domani.", "ok"); } }) : null,
          v.status === "approved" ? h("button", { class: "bt sm danger", type: "button", text: "Rimuovi", onclick: () => set(d.id, "removed", "Motivo della rimozione (lo vedrà il creator):") }) : null,
          h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: async () => { if (!confirm("Togliere definitivamente «" + v.title + "» da JH TV? Il video resta su YouTube.")) return; try { await fs.deleteDoc(d.ref); say(msg, "Video tolto da JH TV.", "ok"); } catch (e) { say(msg, err(e), "err"); } load(); } }))); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  filter.addEventListener("change", load);
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Moderazione dei contenuti" }), h("p", { class: "msg", text: "Ogni video dei creator passa da qui prima di andare online. Controlla diritti, contenuti e categorie." }), h("label", { class: "fld", style: "max-width:300px" }, "Mostra", filter), msg, list));
  load();
}

/* ---------- Canali ---------- */
async function tabCh(area) {
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "channels"), fs.limit(300)));
      if (snap.empty) return list.replaceChildren(h("li", { class: "empty", text: "Ancora nessun canale." }));
      list.replaceChildren(...snap.docs.map(d => { const c = d.data(); return h("li", { class: "row" },
        h("img", { class: "th", src: c.logoUrl || "", alt: "", style: "width:64px;aspect-ratio:1;border-radius:50%" }),
        h("div", { class: "tx" }, h("b", { text: c.name }), h("small", {}, c.hidden ? h("span", { class: "badge bad", text: "Nascosto" }) : h("span", { class: "badge ok", text: "Visibile" }), " ", (c.description || "").slice(0, 140))),
        h("div", { class: "ac" }, h("a", { class: "bt sm", href: "./canale.html?c=" + encodeURIComponent(d.id), target: "_blank", rel: "noopener", text: "Apri" }),
          h("button", { class: "bt sm" + (c.hidden ? "" : " danger"), type: "button", text: c.hidden ? "Rendi visibile" : "Nascondi", onclick: async () => { try { await fs.updateDoc(d.ref, { hidden: !c.hidden, updated: fs.serverTimestamp() }); } catch (e) { say(msg, err(e), "err"); } load(); } }))); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Canali dei creator" }), msg, list));
  load();
}

/* ---------- Account, ruoli e sospensioni ---------- */
async function tabAcc(area) {
  const q = h("input", { type: "search", placeholder: "Cerca per nome o email", "aria-label": "Cerca un account" });
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  let accs = [], roles = {};
  const draw = () => {
    const k = q.value.trim().toLowerCase();
    const L = accs.filter(a => !k || (a.name + " " + a.email).toLowerCase().includes(k)).slice(0, 100);
    if (!L.length) return list.replaceChildren(h("li", { class: "empty", text: "Nessun account trovato." }));
    list.replaceChildren(...L.map(a => {
      const r = roles[a.id] || { role: "user", suspended: false }, self = a.id === me;
      const badge = r.role === "admin" ? h("span", { class: "badge ad", text: "Admin" }) : r.role === "creator" ? h("span", { class: "badge cr", text: "Creator" }) : h("span", { class: "badge", text: "Personale" });
      return h("li", { class: "row" },
        h("div", { class: "tx" }, h("b", { text: a.name }), h("small", {}, a.email + " · dal " + fmtDate(a.created) + " ", badge, r.news ? h("span", { class: "badge", text: "Redazione JH NEWS" }) : null, r.suspended ? h("span", { class: "badge bad", text: "Sospeso" }) : null)),
        h("div", { class: "ac" },
          r.role === "user" ? h("button", { class: "bt sm", type: "button", text: "Rendi Creator", onclick: () => setRole(a, "creator", r) }) : null,
          r.role === "creator" ? h("button", { class: "bt sm", type: "button", text: "Togli Creator", onclick: () => setRole(a, "user", r) }) : null,
          r.role !== "admin" ? h("button", { class: "bt sm", type: "button", text: "Rendi Admin", onclick: () => setRole(a, "admin", r) }) : (!self ? h("button", { class: "bt sm", type: "button", text: "Togli Admin", onclick: () => setRole(a, "user", r) }) : null),
          r.role !== "admin" ? h("button", { class: "bt sm", type: "button", text: r.news ? "Togli JH NEWS" : "Redattore JH NEWS", onclick: () => setNews(a, r) }) : null,
          self ? null : h("button", { class: "bt sm" + (r.suspended ? "" : " danger"), type: "button", text: r.suspended ? "Riattiva" : "Sospendi", onclick: () => suspend(a, r) })));
    }));
  };
  async function setNews(a, r) {
    const on = !r.news;
    if (!confirm(on ? `Dare a ${a.email} l'accesso alla redazione di JH NEWS? Potrà scrivere e pubblicare articoli.` : `Togliere a ${a.email} l'accesso alla redazione di JH NEWS?`)) return;
    busy(area, true);
    try {
      await fs.setDoc(fs.doc(db, "roles", a.id), { role: r.role || "user", suspended: !!r.suspended, note: "", updated: fs.serverTimestamp(), news: on });
      roles[a.id] = { ...r, role: r.role || "user", news: on }; say(msg, on ? "Ora è redattore di JH NEWS." : "Accesso alla redazione tolto.", "ok");
    } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); draw();
  }
  async function setRole(a, role, r) {
    if (!confirm(`Cambiare il ruolo di ${a.email} in «${role === "user" ? "Personale" : role}»?`)) return;
    busy(area, true);
    try {
      await fs.setDoc(fs.doc(db, "roles", a.id), { role, suspended: !!r.suspended, note: "", updated: fs.serverTimestamp(), news: !!r.news });
      roles[a.id] = { role, suspended: !!r.suspended, news: !!r.news }; say(msg, "Ruolo aggiornato.", "ok");
    } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); draw();
  }
  async function suspend(a, r) {
    const on = !r.suspended;
    const note = on ? prompt(`Sospendere ${a.email}? Motivo (interno):`, "") : "";
    if (note === null || (!on && !confirm(`Riattivare ${a.email}?`))) return;
    busy(area, true);
    try {
      await fs.setDoc(fs.doc(db, "roles", a.id), { role: r.role || "user", suspended: on, note: (note || "").slice(0, 500), updated: fs.serverTimestamp(), news: !!r.news });
      // I video di un creator sospeso spariscono dal pubblico; tornano alla riattivazione.
      const vs = await fs.getDocs(fs.query(fs.collection(db, "videos"), fs.where("owner", "==", a.id), fs.where("status", "==", on ? "approved" : "suspended")));
      await Promise.all(vs.docs.map(d => fs.updateDoc(d.ref, { status: on ? "suspended" : "approved", modNote: on ? "Account sospeso" : "", updated: fs.serverTimestamp() })));
      roles[a.id] = { role: r.role || "user", suspended: on, news: !!r.news };
      say(msg, (on ? "Account sospeso" : "Account riattivato") + (vs.size ? ` · ${vs.size} video aggiornati` : "") + ".", "ok");
    } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); draw();
  }
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Account e autorizzazioni" }), h("label", { class: "fld", style: "max-width:420px" }, "Cerca", q), msg, list));
  list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
  try {
    const [A, R] = await Promise.all([fs.getDocs(fs.query(fs.collection(db, "accounts"), fs.limit(1000))), fs.getDocs(fs.collection(db, "roles"))]);
    accs = A.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.created?.toMillis?.() || 0) - (a.created?.toMillis?.() || 0));
    R.docs.forEach(d => roles[d.id] = d.data());
    draw();
  } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  q.addEventListener("input", draw);
}
