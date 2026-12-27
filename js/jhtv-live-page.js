/* JH TV · dirette dei creator. live.html = elenco (in onda e in arrivo); live.html?c=uid = una diretta con la chat,
   oppure l'attesa se è annunciata. La pagina passa da sola dall'attesa alla diretta e dalla diretta alla fine. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const L = await import("./jhtv-livechat.js" + new URL(import.meta.url).search);
const { enabled, fb, onAccount, h, fill, whoBar, gate, signInButton, ytEmbed, ytThumb, say, shareLink, follows, followToggle } = F;
const main = document.getElementById("main"), who = document.getElementById("who");
const U = new URLSearchParams(location.search).get("c") || "";
let S = { user: null }, chat = null;

const canale = (u) => "./canale.html?c=" + encodeURIComponent(u);
const logo = (d) => h("img", { src: d.logoUrl || "logo-bug.png", alt: "" });
function segui(u, name) {
  const b = h("button", { class: "bt", type: "button" }), p = () => { const on = !!follows()[u]; b.textContent = on ? "Segui già" : "Segui"; b.setAttribute("aria-pressed", String(on)); };
  b.addEventListener("click", () => { followToggle(u, name); p(); }); p(); return b;
}
const chi = (d, ...altro) => h("div", { class: "lvby" }, h("a", { href: canale(U) }, logo(d), h("b", { text: d.name })), h("div", { class: "btns" }, segui(U, d.name), ...altro));

/* video pubblicati, dal più recente: di un creator o di tutti */
const recenti = async (fs, db, n, owner) => { try { return (await fs.getDocs(fs.query(fs.collection(db, "videos"), ...(owner ? [fs.where("owner", "==", owner)] : []), fs.where("status", "==", "approved"), fs.where("publishAt", "<=", fs.Timestamp.fromMillis(Date.now() - 120000)), fs.orderBy("publishAt", "desc"), fs.limit(n)))).docs.map((x) => ({ id: x.id, ...x.data() })); } catch (e) { return []; } };
const scheda = (v, nome) => h("li", {}, h("a", { href: "./canale.html?v=" + encodeURIComponent(v.id) }, h("span", { class: "lvth" }, h("img", { src: ytThumb(v.yt), alt: "", loading: "lazy" }), v.duration ? h("em", { text: v.duration < 3600 ? Math.max(1, Math.round(v.duration / 60)) + " min" : Math.floor(v.duration / 3600) + " h " + Math.round(v.duration % 3600 / 60) + " min" }) : null), h("b", { text: v.title }), nome ? h("small", { text: nome }) : null));
const inOnda = ({ u, d }) => h("li", {}, h("a", { href: L.liveHref(u) }, h("span", { class: "lvth" }, h("img", { src: ytThumb(d.vid), alt: "" }), h("span", { class: "lvbadge", text: "IN DIRETTA" })), h("span", { class: "lvtx" }, h("b", { text: d.title }), h("small", { text: d.name + " · da " + L.liveSince(d) }), h("span", { class: "bt main", "aria-hidden": "true", text: "Entra" }))));

