/* JH STUDIO · pannello dei Creator: canale, video, programmazione, statistiche, commenti. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { readVideo } = await import("./jhtv-yt.js" + new URL(import.meta.url).search);
const { enabled, onAccount, h, CATS, STATUS, videoState, fmtDate, whoBar, gate, signInButton, tabs, say, fill, plur, copyText, shareLink, ytId, ytThumb } = F;
const L = await import("./jhtv-livechat.js" + new URL(import.meta.url).search);
const BLANK_IMG = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const main = document.getElementById("main");
const BADGE = { draft: "mut", review: "warn", approved: "ok", scheduled: "cr", rejected: "bad", removed: "bad", suspended: "bad" };
let S, fs, db, uid, videos = [], loaded = false, unsubV = null, pickTab = null;
const panel = () => main.querySelector("[role=tabpanel]");
const chUrl = (c) => c && c.handle ? "https://jhtv.eu/@" + c.handle : "https://jhtv.eu/canale.html?c=" + encodeURIComponent(uid);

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
  document.body.classList.add("studio"); loaded = false; videos = [];
  main.replaceChildren(h("div", { class: "apptitle" }, h("h1", {}, "JH ", h("span", { text: "STUDIO" })), h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(uid), text: "Vedi il tuo canale ↗" })));
  const refresh = () => { const first = !loaded; loaded = true; const cur = main.querySelector('.tabs [aria-selected="true"]')?.dataset.tab;
    if ((["video", "riepilogo"].includes(cur) || (first && ["statistiche", "commenti"].includes(cur))) && !document.getElementById("vedit")) pickTab(cur); };
  unsubV = fs.onSnapshot(fs.query(fs.collection(db, "videos"), fs.where("owner", "==", uid)), (snap) => {
    videos = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updated?.toMillis?.() || 0) - (a.updated?.toMillis?.() || 0));
    refresh();
  }, (e) => { console.warn(e); refresh(); });
  pickTab = tabs(main, [["riepilogo", "Riepilogo"], ["video", "Video"], ["canale", "Canale"], ["diretta", "Diretta"], ["social", "Social"], ["statistiche", "Statistiche"], ["commenti", "Commenti"]], (id, area) => { const tb = main.querySelector(`.tabs [data-tab="${id}"]`), bar = tb?.parentNode; if (bar) bar.scrollLeft = tb.offsetLeft - bar.offsetLeft - 60; if (id !== "diretta" && liveUi) { liveUi(); liveUi = null; } ({ riepilogo: tabHome, video: tabVideo, diretta: tabLive, social: tabSocial, canale: tabCanale, statistiche: tabStats, commenti: tabComments })[id](area); });
}

const tabSocial = async (area) => (await import("./jhsocial-studio.js" + new URL(import.meta.url).search)).schedaSocial(area, S);

/* ---------- Riepilogo: cosa manca, cosa sistemare, numeri e link da condividere ---------- */
async function getCh() { try { const c = await fs.getDoc(fs.doc(db, "channels", uid)); return c.exists() ? c.data() : {}; } catch (e) { return {}; } }
const kpi = (n, l) => h("div", { class: "kpi" }, h("b", { text: n.toLocaleString("it-IT") }), h("small", { text: l }));
const newVideo = () => { pickTab("video"); editor(panel(), null); };
async function tabHome(area) {
  if (!loaded) return area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const c = await getCh();
  if (main.querySelector('.tabs [aria-selected="true"]')?.dataset.tab !== "riepilogo") return; // nel frattempo ha cambiato scheda
  const st = (x) => videos.filter(v => videoState(v) === x), views = videos.reduce((a, v) => a + (v.views || 0), 0);
  const steps = [["Scrivi la descrizione del canale", !!c.description, () => pickTab("canale")], ["Aggiungi il logo", !!c.logoUrl, () => pickTab("canale")], ["Scegli il tuo link jhtv.eu/@nome", !!c.handle, () => pickTab("canale")],
    ["Invia il primo video", videos.some(v => v.status !== "draft"), newVideo]];
  const done = steps.filter(x => x[1]).length, fix = videos.filter(v => ["rejected", "removed", "suspended"].includes(v.status)), pub = st("approved");
  const msg = h("p", { class: "msg", role: "status" }), url = chUrl(c), name = c.name || S.user.displayName || "Creator";
  const text = "Ora mi trovi anche su JH TV: tutti i miei video, gratis e senza registrazione. " + url;
  fill(area,
    h("div", { class: "sthello" }, h("div", {}, h("h2", { text: "Ciao, " + name }), h("p", { text: videos.length ? "Ecco come va il tuo canale." : "Bastano pochi minuti per andare online." })),
      h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Aggiungi un video", onclick: newVideo }), h("button", { class: "bt", type: "button", text: "Vai in diretta", onclick: () => pickTab("diretta") }))),
    done < steps.length ? h("section", { class: "stcheck" }, h("h3", { text: "Completa il canale: " + done + " di " + steps.length }), h("div", { class: "bar" }, h("i", { style: "width:" + done / steps.length * 100 + "%" })),
      h("ul", {}, ...steps.map(([t, ok, go]) => h("li", { class: ok ? "ok" : "" }, ok ? h("span", { text: t }) : h("button", { type: "button", text: t, onclick: go }))))) : null,
    fix.length ? h("section", { class: "stfix" }, h("h3", { text: fix.length === 1 ? "Un video ha bisogno di te" : fix.length + " video hanno bisogno di te" }), h("ul", { class: "list" }, ...fix.map(videoRow))) : null,
    videos.length ? h("div", { class: "kpis" }, kpi(views, views === 1 ? "visualizzazione" : "visualizzazioni"), kpi(pub.length, pub.length === 1 ? "video online" : "video online"), kpi(st("review").length, "in revisione"), kpi(st("scheduled").length, "programmati")) : null,
    h("section", { class: "stshare" }, h("h3", { text: "Porta qui il tuo pubblico" }), h("p", { text: c.handle ? "Metti questo link nella bio di Instagram, TikTok e YouTube." : "Questo è il link del tuo canale. Scegline uno corto nella scheda Canale." }), h("code", { text: url.replace("https://", "") }),
      h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Condividi", onclick: () => shareLink(name + " su JH TV", url, msg) }), h("button", { class: "bt", type: "button", text: "Copia il link", onclick: () => copyText(url, msg, "Link copiato.") }), h("button", { class: "bt", type: "button", text: "Copia un post già pronto", onclick: () => copyText(text, msg, "Testo copiato: incollalo nel tuo post.") })), msg),
    videos.length ? h("section", {}, h("div", { class: "sthd" }, h("h3", { text: "Ultimi video" }), h("button", { class: "bt sm", type: "button", text: "Tutti i video", onclick: () => pickTab("video") })), h("ul", { class: "list" }, ...videos.slice(0, 3).map(videoRow))) : null);
}

/* ---------- Diretta: il creator trasmette su YouTube Live, JH TV aggiunge il canale temporaneo e la chat ---------- */
let beatT = null, liveUi = null;
let appena = null; // la diretta appena terminata
const liveRef = () => fs.doc(db, "lives", uid);
const stopBeat = () => { clearInterval(beatT); beatT = null; window.onbeforeunload = null; };
/* se la conferma non passa, il creator lo deve sapere: dopo 3 minuti il canale sparisce */
const segnale = (ok) => { const e = main.querySelector(".lvkeep"); if (e) { e.classList.toggle("ko", !ok); e.textContent = ok ? "Tieni aperta questa pagina: se la chiudi, il canale sparisce da JH TV entro 3 minuti." : "Connessione persa. Se non torna entro 3 minuti il pubblico vedrà la diretta come terminata: controlla la rete."; } };
const startBeat = () => { stopBeat(); let via = false; beatT = setInterval(() => { via = false; const t = setTimeout(() => { if (!via) segnale(false); }, 15000); fs.updateDoc(liveRef(), { beat: fs.serverTimestamp() }).then(() => { via = true; clearTimeout(t); segnale(true); }, () => { clearTimeout(t); segnale(false); }); }, L.LIVE_BEAT);
  window.onbeforeunload = (e) => { e.preventDefault(); return ""; }; };
async function tabLive(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  let d = null; try { const s = await fs.getDoc(liveRef()); d = s.exists() ? s.data() : null; } catch (e) {}
  if (d && !L.liveOn(d)) { try { await fs.deleteDoc(liveRef()); } catch (e) {} d = null; } // una diretta lasciata a metà si chiude qui
  return d ? liveRunning(area, d) : liveForm(area);
}
const progRef = () => fs.doc(db, "programmate", uid);
const PROG_NO = "Le dirette programmate non sono ancora attive su JH TV. Puoi andare in onda subito.";
async function liveForm(area, ok) {
  let p = null; try { const x = await fs.getDoc(progRef()); p = x.exists() && L.progOn(x.data()) ? x.data() : null; } catch (e) {}
  const title = h("input", { maxlength: "120", required: true, placeholder: "Es. Dietro le quinte del nuovo video", value: p?.title || "" });
  const link = h("input", { required: true, inputmode: "url", placeholder: "https://youtube.com/live/…" }), prova = h("div", { class: "lvtry" });
  const quando = h("input", { type: "datetime-local", min: toLocal({ toDate: () => new Date() }) });
  const msg = h("p", { class: "msg", role: "status" }), go = h("button", { class: "bt main", type: "submit" });
  const linkF = h("label", { class: "fld" }, "Link della diretta YouTube", link), quandoF = h("label", { class: "fld" }, "Giorno e ora", quando);
  let dopo = false;
  const modo = (x) => { dopo = x; ora.setAttribute("aria-pressed", String(!x)); poi.setAttribute("aria-pressed", String(x)); linkF.hidden = prova.hidden = x; quandoF.hidden = !x; go.textContent = x ? "Annuncia la diretta" : "● Avvia la diretta"; say(msg, ""); };
  const ora = h("button", { type: "button", text: "Vado in onda adesso", onclick: () => modo(false) }), poi = h("button", { type: "button", text: "Annuncio una data", onclick: () => modo(true) });
  const bad = (el, t) => { el.setAttribute("aria-invalid", "true"); el.focus(); say(msg, t, "err"); };
  const form = h("form", { class: "lvnew", novalidate: true }, h("div", { class: "stchips", role: "group", "aria-label": "Quando" }, ora, poi), linkF, prova, h("label", { class: "fld" }, "Titolo della diretta", title), quandoF, h("div", { class: "btns" }, go), msg);
  form.addEventListener("input", (e) => e.target.removeAttribute("aria-invalid"));
  /* dal link: si vede subito se la diretta si può trasmettere, e il titolo si compila */
  let letto = "", mio = "";
  link.addEventListener("input", async () => {
    const v = ytId(link.value); if (v === letto) return; letto = v; prova.replaceChildren(); say(msg, ""); if (!v) return;
    const b = h("div"), t = h("p", { class: "msg", role: "status", text: "Controllo la diretta…" }); prova.append(b, t); const r = await readVideo(b, v); if (letto !== v || !prova.isConnected) return;
    if (r.err === 101 || r.err === 150) say(t, "Così il pubblico non la vedrebbe: in YouTube Studio attiva «Consenti incorporamento».", "err");
    else if (r.err === 100) say(t, "La diretta è privata o non esiste. Rendila pubblica o non in elenco.", "err");
    else if (r.err) say(t, "Non riesco a controllarla adesso. Puoi avviarla lo stesso.");
    else { say(t, "La diretta si vede: puoi andare in onda.", "ok"); if (!title.value || title.value === mio) title.value = mio = r.title.slice(0, 120); }
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const t = title.value.trim(), vid = ytId(link.value), at = +new Date(quando.value);
    if (!dopo && !vid) return bad(link, "Incolla il link di una diretta YouTube (youtube.com/live/… o youtube.com/watch?v=…).");
    if (!t) return bad(title, "Scrivi il titolo della diretta.");
    if (dopo && !(at > Date.now() + 60000)) return bad(quando, "Scegli un giorno e un'ora nel futuro.");
    if (dopo && at > Date.now() + 59 * 864e5) return bad(quando, "Puoi annunciare una diretta entro due mesi.");
    go.disabled = true; say(msg, dopo ? "Annuncio in corso…" : "Avvio…");
    const ch = await getCh(), base = { name: (ch.name || S.user.displayName || "Creator JH TV").slice(0, 80), title: t, logoUrl: ch.logoUrl || "" };
    if (dopo) { try { await fs.setDoc(progRef(), { ...base, at: fs.Timestamp.fromMillis(at) }); return liveForm(area, "Diretta annunciata: è nella pagina delle dirette e sul tuo canale."); }
      catch (x) { go.disabled = false; return say(msg, x.code === "permission-denied" ? PROG_NO : "Annuncio non riuscito (" + (x.code || x.message) + ").", "err"); } }
    try { await fs.setDoc(liveRef(), { ...base, vid, started: fs.serverTimestamp(), beat: fs.serverTimestamp() }); fs.deleteDoc(progRef()).catch(() => {}); const s = await fs.getDoc(liveRef()); liveRunning(area, s.data()); }
    catch (x) { go.disabled = false; say(msg, "Non riesco ad avviare la diretta (" + (x.code || x.message) + ").", "err"); }
  });
  const pm = h("p", { class: "msg", role: "status" });
  const fatta = appena; appena = null;
  fill(area, h("h2", { text: "Vai in diretta su JH TV" }),
    fatta ? h("section", { class: "lvnext" }, h("small", { text: "Diretta terminata" }), h("b", { text: "Falla rivedere a chi l'ha persa" }), h("p", { text: "Se la lasci su YouTube, puoi pubblicarla tra i tuoi video: compare in «Dirette da rivedere». YouTube può metterci qualche minuto a prepararla." }),
      h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Pubblica la registrazione", onclick: () => { pickTab("video"); editor(panel(), null, fatta); } }))) : null,
    p ? h("section", { class: "lvnext" }, h("small", { text: "La tua prossima diretta" }), h("b", { text: p.title }), h("p", { text: L.progWhen(p) }),
      h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Condividi l'annuncio", onclick: () => shareLink(p.title + " · in diretta su JH TV", L.liveUrl(uid), pm) }), h("a", { class: "bt", href: L.liveHref(uid), target: "_blank", rel: "noopener", text: "Vedi la pagina" }),
        h("button", { class: "bt danger", type: "button", text: "Annulla l'annuncio", onclick: async () => { if (!confirm("Togliere l'annuncio della diretta?")) return; try { await fs.deleteDoc(progRef()); liveForm(area, "Annuncio tolto."); } catch (x) { say(pm, "Non riesco a toglierlo (" + (x.code || x.message) + ").", "err"); } } })), pm) : null,
    form,
    h("details", { class: "sthelp" }, h("summary", { text: "Come funziona" }), h("p", { text: "Trasmetti sul tuo canale YouTube (da YouTube Studio, OBS o dal telefono), con la diretta pubblica o non in elenco. Qui incolli il link: il tuo canale compare in Diretta TV con la chat. Tieni aperta questa pagina finché sei in onda." })));
  modo(false); if (ok) say(msg, ok, "ok");
}
function liveRunning(area, d) {
  startBeat();
  const since = h("small", { text: "In onda da " + L.liveSince(d) });
  const tick = setInterval(() => { since.textContent = "In onda da " + L.liveSince(d); }, 30000);
  const titleIn = h("input", { maxlength: "120", value: d.title, "aria-label": "Titolo della diretta" });
  const msg = h("p", { class: "msg", role: "status" });
  const box = h("aside", { class: "lvchat", "aria-label": "Chat della diretta" });
  const end = h("button", { class: "bt danger", type: "button", text: "■ Termina la diretta" });
  area.replaceChildren(h("div", { class: "lvpage" },
    h("section", { class: "lvmain" },
      h("div", { class: "lvplayer" }, h("iframe", { src: F.ytEmbed(d.vid) + "&mute=1&autoplay=1", title: "Anteprima della diretta", allow: "autoplay; encrypted-media; picture-in-picture", allowfullscreen: true })),
      h("div", { class: "lvinfo" }, h("span", { class: "lvbadge", text: "IN DIRETTA SU JH TV" }), since,
        h("p", { class: "lvkeep", role: "status", text: "Tieni aperta questa pagina: se la chiudi, il canale sparisce da JH TV entro 3 minuti." }),
        h("label", { class: "fld" }, "Titolo", h("div", { class: "acch", style: "gap:8px" }, titleIn, h("button", { class: "bt", type: "button", text: "Aggiorna", onclick: async () => { const t = titleIn.value.trim(); if (!t) return; try { await fs.updateDoc(liveRef(), { title: t, beat: fs.serverTimestamp() }); d.title = t; say(msg, "Titolo aggiornato.", "ok"); } catch (x) { say(msg, "Non aggiornato (" + (x.code || x.message) + ").", "err"); } } }))),
        h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Condividi la diretta", onclick: () => shareLink(d.title + " · in diretta su JH TV", L.liveUrl(uid), msg) }), h("a", { class: "bt", href: L.liveHref(uid), target: "_blank", rel: "noopener", text: "Vedi come il pubblico" }), end), msg)),
    box));
  const chat = L.mountChat(box, { fs, db, u: uid, started: d.started, getUser: () => S.user, canMod: () => true, signIn: () => signInButton() });
  liveUi = () => { chat.stop(); clearInterval(tick); }; // cambiando scheda il segnale continua: la diretta resta in onda
  end.addEventListener("click", async () => {
    if (!confirm("Terminare la diretta? Il canale sparisce subito da JH TV. Ricordati di chiudere anche la diretta su YouTube.")) return;
    end.disabled = true;
    try { await fs.deleteDoc(liveRef()); stopBeat(); chat.stop(); clearInterval(tick); liveUi = null; appena = { vid: d.vid, title: d.title }; liveForm(area, "Diretta terminata: il canale è stato tolto da JH TV."); }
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
let vFilter = "", vQuery = "";
function videoRow(v) {
  const s = videoState(v), msg = h("small", { role: "status" });
  const info = [h("span", { class: "badge " + BADGE[s], text: STATUS[s] }), " ", (s === "scheduled" ? "Esce il " + fmtDate(v.publishAt) : v.publishAt?.toDate?.().toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" })), " · ", plur(v.views || 0, "visualizzazione", "visualizzazioni"), v.duration ? " · " + mmss(v.duration) : ""];
  const note = (s === "rejected" || s === "removed" || s === "suspended") && v.modNote ? h("small", { class: "stnote", text: "La redazione dice: " + v.modNote }) : null;
  return h("li", { class: "row" },
    h("img", { class: "th", src: ytThumb(v.yt), alt: "", loading: "lazy" }),
    h("div", { class: "tx" }, h("b", { text: v.title }), h("small", {}, ...info), note, msg),
    h("div", { class: "ac" },
      s === "approved" ? h("a", { class: "bt sm", href: "./canale.html?v=" + encodeURIComponent(v.id), target: "_blank", rel: "noopener", text: "Apri" }) : null,
      s === "approved" ? h("button", { class: "bt sm", type: "button", text: "Condividi", "aria-label": "Condividi " + v.title, onclick: () => shareLink(v.title, "https://jhtv.eu/canale.html?v=" + encodeURIComponent(v.id), msg) }) : null,
      ["removed", "suspended"].includes(v.status) ? null : h("button", { class: "bt sm", type: "button", text: "Modifica", "aria-label": "Modifica " + v.title, onclick: () => { if (!main.querySelector('.tabs [data-tab="video"][aria-selected="true"]')) pickTab("video"); editor(panel(), v); } }),
      h("button", { class: "bt sm danger", type: "button", text: "Elimina", "aria-label": "Elimina " + v.title, onclick: () => del(v) })));
}
function tabVideo(area) {
  if (!loaded) return area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const head = h("div", { class: "sthd" }, h("h2", { text: "I tuoi video" }), h("button", { class: "bt main", type: "button", text: "＋ Aggiungi un video", onclick: () => editor(area, null) }));
  if (!videos.length) return area.replaceChildren(head, h("div", { class: "empty stempty" }, h("img", { src: "./img/buddy/saluto.webp", alt: "" }), h("b", { text: "Pubblica il tuo primo video" }), h("p", { text: "Incolla il link YouTube: la redazione lo guarda e lo mette online. Le visualizzazioni restano sul tuo canale." })));
  const ul = h("ul", { class: "list" }), n = {}; videos.forEach(v => { const x = videoState(v); n[x] = (n[x] || 0) + 1; }); if (vFilter && !n[vFilter]) vFilter = "";
  const chips = h("div", { class: "stchips", role: "group", "aria-label": "Mostra solo" });
  const paint = () => { const q = vQuery.trim().toLowerCase(), L = videos.filter(v => (!vFilter || videoState(v) === vFilter) && (!q || v.title.toLowerCase().includes(q)));
    chips.replaceChildren(...[["", "Tutti", videos.length], ...Object.keys(STATUS).filter(k => n[k]).map(k => [k, STATUS[k], n[k]])].map(([k, l, c]) => h("button", { type: "button", "aria-pressed": String(k === vFilter), text: l + " " + c, onclick: () => { vFilter = k; paint(); } })));
    ul.replaceChildren(...(L.length ? L.map(videoRow) : [h("li", { class: "empty", text: "Nessun video con questo nome." })])); };
  const find = h("input", { type: "search", placeholder: "Cerca tra i tuoi video", "aria-label": "Cerca tra i tuoi video", value: vQuery }); find.addEventListener("input", () => { vQuery = find.value; paint(); });
  paint();
  fill(area, head, videos.length > 3 ? h("div", { class: "sttools fld" }, chips, videos.length > 6 ? find : null) : null, ul, h("details", { class: "sthelp" }, h("summary", { text: "Come funziona la pubblicazione" }), h("p", { text: "Una bozza la vedi solo tu. Quando la invii, la redazione la controlla: poi il video va online, oppure esce da solo nel giorno che hai scelto. Se modifichi un video già online, torna in revisione." })));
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

/* pre: la diretta appena finita, da pubblicare come video */
function editor(area, v, pre) {
  const isNew = !v;
  const link = h("input", { type: "url", inputmode: "url", maxlength: "400", placeholder: "https://youtu.be/…", value: v ? "https://youtu.be/" + v.yt : "", readonly: !isNew });
  const title = h("input", { maxlength: "120", required: true, value: v?.title || "" });
  const desc = h("textarea", { maxlength: "5000" }); desc.value = v?.description || "";
  const dur = h("input", { maxlength: "9", placeholder: "Es. 12:30", value: v?.duration ? mmss(v.duration) : "" });
  const future = (v?.publishAt?.toMillis?.() || 0) > Date.now();
  const when = h("input", { type: "datetime-local", value: toLocal(v?.publishAt) }), whenBox = h("label", { class: "fld", hidden: !future }, "Giorno e ora di uscita", when);
  const mode = h("select", {}, h("option", { value: "now", text: "Appena approvato", selected: !future }), h("option", { value: "later", text: "Scelgo giorno e ora", selected: future }));
  mode.addEventListener("change", () => { whenBox.hidden = mode.value !== "later"; if (!whenBox.hidden) when.focus(); });
  const cats = h("div", { class: "cats", role: "group", "aria-label": "Categorie (da 1 a 5)" }, ...CATS.map(c => h("label", {}, h("input", { type: "checkbox", value: c, checked: v?.categories?.includes(c) || false }), c)));
  const catN = h("small"), catUpd = () => { const k = cats.querySelectorAll("input:checked").length; catN.textContent = k ? k + " di 5" : "Scegline da 1 a 5."; cats.querySelectorAll("input:not(:checked)").forEach(x => { x.disabled = k >= 5; }); };
  cats.addEventListener("change", catUpd); catUpd();
  const prevImg = h("img", { alt: "Miniatura del video su YouTube", src: v ? ytThumb(v.yt) : "" }), prev = h("div", { class: "stprev" }, prevImg);
  const pvT = h("b"), pvUpd = () => { pvT.textContent = title.value.trim() || "Il titolo del video"; }; title.addEventListener("input", pvUpd); pvUpd();
  const rights = h("input", { type: "checkbox", checked: !!v?.rightsOk });
  const msg = h("p", { class: "msg", role: "status" }), chk = h("p", { class: "msg", role: "status" });
  let auto = "", vidErr = 0, lastId = v?.yt || "";
  link.addEventListener("input", () => { const id = ytId(link.value); say(chk, link.value && !id ? "Questo non sembra un link a un video YouTube." : "", link.value && !id ? "err" : ""); if (id === lastId) return; lastId = id; vidErr = 0; prevImg.src = id ? ytThumb(id) : BLANK_IMG; prev.querySelector(".pl")?.remove();
    if (!id) return; say(chk, "Leggo titolo e durata da YouTube…");
    readVideo(prev, id).then((x) => { if (lastId !== id || !prev.isConnected) return;
      if (x.err === 101 || x.err === 150 || x.err === 153) { vidErr = 1; return say(chk, "Incorporamento disattivato: su YouTube Studio attiva «Consenti incorporamento», altrimenti il video non si vede su JH TV.", "err"); }
      if (x.err === 100) { vidErr = 1; return say(chk, "Il video è privato o rimosso: rendilo pubblico o non in elenco.", "err"); }
      if (x.err) return say(chk, "Scrivi tu titolo e durata: non riesco a leggerli da YouTube.");
      if (x.title && (!title.value.trim() || title.value === auto)) { auto = title.value = x.title.slice(0, 120); pvUpd(); }
      if (x.d && !dur.value.trim()) dur.value = mmss(Math.round(x.d));
      say(chk, "Il video si può pubblicare su JH TV.", "ok"); }); });
  if (pre) { title.value = pre.title; pvUpd(); const k = cats.querySelector('input[value="Dirette"]'); if (k) k.checked = true; catUpd(); link.value = "https://youtu.be/" + pre.vid; link.dispatchEvent(new Event("input")); }
  area.addEventListener("input", (e) => e.target.removeAttribute?.("aria-invalid"));
  const bad = (el, t) => { el.setAttribute("aria-invalid", "true"); el.focus(); say(msg, t, "err"); };
  const save = async (status) => {
    const chosen = [...cats.querySelectorAll("input:checked")].map(x => x.value);
    const id = isNew ? ytId(link.value) : v.yt, t = title.value.trim(), d = mode.value === "later" ? new Date(when.value) : v && !future ? v.publishAt.toDate() : new Date(), secs = parseDur(dur.value);
    if (!id) return bad(link, "Incolla il link del video YouTube.");
    if (vidErr && status !== "draft") return bad(link, "Prima sistema il video su YouTube: qui sopra trovi cosa cambiare. Intanto puoi salvarlo come bozza.");
    if (!t) return bad(title, "Scrivi il titolo.");
    if (secs < 0) return bad(dur, "Durata: scrivi i minuti, oppure mm:ss o hh:mm:ss.");
    if (chosen.length < 1 || chosen.length > 5) { cats.querySelector("input").focus(); return say(msg, "Scegli da 1 a 5 categorie.", "err"); }
    if (isNaN(d)) return bad(when, "Indica giorno e ora di uscita.");
    if (!rights.checked) return bad(rights, "Conferma di avere i diritti sul video.");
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
  area.replaceChildren(h("section", { id: "vedit" },
    h("h2", { text: isNew ? "Aggiungi un video" : "Modifica «" + v.title + "»" }),
    v?.status === "approved" ? h("p", { class: "sttip", text: "Questo video è già approvato: se lo modifichi, torna in revisione finché la redazione non lo ricontrolla." }) : null,
    h("div", { class: "stedit" },
      h("div", {},
        h("label", { class: "fld" }, "Link del video YouTube", h("small", { text: isNew ? "Il video deve essere tuo, pubblico o non in elenco." : "Il link non si cambia: per un altro video aggiungine uno nuovo." }), link), chk,
        h("label", { class: "fld" }, "Titolo", title),
        h("label", { class: "fld" }, "Descrizione", h("small", { text: "Di cosa parla e chi c'è: aiuta le persone a trovarlo." }), desc),
        h("div", { class: "fld" }, h("span", {}, "Categorie ", catN), cats),
        h("div", { class: "grid2", style: "gap:12px" }, h("label", { class: "fld" }, "Quando esce", mode), h("label", { class: "fld" }, "Durata (facoltativa)", dur)), whenBox,
        h("div", { class: "cats strights" }, h("label", {}, rights, "Il video è mio (o ho i diritti) e autorizzo JH TV a mostrarlo nell'On Demand e, se la redazione lo sceglie, in TV."))),
      h("aside", {}, h("small", { text: "Così appare su JH TV" }), prev, pvT, h("p", { class: "msg", text: "La miniatura è quella di YouTube: per cambiarla, cambiala lì." }))),
    msg,
    h("div", { class: "btns stbar" },
      h("button", { class: "bt main", type: "button", text: "Invia per la pubblicazione", onclick: () => save("review") }),
      h("button", { class: "bt", type: "button", text: "Salva come bozza", onclick: () => save("draft") }),
      h("button", { class: "bt", type: "button", text: "Annulla", onclick: () => tabVideo(area) }))));
  window.scrollTo(0, 0);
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
  const logo = h("img", { class: "lg", src: c.logoUrl || "", alt: "Anteprima del logo" });
  const cover = h("img", { class: "cv", src: c.coverUrl || "", alt: "Anteprima della copertina" });
  const msg = h("p", { class: "msg", role: "status" });
  const pvN = h("b"), pvD = h("small"), pv = () => { pvN.textContent = name.value.trim() || "Nome del canale"; pvD.textContent = desc.value.trim().slice(0, 140) || "Qui si legge la descrizione."; }; name.addEventListener("input", pv); desc.addEventListener("input", pv); pv();
  const gPhoto = /^https:\/\//.test(S.user.photoURL || "") ? h("button", { class: "bt sm", type: "button", text: "Usa la foto del mio account Google", onclick: () => { logoU.value = S.user.photoURL; logoU.dispatchEvent(new Event("input")); } }) : null;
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
  fill(area, h("h2", { text: "La pagina del tuo canale" }),
    c.hidden ? h("p", { class: "msg err", text: "Il canale è stato nascosto dall'amministrazione: non è visibile al pubblico." }) : null,
    h("div", { class: "stedit" },
      h("div", {},
        h("label", { class: "fld" }, "Nome del canale", name),
        h("label", { class: "fld" }, "Il tuo link da condividere", h("small", { id: "hndhelp", text: "Mettilo nella bio di Instagram, TikTok e YouTube." }), hnd, h("div", { class: "sthnd" }, hndLink, copyBtn)),
        h("label", { class: "fld" }, "Descrizione", desc),
        h("label", { class: "fld" }, "Informazioni", h("small", { text: "Contatti, sito e social: i link diventano cliccabili." }), info),
        h("label", { class: "fld" }, "Indirizzo del logo", h("small", { text: "Link https a un'immagine quadrata." }), logoU), gPhoto,
        h("label", { class: "fld", style: "margin-top:16px" }, "Indirizzo dell'immagine di copertina", h("small", { text: "Link https a un'immagine larga, meglio 1600 × 400." }), coverU)),
      h("aside", { class: "stchan" }, h("small", { text: "Anteprima" }), cover, logo, pvN, pvD)),
    msg, h("div", { class: "btns stbar" }, saveBtn, h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(uid), target: "_blank", rel: "noopener", text: "Apri la pagina ↗" })));
}

/* ---------- Statistiche ---------- */
async function tabStats(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Calcolo delle statistiche…" })); if (!loaded) return;
  const rows = await Promise.all(videos.map(async (v) => {
    let likes = 0, comments = 0;
    try { likes = (await fs.getCountFromServer(fs.collection(db, "videos", v.id, "likes"))).data().count; } catch (e) {}
    try { comments = (await fs.getCountFromServer(fs.collection(db, "videos", v.id, "comments"))).data().count; } catch (e) {}
    return { v, likes, comments, views: v.views || 0 };
  }));
  const tot = rows.reduce((a, r) => ({ views: a.views + r.views, likes: a.likes + r.likes, comments: a.comments + r.comments }), { views: 0, likes: 0, comments: 0 });
  const pub = videos.filter(v => videoState(v) === "approved").length, max = Math.max(1, ...rows.map(r => r.views));
  const ul = h("ul", { class: "list" });
  rows.sort((a, b) => b.views - a.views).forEach(r => ul.append(h("li", { class: "row" },
    h("img", { class: "th", src: ytThumb(r.v.yt), alt: "" }),
    h("div", { class: "tx" }, h("b", { text: r.v.title }), h("small", { text: `${plur(r.views, "visualizzazione", "visualizzazioni")} · ${r.likes} mi piace · ${plur(r.comments, "commento", "commenti")} · ${STATUS[videoState(r.v)]}` }), h("div", { class: "bar" }, h("i", { style: `width:${(r.views / max * 100).toFixed(1)}%` }))))));
  const liked = rows.filter(r => r.views >= 5).sort((a, b) => b.likes / b.views - a.likes / a.views)[0];
  fill(area, h("h2", { text: "Statistiche" }), h("div", { class: "kpis" }, kpi(tot.views, "visualizzazioni"), kpi(tot.likes, "mi piace"), kpi(tot.comments, "commenti"), kpi(pub, "video online")),
    liked && liked.likes ? h("p", { class: "sttip" }, "Il più apprezzato è ", h("b", { text: liked.v.title }), `: piace a ${Math.min(100, Math.round(liked.likes / liked.views * 100))} spettatori su 100. Vale la pena farne un altro così.`) : null,
    rows.length ? ul : h("p", { class: "empty", text: "Le statistiche compaiono quando pubblichi il primo video." }),
    h("p", { class: "msg", text: "Le visualizzazioni si contano una volta per sessione del browser." }));
}

/* ---------- Commenti ---------- */
function tabComments(area) {
  if (!loaded) return area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const pub = videos.filter(v => ["approved"].includes(v.status));
  if (!pub.length) return area.replaceChildren(h("p", { class: "empty", text: "I commenti arrivano sui video pubblicati." }));
  const sel = h("select", {}, pub.length > 1 ? h("option", { value: "", text: "Tutti i video" }) : null, ...pub.map(v => h("option", { value: v.id, text: v.title })));
  const list = h("ul", { class: "cmts" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      // «Tutti i video»: gli ultimi 30 commenti di ognuno dei 25 video più recenti, dal più nuovo
      const from = sel.value ? pub.filter(v => v.id === sel.value) : pub.slice(0, 25);
      const all = (await Promise.all(from.map(async v => (await fs.getDocs(fs.query(fs.collection(db, "videos", v.id, "comments"), fs.orderBy("created", "desc"), fs.limit(sel.value ? 200 : 30)))).docs.map(d => ({ d, v }))))).flat()
        .sort((a, b) => (b.d.data().created?.toMillis?.() || 0) - (a.d.data().created?.toMillis?.() || 0));
      if (!all.length) return list.replaceChildren(h("li", { class: "empty", text: "Ancora nessun commento." }));
      list.replaceChildren(...all.map(({ d, v }) => { const c = d.data(); return h("li", { class: "cmt" + (c.hidden ? " hid" : "") },
        h("img", { src: c.photo || "", alt: "" }),
        h("div", { style: "flex:1" }, h("b", { text: c.name }), " ", h("small", { text: fmtDate(c.created) + (c.hidden ? " · nascosto" : "") + (sel.value ? "" : " · su «" + v.title + "»") }), h("p", { text: c.text }),
          h("div", { class: "btns", style: "margin-top:6px" },
            h("button", { class: "bt sm", type: "button", text: c.hidden ? "Mostra" : "Nascondi", onclick: async () => { await fs.updateDoc(d.ref, { hidden: !c.hidden }); load(); } }),
            h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: async () => { if (confirm("Eliminare il commento?")) { await fs.deleteDoc(d.ref); load(); } } })))); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: "Non riesco a caricare i commenti (" + (e.code || e.message) + ")." })); }
  };
  sel.addEventListener("change", load);
  area.replaceChildren(h("h2", { text: "Commenti della tua community" }), h("label", { class: "fld stsel" }, "Mostra", sel), list);
  load();
}
