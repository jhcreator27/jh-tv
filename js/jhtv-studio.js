/* JH STUDIO · pannello dei Creator: canale, video, programmazione, statistiche, commenti. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { enabled, onAccount, h, CATS, STATUS, videoState, fmtDate, whoBar, gate, signInButton, tabs, say, ytId, ytThumb } = F;
const L = await import("./jhtv-livechat.js" + new URL(import.meta.url).search);
const BLANK_IMG = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const main = document.getElementById("main");
const BADGE = { draft: "mut", review: "warn", approved: "ok", scheduled: "cr", rejected: "bad", removed: "bad", suspended: "bad" };
let S, fs, db, uid, videos = [], unsubV = null;

if (!enabled) gate(main, "JH STUDIO non è ancora attivo", "Gli account JH TV non sono stati ancora collegati. Torna presto!", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
else onAccount(start);

function start(s) {
  S = s; whoBar(document.getElementById("who"), s);
  if (unsubV) { unsubV(); unsubV = null; }
  if (!s.user) return gate(main, "Pubblica i tuoi video su JH TV", "JH STUDIO è il pannello gratuito dei creator: incolli il link YouTube e il video entra nell'On Demand, nelle categorie e nella ricerca di JH TV, con la tua pagina canale. Le visualizzazioni restano tue. Accedi con Google per iniziare o per chiedere l'accesso.", signInButton(), h("a", { class: "bt", href: "./#proponi", text: "Come funziona" }));
  if (s.suspended) return gate(main, "Account sospeso", "Il tuo account è sospeso dall'amministrazione di JH TV: JH STUDIO non è disponibile.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  if (s.role !== "creator" && s.role !== "admin") return gate(main, "Riservato ai Creator", "JH STUDIO è per i creator approvati: la richiesta è gratuita e la valuta la redazione di JH TV.", h("a", { class: "bt main", href: "./?creator=1#profilo", text: "Richiedi l'accesso Creator" }));
  ({ fs, db } = s.m); uid = s.user.uid;
  fs.getDoc(fs.doc(db, "lives", uid)).then((x) => { if (x.exists() && L.liveOn(x.data())) startBeat(); }).catch(() => {}); // pagina ricaricata durante la diretta
  main.replaceChildren(h("div", { class: "apptitle" }, h("h1", {}, "JH ", h("span", { text: "STUDIO" })), h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(uid), text: "Vedi il tuo canale ↗" })));
  let pickTab;
  unsubV = fs.onSnapshot(fs.query(fs.collection(db, "videos"), fs.where("owner", "==", uid)), (snap) => {
    videos = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updated?.toMillis?.() || 0) - (a.updated?.toMillis?.() || 0));
    const cur = document.querySelector('.tabs [aria-selected="true"]')?.dataset.tab;
    if (cur === "video" && !document.getElementById("vedit")) pickTab("video");
  }, (e) => console.warn(e));
  pickTab = tabs(main, [["video", "Video"], ["diretta", "Diretta"], ["canale", "Canale"], ["statistiche", "Statistiche"], ["commenti", "Commenti"]], (id, area) => { if (id !== "diretta" && liveUi) { liveUi(); liveUi = null; } ({ video: tabVideo, diretta: tabLive, canale: tabCanale, statistiche: tabStats, commenti: tabComments })[id](area); });
}

/* ---------- Diretta: il creator trasmette su YouTube Live, JH TV aggiunge il canale temporaneo e la chat ---------- */
let beatT = null, liveUi = null;
const liveRef = () => fs.doc(db, "lives", uid);
const stopBeat = () => { clearInterval(beatT); beatT = null; window.onbeforeunload = null; };
const startBeat = () => { stopBeat(); beatT = setInterval(() => fs.updateDoc(liveRef(), { beat: fs.serverTimestamp() }).catch(() => {}), L.LIVE_BEAT);
  window.onbeforeunload = (e) => { e.preventDefault(); return ""; }; };
