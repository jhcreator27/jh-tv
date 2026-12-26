/* JH TV · pannello Admin: cose da fare, contatti, richieste Creator, moderazione dei video, canali, account e sospensioni. */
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
  main.replaceChildren();
  vai = tabs(main, [["fare", "Da fare"], ["contatti", "Contatti"], ["richieste", "Richieste Creator"], ["moderazione", "Moderazione"], ["social", "Social"], ["canali", "Canali"], ["account", "Account"], ["errori", "Errori"]], (id, area) => {
    main.querySelector('[aria-selected="true"]').scrollIntoView({ block: "nearest", inline: "center" });
    ({ fare: tabFare, contatti: tabLeads, richieste: tabReq, moderazione: tabMod, social: tabSocial, canali: tabCh, account: tabAcc, errori: tabErr })[id](area); });
  if (!main.querySelector('[data-tab="fare"][aria-selected="true"]')) conta();
}
let vai;
const ms = (t) => t?.toMillis?.() || 0;
const da = (m) => { const g = Math.floor((Date.now() - m) / 864e5); return !m ? "" : g < 1 ? "di oggi" : g === 1 ? "da ieri" : "da " + g + " giorni"; };

const tabSocial = async (area) => (await import("./jhsocial-mod.js" + new URL(import.meta.url).search)).scheda(area, { m: S.m, chiedi });

/* ---------- code di lavoro: numeri nelle schede e pagina «Da fare» ---------- */
async function conta() {
  const Q = (c, k, v) => fs.getDocs(fs.query(fs.collection(db, c), fs.where(k, "==", v), fs.limit(300))).then((s) => s.docs.map((d) => d.data()), () => null);
  const [C, R, V, G, E] = await Promise.all([Q("contatti", "status", "nuovo"), Q("creatorRequests", "status", "pending"), Q("videos", "status", "review"), Q("segnalazioni", "stato", "nuova"),
    fs.getDocs(fs.query(fs.collection(db, "errori"), fs.orderBy("at", "desc"), fs.limit(500))).then((s) => s.docs.map((d) => d.data()), () => null)]);
  for (const [id, L] of [["contatti", C], ["richieste", R], ["moderazione", V], ["social", G]]) { const b = main.querySelector(`[data-tab="${id}"]`); if (!b) return null; b.querySelector("i")?.remove(); if (L?.length) b.append(h("i", { class: "n", text: L.length })); }
  return { C, R, V, G, E };
}
async function tabFare(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const x = await conta(); if (!x || !area.isConnected) return;
  const { C, R, V, G, E } = x, via = (C || []).filter((r) => /^Contatti · Togliere/.test(r.tipo || "")), altri = (C || []).filter((r) => !via.includes(r));
  const voce = (L, uno, piu, tab, spiega, campo, urgente) => !L ? h("li", { class: "todo" }, h("b", { class: "q", text: "?" }), h("div", { class: "tx" }, h("b", { text: "Non riesco a leggere: " + piu }), h("small", { text: "Controlla la connessione o le regole del database." })))
    : L.length ? h("li", { class: "todo" + (urgente ? " urg" : "") }, h("b", { class: "q", text: L.length }), h("div", { class: "tx" }, h("b", { text: L.length === 1 ? uno : piu }), h("small", { text: spiega + (campo ? " " + (L.length === 1 ? "È " : "La più vecchia è ") + da(Math.min(...L.map((r) => ms(r[campo])).filter(Boolean))) + "." : "") })),
      h("button", { class: "bt" + (urgente ? " main" : ""), type: "button", text: "Apri", onclick: () => vai(tab), "aria-label": "Apri: " + (L.length === 1 ? uno : piu) })) : null;
  const righe = [voce(C && via, "richiesta di togliere un contenuto", "richieste di togliere un contenuto", "contatti", "Vanno guardate per prime.", "created", true),
    G ? voce(G, "segnalazione da JH Social", "segnalazioni da JH Social", "social", "Contenuti e persone segnalati da chi usa il social.", "at", true) : null,
    voce(V, "video di un creator da approvare", "video dei creator da approvare", "moderazione", "Non escono finché non li approvi.", "updated"),
    voce(R, "persona vuole diventare Creator", "persone vogliono diventare Creator", "richieste", "Aspettano una risposta.", "updated"),
    voce(C && altri, "nuovo messaggio dal sito", "nuovi messaggi dal sito", "contatti", "Pubblicità, proposte, candidature.", "created"),
    voce(E && [...new Set(E.map((e) => e.msg + e.src + e.line))], "errore sui dispositivi", "errori sui dispositivi", "errori", "Segnalati da soli da telefoni, computer e TV.")].filter(Boolean);
  area.replaceChildren(h("h1", { class: "adh1", text: righe.length ? "Da fare" : "Niente in sospeso" }),
    righe.length ? h("ul", { class: "list todos" }, ...righe) : h("p", { class: "adlead", text: "Messaggi, richieste e video sono tutti gestiti." }));
}