if (!enabled) gate(main, "Dirette non disponibili", "Le dirette dei creator di JH TV non sono ancora attive.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
else if (U && !/^[A-Za-z0-9_-]{1,128}$/.test(U)) gate(main, "Pagina non trovata", "Il collegamento non è valido.", h("a", { class: "bt main", href: "./live.html", text: "Vedi tutte le dirette" }));
else {
  const { fs, db } = await fb();
  onAccount((s) => { S = s; whoBar(who, s); if (!s.user) who.replaceChildren(signInButton("Accedi")); chat && chat.refresh(); });
  if (U) una(fs, db); else tutte(fs, db);
}

/* ---------- una diretta ---------- */
function una(fs, db) {
  let d = null, p = null, letto = false, lettoP = false, vid = "", inizio = 0, ui = null, avviso = "", altre = [];
  const msg = h("p", { class: "msg", role: "status" });
  const condividi = (t) => h("button", { class: "bt", type: "button", text: "Condividi", onclick: () => shareLink(t + " · JH TV", L.liveUrl(U), msg) });
  const monta = () => {
    const box = h("aside", { class: "lvchat", "aria-label": "Chat della diretta" });
    ui = { box, stato: h("p", { class: "lvst" }), titolo: h("h1"), fine: h("div", { class: "lvend", hidden: true }, h("b", { text: "La diretta è terminata" }), h("span", { text: "Se il creator la lascia su YouTube, puoi rivederla qui." }), h("div", { class: "btns" }, h("a", { class: "bt main", href: canale(U), text: "Vai al canale" }), h("a", { class: "bt", href: "./live.html", text: "Altre dirette" }))),
      video: h("div", { class: "lvplayer" }), altre: h("section", { class: "lvaltre", hidden: true }) };
    dipingiAltre();
    document.body.classList.add("lvon");
    fill(main, h("div", { class: "lvpage" }, h("section", { class: "lvmain" }, ui.video, h("div", { class: "lvinfo" }, ui.fine, ui.stato, ui.titolo, chi(d, condividi(d.title)), msg, ui.altre)), box));
  };
  const dipingiAltre = () => { if (!ui) return; const A = altre.filter((x) => x.u !== U && L.liveOn(x.d)).slice(0, 3); ui.altre.hidden = !A.length; if (A.length) fill(ui.altre, h("h2", { text: "Altri creator in onda" }), h("ul", { class: "lvgrid" }, ...A.map(inOnda))); };
  const disegna = () => {
    if (!letto) return;
    const on = L.liveOn(d);
    if (on) {
      if (!ui) monta();
      if (vid !== d.vid) { vid = d.vid; ui.video.replaceChildren(h("iframe", { src: ytEmbed(vid) + "&autoplay=1", title: d.title, allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" })); }
      const st = d.started?.toMillis?.() || 0;
      if (!chat || inizio !== st) { if (chat) chat.stop(); inizio = st; chat = L.mountChat(ui.box, { fs, db, u: U, started: d.started || fs.Timestamp.now(), getUser: () => S.user, canMod: () => S.user?.uid === U || S.role === "admin", signIn: () => signInButton("Accedi con Google") }); }
      document.title = d.title + " · " + d.name + " · JH TV"; ui.titolo.textContent = d.title;
      fill(ui.stato, h("span", { class: "lvbadge", text: "IN DIRETTA" }), "da " + L.liveSince(d)); ui.fine.hidden = true; ui.stato.hidden = false; chat.close(false); return;
    }
    /* finita mentre la guardi: il video resta (YouTube può averne la registrazione), si chiude solo la chat */
    if (ui) { ui.fine.hidden = false; ui.stato.hidden = true; chat.close(true); document.title = "Diretta terminata · JH TV"; return; }
    if (!lettoP) return;
    const k = L.progOn(p) ? "p" + p.at.toMillis() + p.title : "no";
    if (k !== avviso) { avviso = k; if (k === "no") return nessuna(); attesa(); }
    const c = main.querySelector(".lvleft"); if (c) c.textContent = L.progLeft(p);
  };
  const attesa = () => { document.title = p.title + " · in arrivo su JH TV";
    fill(main, h("section", { class: "lvwait" }, h("p", { class: "lvwhen", text: L.progWhen(p) }), h("h1", { text: p.title }), h("p", { class: "lvleft" }), chi(p),
      h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Aggiungi al calendario", onclick: () => L.progCal(U, p) }), condividi(p.title), h("a", { class: "bt", href: "./live.html", text: "Altre dirette" })), msg, h("p", { class: "lvnote", text: "Se resti qui, la diretta parte da sola appena il creator va in onda." }), h("div", { class: "lvintanto" })));
    recenti(fs, db, 3, U).then((V) => { const e = main.querySelector(".lvintanto"); if (e && V.length) fill(e, h("h2", { text: "Nel frattempo, i suoi video" }), h("ul", { class: "lvgrid" }, ...V.map((v) => scheda(v)))); }); };
  const nessuna = async () => {
    document.title = "Nessuna diretta · JH TV"; let c = null; try { const s = await fs.getDoc(fs.doc(db, "channels", U)); c = s.exists() && !s.data().hidden ? s.data() : null; } catch (e) {}
    if (avviso !== "no" || ui) return;
    gate(main, c ? c.name + " non è in diretta" : "Questa diretta non è in onda", c ? "Seguilo: quando annuncia una diretta la trovi in «Dirette dei creator»." : "Può essere finita, oppure non è ancora iniziata.", c ? segui(U, c.name) : null, c ? h("a", { class: "bt main", href: canale(U), text: "Vai al canale" }) : null, h("a", { class: "bt", href: "./live.html", text: "Vedi tutte le dirette" }));
  };
  fs.onSnapshot(fs.doc(db, "lives", U), (s) => { letto = true; d = s.exists() ? s.data() : null; disegna(); }, () => { letto = true; disegna(); });
  fs.onSnapshot(fs.doc(db, "programmate", U), (s) => { lettoP = true; p = s.exists() ? s.data() : null; disegna(); }, () => { lettoP = true; disegna(); });
  fs.onSnapshot(fs.collection(db, "lives"), (s) => { altre = s.docs.map((x) => ({ u: x.id, d: x.data() })); dipingiAltre(); }, () => {});
  setInterval(() => { disegna(); dipingiAltre(); }, 20000); // se lo studio smette di confermare, la diretta si chiude da sola anche qui
}

/* ---------- elenco ---------- */
function tutte(fs, db) {
  let D = [], P = [], n = 0, V = [], C = []; document.title = "Dirette dei creator · JH TV";
  const amici = (a, b) => !!follows()[b.u] - !!follows()[a.u];
  const disegna = () => {
    if (n < 2) return;
    const on = D.filter((x) => L.liveOn(x.d)).sort((a, b) => amici(a, b) || b.d.started.toMillis() - a.d.started.toMillis());
    const vive = new Set(on.map((x) => x.u)), pr = P.filter((x) => L.progOn(x.d) && !vive.has(x.u)).sort((a, b) => a.d.at.toMillis() - b.d.at.toMillis());
    fill(main, h("section", { class: "lvhub" }, h("h1", { text: "Dirette dei creator" }),
      on.length ? h("ul", { class: "lvgrid lvora" }, ...on.map(inOnda))
        : h("p", { class: "lvnow", text: pr.length ? "Adesso nessun creator è in onda. Ecco le prossime." : "Adesso nessun creator è in onda." }),
      pr.length ? h("h2", { text: "In arrivo" }) : null,
      pr.length ? h("ul", { class: "lvprog" }, ...pr.map(({ u, d }) => h("li", {}, h("a", { href: L.liveHref(u) }, logo(d), h("span", {}, h("b", { text: d.title }), h("small", { text: d.name })), h("em", { text: L.progWhen(d) })), h("button", { class: "bt", type: "button", text: "Calendario", "aria-label": "Aggiungi al calendario: " + d.title, onclick: () => L.progCal(u, d) })))) : null,
      sez("Dirette da rivedere", V.filter((v) => v.categories?.includes("Dirette")).slice(0, 6)), sez("Gli ultimi video dei creator", V.filter((v) => !v.categories?.includes("Dirette")).slice(0, on.length ? 3 : 6)),
      C.length ? h("h2", { text: "Creator da seguire" }) : null, C.length ? h("ul", { class: "lvcre" }, ...C.map((c) => h("li", {}, h("a", { href: canale(c.u) }, logo(c), h("b", { text: c.name })), segui(c.u, c.name)))) : null, C.length ? h("p", { class: "lvnote", text: "Quando un creator che segui è in diretta, lo trovi negli Avvisi di JH TV." }) : null,
      h("section", { class: "lvtu" }, h("div", {}, h("h2", { text: "Vai in diretta anche tu" }), h("p", { text: "Trasmetti su YouTube e incolla il link in JH STUDIO: il tuo canale compare su JH TV con la chat." })), h("div", { class: "btns" }, h("a", { class: "bt main", href: "./jhstudio.html#diretta", text: "Apri JH STUDIO" }), h("a", { class: "bt", href: "./#top", text: "Guarda la Diretta TV" })))));
  };
  const sez = (t, A) => A.length ? h("section", {}, h("h2", { text: t }), h("ul", { class: "lvgrid" }, ...A.slice(0, A.length > 3 ? A.length - A.length % 3 : 3).map((v) => scheda(v, C.find((c) => c.u === v.owner)?.name)))) : null;
  /* video e creator visibili: chi ha il canale nascosto resta fuori */
  recenti(fs, db, 40).then(async (T) => { const ch = await Promise.all([...new Set(T.map((v) => v.owner))].slice(0, 12).map(async (u) => { try { const s = await fs.getDoc(fs.doc(db, "channels", u)); return s.exists() && !s.data().hidden ? { u, ...s.data() } : null; } catch (e) { return null; } })); C = ch.filter(Boolean); V = T.filter((v) => C.some((c) => c.u === v.owner)); disegna(); });
  const leggi = (c, f) => { let primo = true; const ok = (L2) => { f(L2); if (primo) { primo = false; n++; } disegna(); }; fs.onSnapshot(fs.collection(db, c), (s) => ok(s.docs.map((x) => ({ u: x.id, d: x.data() }))), () => ok([])); };
  leggi("lives", (x) => { D = x; }); leggi("programmate", (x) => { P = x; }); setInterval(disegna, 30000);
}