async function tabLive(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  let d = null; try { const s = await fs.getDoc(liveRef()); d = s.exists() ? s.data() : null; } catch (e) {}
  if (d && !L.liveOn(d)) { try { await fs.deleteDoc(liveRef()); } catch (e) {} d = null; } // una diretta lasciata a metà si chiude qui
  return d ? liveRunning(area, d) : liveForm(area);
}
function liveForm(area) {
  const title = h("input", { maxlength: "120", required: true, placeholder: "Es. Dietro le quinte del nuovo video" });
  const link = h("input", { required: true, inputmode: "url", placeholder: "https://youtube.com/live/…", "aria-describedby": "lvhelp" });
  const msg = h("p", { class: "msg", role: "status" });
  const go = h("button", { class: "bt main", type: "submit", text: "● Avvia la diretta" });
  const form = h("form", { class: "panel" },
    h("h2", { text: "Vai in diretta su JH TV" }),
    h("ol", { class: "lvsteps", id: "lvhelp" },
      h("li", { text: "Avvia la diretta sul tuo canale YouTube (da YouTube Studio, OBS o dal telefono) e lasciala «Pubblica» o «Non in elenco», con l'incorporamento attivo." }),
      h("li", { text: "Incolla qui sotto il link della diretta e scrivi un titolo." }),
      h("li", { text: "Tocca «Avvia la diretta»: su JH TV, in Diretta TV, compare subito il tuo canale con il bollino LIVE e la chat." })),
    h("label", { class: "fld" }, "Titolo della diretta", title),
    h("label", { class: "fld" }, "Link della diretta YouTube", link),
    h("div", { class: "btns" }, go), msg);
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const vid = ytId(link.value), t = title.value.trim();
    if (!t) { title.focus(); return say(msg, "Scrivi il titolo della diretta.", "err"); }
    if (!vid) { link.focus(); return say(msg, "Incolla il link di una diretta YouTube (youtube.com/live/… o youtube.com/watch?v=…).", "err"); }
    go.disabled = true; say(msg, "Avvio…");
    let ch = {}; try { const c = await fs.getDoc(fs.doc(db, "channels", uid)); ch = c.exists() ? c.data() : {}; } catch (x) {}
    const data = { name: (ch.name || S.user.displayName || "Creator JH TV").slice(0, 80), title: t, vid, logoUrl: ch.logoUrl || "", started: fs.serverTimestamp(), beat: fs.serverTimestamp() };
    try { await fs.setDoc(liveRef(), data); const s = await fs.getDoc(liveRef()); liveRunning(area, s.data()); }
    catch (x) { go.disabled = false; say(msg, "Non riesco ad avviare la diretta (" + (x.code || x.message) + ").", "err"); }
  });
  area.replaceChildren(form);
}
function liveRunning(area, d) {
  startBeat();
  const since = h("small", { text: "In onda da " + L.liveSince(d) });
  const tick = setInterval(() => { since.textContent = "In onda da " + L.liveSince(d); }, 30000);
  const titleIn = h("input", { maxlength: "120", value: d.title, "aria-label": "Titolo della diretta" });
  const msg = h("p", { class: "msg", role: "status" });
  const box = h("aside", { class: "lvchat panel" });
  const end = h("button", { class: "bt danger", type: "button", text: "■ Termina la diretta" });
  area.replaceChildren(h("div", { class: "lvpage" },
    h("section", { class: "lvmain" },
      h("div", { class: "lvplayer" }, h("iframe", { src: F.ytEmbed(d.vid) + "&mute=1&autoplay=1", title: "Anteprima della diretta", allow: "autoplay; encrypted-media; picture-in-picture", allowfullscreen: true })),
      h("div", { class: "lvinfo" }, h("span", { class: "lvbadge", text: "● LIVE SU JH TV" }), since,
        h("p", { class: "lvkeep", text: "Tieni aperta questa pagina durante la diretta: se la chiudi, il canale sparisce da JH TV entro 3 minuti." }),
        h("label", { class: "fld" }, "Titolo", h("div", { class: "acch", style: "gap:8px" }, titleIn, h("button", { class: "bt", type: "button", text: "Aggiorna", onclick: async () => { const t = titleIn.value.trim(); if (!t) return; try { await fs.updateDoc(liveRef(), { title: t, beat: fs.serverTimestamp() }); d.title = t; say(msg, "Titolo aggiornato.", "ok"); } catch (x) { say(msg, "Non aggiornato (" + (x.code || x.message) + ").", "err"); } } }))),
        h("div", { class: "btns" }, h("a", { class: "bt", href: L.liveHref(uid), target: "_blank", rel: "noopener", text: "Vedi come la vede il pubblico ↗" }), end), msg)),
    box));
  const chat = L.mountChat(box, { fs, db, u: uid, started: d.started, getUser: () => S.user, canMod: () => true, signIn: () => signInButton() });
  liveUi = () => { chat.stop(); clearInterval(tick); }; // cambiando scheda il segnale continua: la diretta resta in onda
  end.addEventListener("click", async () => {
    if (!confirm("Terminare la diretta? Il canale sparisce subito da JH TV. Ricordati di chiudere anche la diretta su YouTube.")) return;
    end.disabled = true;
    try { await fs.deleteDoc(liveRef()); stopBeat(); chat.stop(); clearInterval(tick); liveUi = null; liveForm(area); say(area.querySelector(".msg"), "Diretta terminata: il canale è stato tolto da JH TV.", "ok"); }
    catch (x) { end.disabled = false; say(msg, "Non riesco a terminare (" + (x.code || x.message) + ").", "err"); }
  });
}