/* ---------- pezzi comuni ---------- */
/* filtro a pulsanti: [[valore, testo], …]; .value come un select */
function scelta(nome, voci, onPick) {
  const box = h("div", { class: "seg", role: "group", "aria-label": nome }); box.value = voci[0][0];
  box.append(...voci.map(([v, t], i) => h("button", { type: "button", "aria-pressed": String(!i), text: t, onclick: (e) => { box.value = v; box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); onPick(); } })));
  return box;
}
/* finestra di conferma, con un testo facoltativo e motivi pronti: restituisce il testo, oppure null se si annulla */
function chiedi(titolo, { testo, campo, motivi = [], ok, grave } = {}) {
  return new Promise((res) => {
    const t = campo ? h("textarea", { maxlength: "500", rows: "3" }) : null;
    const d = h("dialog", { class: "chiedi", "aria-labelledby": "chh" }, h("form", { method: "dialog" }, h("h2", { id: "chh", text: titolo }), testo ? h("p", { text: testo }) : null,
      motivi.length ? h("div", { class: "seg motivi" }, ...motivi.map((m) => h("button", { type: "button", text: m, onclick: () => { t.value = m; t.focus(); } }))) : null,
      t ? h("label", { class: "fld" }, campo, t) : null,
      h("div", { class: "btns" }, h("button", { class: "bt main" + (grave ? " grave" : ""), value: "ok", text: ok }), h("button", { class: "bt", value: "", text: "Annulla" }))));
    d.addEventListener("close", () => { res(d.returnValue === "ok" ? (t ? t.value.trim() : "") : null); d.remove(); });
    document.body.append(d); d.showModal();
  });
}
const NO_VIDEO = ["Diritti non chiari: scrivici chi ha realizzato il video.", "La qualità di immagine o audio è troppo bassa.", "Il contenuto non rispetta le regole di JH TV.", "Titolo, descrizione o categorie non corrispondono al video."];
const NO_CREATOR = ["Servono più informazioni sul canale e un link ai tuoi video.", "I contenuti non sono in linea con JH TV.", "Non abbiamo trovato video tuoi da valutare."];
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
  area.replaceChildren(h("section", { class: "sez" }, h("h1", { class: "adh1", text: "Errori dai dispositivi" }),
    h("p", { class: "msg", text: "Gli errori JavaScript che capitano a chi usa JH TV su telefoni, computer e Smart TV. Senza dati personali. Quando un errore è sistemato, eliminalo: se ricompare vuol dire che non è risolto." }),
    h("div", { class: "btns" }, h("button", { class: "bt sm", type: "button", text: "Aggiorna", onclick: load })), list));
  load();
}

async function tabLeads(area) {
  let docs = [];
  const filter = scelta("Stato", [["nuovo", "Nuovi"], ["in corso", "In corso"], ["chiuso", "Chiusi"]], () => load());
  const kind = h("select", { "aria-label": "Tipo" }, h("option", { value: "", text: "Tutti i tipi" }), ...Object.entries(KIND).map(([v, t]) => h("option", { value: v, text: t })));
  const q = h("input", { type: "search", placeholder: "Cerca nome, email o testo", "aria-label": "Cerca nei contatti" });
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "contatti"), fs.where("status", "==", filter.value), fs.limit(300)));
      /* le richieste di rimozione stanno sempre in cima */
      const via = (d) => /^Contatti · Togliere/.test(d.data().tipo || "") ? 1 : 0;
      docs = snap.docs.sort((a, b) => via(b) - via(a) || ms(b.data().created) - ms(a.data().created)); draw();
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  const draw = () => {
    const k = q.value.trim().toLowerCase(), L = docs.filter((d) => { const r = d.data(); return (!kind.value || kindOf(r) === kind.value) && (!k || [r.nome, r.mail, r.msg, r.note].join(" ").toLowerCase().includes(k)); });
    list.replaceChildren(...(L.length ? L.map(riga) : [h("li", { class: "empty", text: docs.length ? "Nessun contatto con questi filtri." : filter.value === "nuovo" ? "Nessun messaggio nuovo." : "Nessun contatto in questo stato." })]));
  };
  const riga = (d) => { const r = d.data(), nota = h("textarea", { maxlength: "500", rows: "2", "aria-label": "Nota interna su " + r.nome }); nota.value = r.note || "";
    const mail = "mailto:" + encodeURIComponent(r.mail) + "?subject=" + encodeURIComponent("JH TV · " + kindTxt(r)) + "&body=" + encodeURIComponent("Buongiorno " + r.nome + ",\n\ngrazie per averci scritto.\n\n\n\nJH TV · jhtv.eu\n\n\nIl tuo messaggio:\n" + r.msg.slice(0, 700));
    return h("li", { class: "row lead" },
      h("div", { class: "tx" }, h("p", { class: "meta" }, h("span", { class: "badge" + (/^Contatti · Togliere/.test(r.tipo) ? " bad" : r.kind === "sponsor" ? " cr" : ""), text: kindTxt(r) }), " " + fmtDate(r.created)),
        h("b", { text: r.nome }), h("small", { text: [r.mail, r.tel, r.area].filter(Boolean).join(" · ") }),
        h("p", { class: "testo", text: r.msg }), r.link ? h("p", { class: "testo" }, "Link: ", ...F.linkify(r.link)) : null,
        h("details", { open: !!r.note }, h("summary", { text: "Nota interna" }), nota, h("button", { class: "bt sm", type: "button", text: "Salva la nota", onclick: () => agg(d, { note: nota.value.trim() }, "Nota salvata.") }))),
      h("div", { class: "ac" },
        h("a", { class: "bt main", href: mail, text: "Rispondi" }),
        r.tel ? h("a", { class: "bt", href: "tel:" + r.tel.replace(/[^\d+]/g, ""), text: "Chiama" }) : null,
        r.status === "nuovo" ? h("button", { class: "bt", type: "button", text: "Prendi in carico", onclick: () => agg(d, { status: "in corso" }, "Spostato in «In corso».") }) : null,
        r.status !== "chiuso" ? h("button", { class: "bt", type: "button", text: "Chiudi", onclick: () => agg(d, { status: "chiuso" }, "Contatto chiuso.") }) : h("button", { class: "bt", type: "button", text: "Riapri", onclick: () => agg(d, { status: "in corso" }, "Contatto riaperto.") }),
        r.status === "chiuso" ? h("button", { class: "bt danger", type: "button", text: "Elimina", onclick: () => del(d.id, r.nome) }) : null)); };
  async function agg(d, v, ok) {
    busy(area, true);
    try { await fs.updateDoc(fs.doc(db, "contatti", d.id), v); say(msg, ok, "ok"); } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load(); if (v.status) conta();
  }
  async function del(id, who) {
    if (await chiedi("Eliminare il contatto di «" + who + "»?", { testo: "Il messaggio e i recapiti spariscono per sempre.", ok: "Elimina", grave: true }) === null) return;
    busy(area, true);
    try { await fs.deleteDoc(fs.doc(db, "contatti", id)); say(msg, "Contatto eliminato.", "ok"); } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load();
  }
  kind.addEventListener("change", draw); q.addEventListener("input", draw);
  area.replaceChildren(h("section", { class: "sez" }, h("h1", { class: "adh1", text: "Contatti dal sito" }), h("div", { class: "filtri" }, filter, kind, q), msg, list));
  load();
}