/* ---------- Utilità ---------- */
const toLocal = (ts) => { const d = ts?.toDate?.() || new Date(); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const mmss = (s) => s ? (s >= 3600 ? Math.floor(s / 3600) + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0") : Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0") : "";
function parseDur(t) { t = String(t || "").trim(); if (!t) return 0; if (/^\d{1,4}$/.test(t)) return +t * 60; if (!/^\d{1,3}:[0-5]\d(?::[0-5]\d)?$/.test(t)) return -1; return t.split(":").map(Number).reduce((a, n) => a * 60 + n, 0); }
const HANDLE_OK = /^[a-z0-9][a-z0-9._-]{2,29}$/, normH = (v) => String(v || "").trim().toLowerCase().replace(/^@/, "");
const httpsOk = (u) => u === "" || (/^https:\/\/\S+$/.test(u) && u.length <= 2000);

/* ---------- Video ---------- */
function tabVideo(area) {
  const head = h("div", { class: "btns", style: "margin:0 0 16px" }, h("button", { class: "bt main", type: "button", text: "＋ Aggiungi un video", onclick: () => editor(area, null) }));
  if (!videos.length) return area.replaceChildren(head, h("p", { class: "empty", text: "Non hai ancora aggiunto video. Incolla il link di un tuo video YouTube: l'amministrazione lo controlla prima che vada online." }));
  const ul = h("ul", { class: "list" });
  for (const v of videos) {
    const s = videoState(v);
    const info = [h("span", { class: "badge " + BADGE[s], text: STATUS[s] }), " ", (s === "scheduled" ? "Esce il " : "Uscita ") + fmtDate(v.publishAt), " · ", (v.views || 0) + " visualizzazioni", v.duration ? " · " + mmss(v.duration) : ""];
    const note = (s === "rejected" || s === "removed" || s === "suspended") && v.modNote ? h("small", { text: "Nota dell'amministrazione: " + v.modNote }) : null;
    ul.append(h("li", { class: "row" },
      h("img", { class: "th", src: ytThumb(v.yt), alt: "", loading: "lazy" }),
      h("div", { class: "tx" }, h("b", { text: v.title }), h("small", {}, ...info), note),
      h("div", { class: "ac" },
        s === "approved" ? h("a", { class: "bt sm", href: "./canale.html?v=" + encodeURIComponent(v.id), target: "_blank", rel: "noopener", text: "Apri" }) : null,
        ["removed", "suspended"].includes(v.status) ? null : h("button", { class: "bt sm", type: "button", text: "Modifica", "aria-label": "Modifica " + v.title, onclick: () => editor(area, v) }),
        h("button", { class: "bt sm danger", type: "button", text: "Elimina", "aria-label": "Elimina " + v.title, onclick: () => del(v) }))));
  }
  area.replaceChildren(head, h("p", { class: "msg", text: "Stati: Bozza (solo tu) → In revisione (controllo dell'amministrazione) → Pubblicato o Programmato. Modificare un video pubblicato lo rimanda in revisione." }), ul);
}

async function del(v) {
  if (!confirm("Togliere «" + v.title + "» da JH TV? Il video resta sul tuo canale YouTube.")) return;
  try {
    const ref = fs.doc(db, "videos", v.id);
    for (const sub of ["likes", "comments"]) { const s = await fs.getDocs(fs.collection(ref, sub)); await Promise.all(s.docs.map(d => fs.deleteDoc(d.ref))); }
    await fs.deleteDoc(ref);
  }
  catch (e) { alert("Eliminazione non riuscita: " + (e.code || e.message)); }
}

function editor(area, v) {
  const isNew = !v;
  const link = h("input", { type: "url", inputmode: "url", maxlength: "400", placeholder: "https://youtu.be/…", value: v ? "https://youtu.be/" + v.yt : "", readonly: !isNew });
  const title = h("input", { maxlength: "120", required: true, value: v?.title || "" });
  const desc = h("textarea", { maxlength: "5000" }); desc.value = v?.description || "";
  const dur = h("input", { maxlength: "9", placeholder: "Es. 12:30", value: v?.duration ? mmss(v.duration) : "" });
  const when = h("input", { type: "datetime-local", value: toLocal(v?.publishAt) });
  const cats = h("div", { class: "cats", role: "group", "aria-label": "Categorie (da 1 a 5)" }, ...CATS.map(c => h("label", {}, h("input", { type: "checkbox", value: c, checked: v?.categories?.includes(c) || false }), c)));
  const prev = h("img", { class: "th", alt: "Miniatura del video su YouTube", src: v ? ytThumb(v.yt) : "", style: "width:100%;max-width:360px;border-radius:12px;aspect-ratio:16/9;object-fit:cover;background:#222" });
  const rights = h("input", { type: "checkbox", checked: !!v?.rightsOk });
  const msg = h("p", { class: "msg", role: "status" });
  link.addEventListener("input", () => { const id = ytId(link.value); prev.src = id ? ytThumb(id) : BLANK_IMG; say(msg, link.value && !id ? "Questo non sembra un link a un video YouTube." : "", link.value && !id ? "err" : ""); });
  const save = async (status) => {
    const chosen = [...cats.querySelectorAll("input:checked")].map(x => x.value);
    const id = isNew ? ytId(link.value) : v.yt, t = title.value.trim(), d = new Date(when.value), secs = parseDur(dur.value);
    if (!id) { link.focus(); return say(msg, "Incolla il link del video YouTube.", "err"); }
    if (!t) { title.focus(); return say(msg, "Scrivi il titolo.", "err"); }
    if (secs < 0) { dur.focus(); return say(msg, "Durata: minuti oppure mm:ss o hh:mm:ss.", "err"); }
    if (chosen.length < 1 || chosen.length > 5) return say(msg, "Scegli da 1 a 5 categorie.", "err");
    if (isNaN(d)) return say(msg, "Indica data e ora di pubblicazione.", "err");
    if (!rights.checked) { rights.focus(); return say(msg, "Conferma di avere i diritti sul video.", "err"); }
    area.querySelectorAll("button").forEach(b => b.disabled = true);
    try {
      const ref = fs.doc(db, "videos", id);
      const data = { owner: uid, yt: id, title: t, description: desc.value.trim(), categories: chosen, status, publishAt: fs.Timestamp.fromDate(d), updated: fs.serverTimestamp(), duration: secs, rightsOk: true };
      if (isNew) {
        // lo stesso video non può essere aggiunto due volte (il documento si chiama come il video)
        let taken = false; try { taken = (await fs.getDoc(ref)).exists(); } catch (e) { taken = true; }
        if (taken) throw { code: "already-exists" };
        await fs.setDoc(ref, { ...data, views: 0, created: fs.serverTimestamp() });
      } else await fs.updateDoc(ref, data);
      tabVideo(area);
    } catch (e) {
      say(msg, e.code === "already-exists" ? "Questo video è già su JH TV." : "Salvataggio non riuscito (" + (e.code || e.message) + "). Riprova.", "err");
      area.querySelectorAll("button").forEach(b => b.disabled = false);
    }
  };
  area.replaceChildren(h("section", { class: "panel", id: "vedit" },
    h("h2", { text: isNew ? "Aggiungi un video" : "Modifica «" + v.title + "»" }),
    h("div", { class: "grid2" },
      h("div", {},
        h("label", { class: "fld" }, "Link del video YouTube", h("small", { text: isNew ? "Il video deve essere tuo, pubblico o non in elenco, con l'incorporamento attivo." : "Il link non si cambia: per un altro video aggiungine uno nuovo." }), link),
        h("label", { class: "fld" }, "Titolo", title),
        h("label", { class: "fld" }, "Descrizione", desc),
        h("div", { class: "grid2", style: "gap:12px" },
          h("label", { class: "fld" }, "Durata (facoltativa)", dur),
          h("label", { class: "fld" }, "Pubblicazione", h("small", { text: "Nel futuro = programmato." }), when))),
      h("div", {},
        h("div", { class: "fld" }, "Miniatura", h("small", { text: "È quella del video su YouTube: per cambiarla, cambiala su YouTube." }), prev),
        h("div", { class: "fld" }, "Categorie", h("small", { text: "Da 1 a 5." }), cats))),
    h("div", { class: "cats", style: "margin:6px 0 0" }, h("label", {}, rights, "Il video è mio (o ho i diritti) e autorizzo JH TV a mostrarlo nell'On Demand e, se la redazione lo sceglie, in TV.")),
    msg,
    h("div", { class: "btns" },
      h("button", { class: "bt main", type: "button", text: "Invia per la pubblicazione", onclick: () => save("review") }),
      h("button", { class: "bt", type: "button", text: "Salva come bozza", onclick: () => save("draft") }),
      h("button", { class: "bt", type: "button", text: "Annulla", onclick: () => tabVideo(area) }))));
  (isNew ? link : title).focus();
}

/* ---------- Canale ---------- */
async function tabCanale(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const ref = fs.doc(db, "channels", uid);
  let c = {}; try { const s = await fs.getDoc(ref); c = s.exists() ? s.data() : {}; } catch (e) {}
  const name = h("input", { maxlength: "60", required: true, value: c.name || S.user.displayName || "" });
  const desc = h("textarea", { maxlength: "2000" }); desc.value = c.description || "";
  const info = h("textarea", { maxlength: "1000", placeholder: "Contatti, sito, social, città…" }); info.value = c.info || "";
  const hnd = h("input", { maxlength: "31", value: c.handle || "", placeholder: "ilmiocanale", autocapitalize: "off", autocomplete: "off", spellcheck: "false", "aria-describedby": "hndhelp" });
  const hndLink = h("code", { text: "jhtv.eu/@" + (c.handle || "…") });
  const copyBtn = h("button", { class: "bt sm", type: "button", text: "Copia il link", disabled: !c.handle });
  copyBtn.addEventListener("click", async () => { try { await navigator.clipboard.writeText("https://jhtv.eu/@" + c.handle); say(msg, "Link copiato: condividilo con il tuo pubblico.", "ok"); } catch (e) {} });
  hnd.addEventListener("input", () => { hndLink.textContent = "jhtv.eu/@" + (normH(hnd.value) || "…"); });
  const logoU = h("input", { type: "url", maxlength: "2000", placeholder: "https://…/logo.png", value: c.logoUrl || "" });
  const coverU = h("input", { type: "url", maxlength: "2000", placeholder: "https://…/copertina.jpg", value: c.coverUrl || "" });
  const logo = h("img", { src: c.logoUrl || "", alt: "Anteprima del logo", style: "width:96px;height:96px;border-radius:50%;object-fit:cover;background:#222;flex:none" });
  const cover = h("img", { src: c.coverUrl || "", alt: "Anteprima della copertina", style: "width:100%;aspect-ratio:4/1;object-fit:cover;border-radius:14px;background:#1c1c1c" });
  const msg = h("p", { class: "msg", role: "status" });
  const live = (inp, img) => inp.addEventListener("input", () => { const u = inp.value.trim(); img.src = /^https:\/\//.test(u) ? u : BLANK_IMG; });
  live(logoU, logo); live(coverU, cover);
  const saveBtn = h("button", { class: "bt main", type: "button", text: "Salva il canale" });
  saveBtn.addEventListener("click", async () => {
    const lu = logoU.value.trim(), cu = coverU.value.trim();
    if (!name.value.trim()) { name.focus(); return say(msg, "Scrivi il nome del canale.", "err"); }
    if (!httpsOk(lu) || !httpsOk(cu)) return say(msg, "Logo e copertina: incolla un indirizzo che inizia con https://", "err");
    const hn = normH(hnd.value), old = c.handle || "", newName = hn !== old;
    if (hn && !HANDLE_OK.test(hn)) { hnd.focus(); return say(msg, "Link: da 3 a 30 caratteri, solo lettere minuscole, numeri, punto, trattino e trattino basso.", "err"); }
    saveBtn.disabled = true;
    try {
      const data = { name: name.value.trim(), description: desc.value.trim(), info: info.value.trim(), logoUrl: lu, coverUrl: cu, handle: hn, updated: fs.serverTimestamp() };
      if (c.hidden !== undefined) data.hidden = c.hidden;
      const b = fs.writeBatch(db);
      if (newName && hn) {
        const ex = await fs.getDoc(fs.doc(db, "handles", hn));
        if (ex.exists() && ex.data().owner !== uid) { saveBtn.disabled = false; hnd.focus(); return say(msg, "Il link jhtv.eu/@" + hn + " è già usato da un altro creator: scegline un altro.", "err"); }
        if (!ex.exists()) b.set(fs.doc(db, "handles", hn), { owner: uid, updated: fs.serverTimestamp() });
      }
      if (newName && old) b.delete(fs.doc(db, "handles", old));
      b.set(ref, data);
      await b.commit();
      c = { ...c, ...data }; copyBtn.disabled = !hn; say(msg, hn ? "Canale salvato. Il tuo link: jhtv.eu/@" + hn : "Canale salvato.", "ok");
    } catch (e) { say(msg, newName && e.code === "permission-denied" ? "Questo link non è disponibile: scegline un altro." : "Salvataggio non riuscito (" + (e.code || e.message) + ").", "err"); }
    saveBtn.disabled = false;
  });
  area.replaceChildren(h("section", { class: "panel" },
    h("h2", { text: "La pagina del tuo canale" }),
    c.hidden ? h("p", { class: "msg err", text: "Il canale è stato nascosto dall'amministrazione: non è visibile al pubblico." }) : null,
    h("div", { class: "fld" }, "Copertina", cover),
    h("label", { class: "fld" }, "Indirizzo dell'immagine di copertina", h("small", { text: "Link https a un'immagine (consigliato 1600 × 400), ad esempio il banner del tuo canale YouTube." }), coverU),
    h("div", { class: "acch", style: "margin:0 0 14px;align-items:flex-end" }, logo, h("label", { class: "fld", style: "flex:1;margin:0" }, "Indirizzo del logo", h("small", { text: "Link https a un'immagine quadrata." }), logoU)),
    h("label", { class: "fld", style: "margin-top:14px" }, "Nome del canale", name),
    h("label", { class: "fld" }, "Il tuo link da condividere", h("small", { id: "hndhelp", text: "Mettilo nella bio di Instagram, TikTok e YouTube: chi lo apre arriva al tuo canale su JH TV." }), hnd, h("div", { class: "acch", style: "margin-top:6px;gap:10px" }, hndLink, copyBtn)),
    h("label", { class: "fld" }, "Descrizione", desc),
    h("label", { class: "fld" }, "Informazioni", info),
    msg, h("div", { class: "btns" }, saveBtn, h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(uid), target: "_blank", rel: "noopener", text: "Anteprima ↗" }))));
}

/* ---------- Statistiche ---------- */
async function tabStats(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Calcolo delle statistiche…" }));
  const rows = await Promise.all(videos.map(async (v) => {
    let likes = 0, comments = 0;
    try { likes = (await fs.getCountFromServer(fs.collection(db, "videos", v.id, "likes"))).data().count; } catch (e) {}
    try { comments = (await fs.getCountFromServer(fs.collection(db, "videos", v.id, "comments"))).data().count; } catch (e) {}
    return { v, likes, comments, views: v.views || 0 };
  }));
  const tot = rows.reduce((a, r) => ({ views: a.views + r.views, likes: a.likes + r.likes, comments: a.comments + r.comments }), { views: 0, likes: 0, comments: 0 });
  const pub = videos.filter(v => videoState(v) === "approved").length, max = Math.max(1, ...rows.map(r => r.views));
  const kpi = (n, l) => h("div", { class: "kpi" }, h("b", { text: n.toLocaleString("it-IT") }), h("small", { text: l }));
  const ul = h("ul", { class: "list" });
  rows.sort((a, b) => b.views - a.views).forEach(r => ul.append(h("li", { class: "row" },
    h("img", { class: "th", src: ytThumb(r.v.yt), alt: "" }),
    h("div", { class: "tx" }, h("b", { text: r.v.title }), h("small", { text: `${r.views} visualizzazioni · ${r.likes} mi piace · ${r.comments} commenti · ${STATUS[videoState(r.v)]}` }), h("div", { class: "bar" }, h("i", { style: `width:${(r.views / max * 100).toFixed(1)}%` }))))));
  area.replaceChildren(h("div", { class: "kpis" }, kpi(tot.views, "visualizzazioni"), kpi(tot.likes, "mi piace"), kpi(tot.comments, "commenti"), kpi(pub, "video pubblicati")),
    rows.length ? ul : h("p", { class: "empty", text: "Le statistiche compaiono quando pubblichi il primo video." }),
    h("p", { class: "msg", text: "Le visualizzazioni si contano una volta per sessione del browser." }));
}

/* ---------- Commenti ---------- */
function tabComments(area) {
  const pub = videos.filter(v => ["approved"].includes(v.status));
  if (!pub.length) return area.replaceChildren(h("p", { class: "empty", text: "I commenti arrivano sui video pubblicati." }));
  const sel = h("select", {}, ...pub.map(v => h("option", { value: v.id, text: v.title })));
  const list = h("ul", { class: "cmts" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "videos", sel.value, "comments"), fs.orderBy("created", "desc"), fs.limit(200)));
      if (snap.empty) return list.replaceChildren(h("li", { class: "empty", text: "Ancora nessun commento." }));
      list.replaceChildren(...snap.docs.map(d => { const c = d.data(); return h("li", { class: "cmt" + (c.hidden ? " hid" : "") },
        h("img", { src: c.photo || "", alt: "" }),
        h("div", { style: "flex:1" }, h("b", { text: c.name }), " ", h("small", { text: fmtDate(c.created) + (c.hidden ? " · nascosto" : "") }), h("p", { text: c.text }),
          h("div", { class: "btns", style: "margin-top:6px" },
            h("button", { class: "bt sm", type: "button", text: c.hidden ? "Mostra" : "Nascondi", onclick: async () => { await fs.updateDoc(d.ref, { hidden: !c.hidden }); load(); } }),
            h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: async () => { if (confirm("Eliminare il commento?")) { await fs.deleteDoc(d.ref); load(); } } })))); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: "Non riesco a caricare i commenti (" + (e.code || e.message) + ")." })); }
  };
  sel.addEventListener("change", load);
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Commenti della tua community" }), h("label", { class: "fld" }, "Video", sel), list));
  load();
}