/* ---------- Richieste Creator ---------- */
async function tabReq(area) {
  const filter = scelta("Stato", [["pending", "In attesa"], ["approved", "Approvate"], ["rejected", "Rifiutate"]], () => load());
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "creatorRequests"), fs.where("status", "==", filter.value), fs.limit(200)));
      const docs = snap.docs.sort((a, b) => (b.data().updated?.toMillis?.() || 0) - (a.data().updated?.toMillis?.() || 0));
      if (!docs.length) return list.replaceChildren(h("li", { class: "empty", text: "Nessuna richiesta in questo stato." }));
      list.replaceChildren(...docs.map(d => { const r = d.data(); return h("li", { class: "row" },
        h("div", { class: "tx" }, h("b", { text: r.channelName }), h("small", { text: r.name + " · " + r.email + " · " + fmtDate(r.updated) }),
          h("p", { class: "testo", text: r.description }),
          r.links ? h("p", { class: "testo" }, "Link: ", ...F.linkify(r.links)) : null, r.note ? h("small", { text: "Nota: " + r.note }) : null),
        h("div", { class: "ac" },
          r.status !== "approved" ? h("button", { class: "bt sm main", type: "button", text: "Approva", onclick: () => approve(d.id, r) }) : null,
          r.status !== "rejected" ? h("button", { class: "bt sm danger", type: "button", text: "Rifiuta", onclick: () => reject(d.id) }) : null)); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  async function approve(u, r) {
    if (await chiedi("Approvare «" + r.channelName + "»?", { testo: r.name + " (" + r.email + ") potrà caricare video in JH STUDIO. Ogni video passerà comunque dalla Moderazione.", ok: "Approva" }) === null) return;
    busy(area, true);
    try {
      const role = await fs.getDoc(fs.doc(db, "roles", u)), ch = await fs.getDoc(fs.doc(db, "channels", u));
      const b = fs.writeBatch(db);
      if (!role.exists() || role.data().role === "user") b.set(fs.doc(db, "roles", u), { role: "creator", suspended: role.exists() ? !!role.data().suspended : false, note: "", updated: fs.serverTimestamp() });
      b.update(fs.doc(db, "creatorRequests", u), { status: "approved", note: "", updated: fs.serverTimestamp(), decidedBy: me });
      if (!ch.exists()) b.set(fs.doc(db, "channels", u), { name: r.channelName, description: r.description, info: "", logoUrl: "", coverUrl: "", hidden: false, updated: fs.serverTimestamp() });
      await b.commit(); say(msg, "«" + r.channelName + "» è ora un Creator.", "ok");
    } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load(); conta();
  }
  async function reject(u) {
    const note = await chiedi("Rifiutare la richiesta?", { campo: "Motivo, lo vedrà chi ha fatto richiesta", motivi: NO_CREATOR, ok: "Rifiuta", grave: true }); if (note === null) return;
    busy(area, true);
    try { await fs.updateDoc(fs.doc(db, "creatorRequests", u), { status: "rejected", note: note.slice(0, 500), updated: fs.serverTimestamp(), decidedBy: me }); say(msg, "Richiesta rifiutata.", "ok"); }
    catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load(); conta();
  }
  area.replaceChildren(h("section", { class: "sez" }, h("h1", { class: "adh1", text: "Richieste per diventare Creator" }), h("div", { class: "filtri" }, filter), msg, list));
  load();
}

/* ---------- Moderazione video ---------- */
async function tabMod(area) {
  const filter = scelta("Stato", [["review", "Da approvare"], ["approved", "Pubblicati"], ["rejected", "Rifiutati"], ["removed", "Rimossi"], ["suspended", "Sospesi"]], () => load());
  const list = h("ul", { class: "list" }), msg = h("p", { class: "msg", role: "status" });
  const set = async (id, status, ask) => {
    let note = "";
    if (ask) { note = await chiedi(ask, { campo: "Motivo, lo vedrà il creator", motivi: NO_VIDEO, ok: status === "rejected" ? "Rifiuta" : "Rimuovi", grave: true }); if (note === null) return; }
    busy(area, true);
    try { await fs.updateDoc(fs.doc(db, "videos", id), { status, modNote: note.slice(0, 500), updated: fs.serverTimestamp() }); say(msg, "Stato aggiornato: " + STATUS[status] + ".", "ok"); }
    catch (e) { say(msg, err(e), "err"); }
    busy(area, false); load(); conta();
  };
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "videos"), fs.where("status", "==", filter.value), fs.limit(100)));
      if (snap.empty) return list.replaceChildren(h("li", { class: "empty", text: filter.value === "review" ? "Nessun video da approvare." : "Nessun video in questo stato." }));
      const owners = {}; await Promise.all([...new Set(snap.docs.map(d => d.data().owner))].map(async o => { try { const c = await fs.getDoc(fs.doc(db, "channels", o)); owners[o] = c.exists() ? c.data().name : o; } catch (e) { owners[o] = o; } }));
      list.replaceChildren(...snap.docs.map(d => { const v = d.data(), s = videoState(v); return h("li", { class: "row video" },
        h("button", { type: "button", class: "vplay", "aria-label": "Guarda «" + v.title + "» qui", onclick: (e) => e.currentTarget.replaceWith(h("iframe", { class: "vplay", src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(v.yt) + "?autoplay=1&rel=0&hl=it", title: v.title, allow: "autoplay; encrypted-media; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" })) }, h("img", { src: ytThumb(v.yt), alt: "" }), h("span", { text: "Guarda" })),
        h("div", { class: "tx" }, h("b", { text: v.title }), h("small", { text: owners[v.owner] + " · " + STATUS[s] + " · uscita " + fmtDate(v.publishAt) + " · " + (v.categories || []).join(", ") }),
          v.description ? h("p", { class: "testo", text: v.description }) : null,
          v.modNote ? h("small", { text: "Nota: " + v.modNote }) : null,
          h("a", { class: "ytl", href: "https://www.youtube.com/watch?v=" + encodeURIComponent(v.yt), target: "_blank", rel: "noopener", text: "Apri su YouTube" })),
        h("div", { class: "ac" },
          v.status !== "approved" ? h("button", { class: "bt sm main", type: "button", text: "Approva", onclick: () => set(d.id, "approved") }) : null,
          v.status === "review" ? h("button", { class: "bt sm danger", type: "button", text: "Rifiuta", onclick: () => set(d.id, "rejected", "Rifiutare «" + v.title + "»?") }) : null,
          v.status === "approved" && libApp ? h("button", { class: "bt sm", type: "button", text: "Proponi per la TV", title: "Aggiunge il video alla Libreria: entra nel palinsesto da domani", onclick: () => { toTv(v, owners[v.owner]); say(msg, "Conferma nella finestra di Google: il video entra in Libreria e nel palinsesto da domani.", "ok"); } }) : null,
          v.status === "approved" ? h("button", { class: "bt sm danger", type: "button", text: "Rimuovi", onclick: () => set(d.id, "removed", "Rimuovere «" + v.title + "»?") }) : null,
          v.status === "review" || v.status === "approved" ? null : h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: async () => { if (await chiedi("Togliere «" + v.title + "» da JH TV?", { testo: "Il video resta su YouTube, ma qui sparisce insieme a commenti e Mi piace.", ok: "Elimina", grave: true }) === null) return; try { await fs.deleteDoc(d.ref); say(msg, "Video tolto da JH TV.", "ok"); } catch (e) { say(msg, err(e), "err"); } load(); } }))); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  };
  area.replaceChildren(h("section", { class: "sez" }, h("h1", { class: "adh1", text: "Moderazione dei contenuti" }), h("p", { class: "msg", text: "Ogni video dei creator passa da qui prima di andare online. Controlla diritti, contenuti e categorie." }), h("div", { class: "filtri" }, filter), msg, list));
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
  area.replaceChildren(h("section", { class: "sez" }, h("h1", { class: "adh1", text: "Canali dei creator" }), msg, list));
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
    if (await chiedi(on ? "Dare l'accesso alla redazione di JH NEWS?" : "Togliere l'accesso alla redazione?", { testo: a.email + (on ? " potrà scrivere e pubblicare articoli." : " non potrà più scrivere articoli."), ok: on ? "Dai l'accesso" : "Togli l'accesso" }) === null) return;
    busy(area, true);
    try {
      await fs.setDoc(fs.doc(db, "roles", a.id), { role: r.role || "user", suspended: !!r.suspended, note: "", updated: fs.serverTimestamp(), news: on });
      roles[a.id] = { ...r, role: r.role || "user", news: on }; say(msg, on ? "Ora è redattore di JH NEWS." : "Accesso alla redazione tolto.", "ok");
    } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); draw();
  }
  async function setRole(a, role, r) {
    if (await chiedi("Cambiare ruolo a " + a.name + "?", { testo: a.email + ({ user: " tornerà un account personale.", creator: " potrà caricare video in JH STUDIO.", admin: " avrà tutti i poteri di questo pannello, compreso togliere altri amministratori." })[role], ok: "Cambia ruolo", grave: role === "admin" }) === null) return;
    busy(area, true);
    try {
      await fs.setDoc(fs.doc(db, "roles", a.id), { role, suspended: !!r.suspended, note: "", updated: fs.serverTimestamp(), news: !!r.news });
      roles[a.id] = { role, suspended: !!r.suspended, news: !!r.news }; say(msg, "Ruolo aggiornato.", "ok");
    } catch (e) { say(msg, err(e), "err"); }
    busy(area, false); draw();
  }
  async function suspend(a, r) {
    const on = !r.suspended;
    const note = await chiedi(on ? "Sospendere " + a.name + "?" : "Riattivare " + a.name + "?", on ? { testo: a.email + " non potrà più commentare né pubblicare, e i suoi video spariranno dal sito.", campo: "Motivo interno, non lo vede", ok: "Sospendi", grave: true } : { testo: "I suoi video torneranno visibili.", ok: "Riattiva" });
    if (note === null) return;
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
  area.replaceChildren(h("section", { class: "sez" }, h("h1", { class: "adh1", text: "Account e autorizzazioni" }), h("div", { class: "filtri" }, q), msg, list));
  list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
  try {
    const [A, R] = await Promise.all([fs.getDocs(fs.query(fs.collection(db, "accounts"), fs.limit(1000))), fs.getDocs(fs.collection(db, "roles"))]);
    accs = A.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.created?.toMillis?.() || 0) - (a.created?.toMillis?.() || 0));
    R.docs.forEach(d => roles[d.id] = d.data());
    draw();
  } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: err(e) })); }
  q.addEventListener("input", draw);
}
