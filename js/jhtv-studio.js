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
  main.replaceChildren(h("h1", { class: "sr", text: "JH STUDIO" }));
  document.getElementById("who").prepend(h("a", { class: "bt sm", href: "./canale.html?c=" + encodeURIComponent(uid), text: "Vedi il canale ↗" }));
  const refresh = () => { const first = !loaded; loaded = true; const cur = main.querySelector('.tabs [aria-selected="true"]')?.dataset.tab;
    if ((["video", "riepilogo"].includes(cur) || (first && ["statistiche", "commenti", "canale"].includes(cur))) && !document.getElementById("vedit")) pickTab(cur); };
  unsubV = fs.onSnapshot(fs.query(fs.collection(db, "videos"), fs.where("owner", "==", uid)), (snap) => {
    videos = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updated?.toMillis?.() || 0) - (a.updated?.toMillis?.() || 0));
    refresh();
  }, (e) => { console.warn(e); refresh(); });
  pickTab = tabs(main, [["riepilogo", "Riepilogo"], ["video", "Video"], ["diretta", "Diretta"], ["commenti", "Commenti"], ["canale", "Canale"], ["statistiche", "Statistiche"], ["social", "Social"]], (id, area) => { if (id !== "diretta" && liveUi) { liveUi(); liveUi = null; } ({ riepilogo: tabHome, video: tabVideo, diretta: tabLive, social: tabSocial, canale: tabCanale, statistiche: tabStats, commenti: tabComments })[id](area); });
  /* telefono: quattro schede sempre in basso, le altre dietro «Altro» */
  const bar = main.querySelector(".tabs"), piu = h("button", { class: "stmore", type: "button", "aria-expanded": "false", text: "Altro", onclick: () => apri(!document.body.classList.contains("stpiu")) });
  const apri = (x) => { document.body.classList.toggle("stpiu", x); piu.setAttribute("aria-expanded", String(x)); };
  bar.querySelectorAll("button").forEach((b) => b.insertAdjacentHTML("afterbegin", icona(b.dataset.tab))); piu.insertAdjacentHTML("afterbegin", icona("altro")); bar.after(piu);
  main.onclick = (e) => { if (!piu.contains(e.target)) apri(false); };
  main.onkeydown = (e) => { if (e.key === "Escape" && document.body.classList.contains("stpiu")) { apri(false); piu.focus(); } };
}
const ICONE = { riepilogo: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", video: "M3 6h18v12H3zM10 9.5v5l4.5-2.5z", diretta: "M12 10a2 2 0 100 4 2 2 0 000-4zM7.5 7.5a6.4 6.4 0 000 9M16.5 7.5a6.4 6.4 0 010 9M4.5 4.5a10.6 10.6 0 000 15M19.5 4.5a10.6 10.6 0 010 15", commenti: "M4 5h16v11H11l-4 4v-4H4z", canale: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 20c.6-3.6 3.700-5 8-5s7.400 1.400 8 5", social: "M6 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM17 4a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM17 15a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM8.200 10.800l6.600-3.300M8.200 13.200l6.600 3.300", statistiche: "M5 20v-7M12 20V4M19 20v-11", altro: "M5 12h.01M12 12h.01M19 12h.01" };
const icona = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"${k === "altro" ? ' stroke-width="3.500"' : ""}><path d="${ICONE[k]}"/></svg>`;

const tabSocial = async (area) => (await import("./jhsocial-studio.js" + new URL(import.meta.url).search)).schedaSocial(area, S);

/* ---------- Riepilogo: cosa manca, cosa sistemare, numeri e link da condividere ---------- */
async function getCh() { try { const c = await fs.getDoc(fs.doc(db, "channels", uid)); return c.exists() ? c.data() : {}; } catch (e) { return {}; } }
const kpi = (n, l, su) => h("div", { class: "kpi" }, h("b", { text: n.toLocaleString("it-IT") }), h("small", { text: l }), su ? h("em", { text: "+" + su.toLocaleString("it-IT") + " dall'ultima visita" }) : null);
/* visualizzazioni in più dall'ultima visita, su questo dispositivo: una visita finisce dopo 6 ore */
function crescita(views) {
  const k = "jh_st_visita_" + uid, ora = Date.now(); let p = null; try { p = JSON.parse(localStorage.getItem(k)); } catch (e) {}
  if (!p) p = { base: views }; else if (ora - p.t > 6 * 36e5) p = { base: p.cur };
  try { localStorage.setItem(k, JSON.stringify({ base: p.base, cur: views, t: ora })); } catch (e) {}
  return Math.max(0, views - p.base);
}
const newVideo = () => { pickTab("video"); editor(panel(), null); };
async function tabHome(area) {
  if (!loaded) return area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const c = await getCh();
  if (main.querySelector('.tabs [aria-selected="true"]')?.dataset.tab !== "riepilogo") return; // nel frattempo ha cambiato scheda
  const st = (x) => videos.filter(v => videoState(v) === x), views = videos.reduce((a, v) => a + (v.views || 0), 0);
  const steps = [["Scrivi la descrizione del canale", !!c.description, () => pickTab("canale")], ["Aggiungi il logo", !!c.logoUrl, () => pickTab("canale")], ["Scegli il tuo link jhtv.eu/@nome", !!c.handle, () => pickTab("canale")],
    ["Invia il primo video", videos.some(v => v.status !== "draft"), newVideo]];
  const done = steps.filter(x => x[1]).length, fix = videos.filter(v => ["rejected", "removed", "suspended"].includes(v.status)), pub = st("approved");
  const pross = st("scheduled").sort((a, b) => a.publishAt - b.publishAt)[0], risp = h("section", { class: "stcomm", hidden: true });
  const msg = h("p", { class: "msg", role: "status" }), url = chUrl(c), name = c.name || S.user.displayName || "Creator";
  const text = "Ora mi trovi anche su JH TV: tutti i miei video, gratis e senza registrazione. " + url;
  fill(area,
    h("div", { class: "sthello" }, h("div", {}, h("h2", { text: "Ciao, " + name }), h("p", { text: pross ? "Prossima uscita: «" + pross.title + "», " + fmtDate(pross.publishAt) + "." : videos.length ? "Ecco come va il tuo canale." : "Bastano pochi minuti per andare online." })),
      h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Aggiungi un video", onclick: newVideo }), h("button", { class: "bt", type: "button", text: "Vai in diretta", onclick: () => pickTab("diretta") }))),
    done < steps.length ? h("section", { class: "stcheck" }, h("h3", { text: "Completa il canale: " + done + " di " + steps.length }), h("div", { class: "bar" }, h("i", { style: "width:" + done / steps.length * 100 + "%" })),
      h("ul", {}, ...steps.filter((x) => !x[1]).map(([t, , go]) => h("li", {}, h("button", { type: "button", text: t, onclick: go }))))) : null,
    fix.length ? h("section", { class: "stfix" }, h("h3", { text: fix.length === 1 ? "Un video ha bisogno di te" : fix.length + " video hanno bisogno di te" }), h("ul", { class: "list" }, ...fix.map(videoRow))) : null,
    videos.length ? h("div", { class: "kpis" }, kpi(views, views === 1 ? "visualizzazione" : "visualizzazioni", crescita(views)), kpi(pub.length, pub.length === 1 ? "video online" : "video online"), kpi(st("review").length, "in revisione"), kpi(st("scheduled").length, "programmati")) : null,
    risp,
    h("section", { class: "stshare" }, h("h3", { text: "Porta qui il tuo pubblico" }), h("p", { text: c.handle ? "Metti questo link nella bio di Instagram, TikTok e YouTube." : "Questo è il link del tuo canale. Scegline uno corto nella scheda Canale." }), h("code", { text: url.replace("https://", "") }),
      h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: "Condividi", onclick: () => shareLink(name + " su JH TV", url, msg) }), h("button", { class: "bt", type: "button", text: "Copia il link", onclick: () => copyText(url, msg, "Link copiato.") }), h("button", { class: "bt", type: "button", text: "Copia un post già pronto", onclick: () => copyText(text, msg, "Testo copiato: incollalo nel tuo post.") })), msg),
    videos.length ? h("section", {}, h("div", { class: "sthd" }, h("h3", { text: "Ultimi video" }), h("button", { class: "bt sm", type: "button", text: "Tutti i video", onclick: () => pickTab("video") })), h("ul", { class: "list" }, ...videos.slice(0, 3).map(videoRow))) : null);
  try { // i commenti arrivano dopo: il riepilogo non li aspetta
    const D = (await leggiCommenti(pub.slice(0, 10), 20)).filter((x) => x.da); if (!D.length || !risp.isConnected) return;
    fill(risp, h("div", { class: "sthd" }, h("h3", { text: D.length === 1 ? "Un commento aspetta la tua risposta" : D.length + " commenti aspettano la tua risposta" }), D.length > 2 ? h("button", { class: "bt sm", type: "button", text: "Tutti i commenti", onclick: () => pickTab("commenti") }) : null), h("ul", { class: "cmts" }, ...D.slice(0, 2).map((x) => commento(x, () => tabHome(area)))));
    risp.hidden = false;
  } catch (e) { console.warn(e); }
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
let esito = ["", 0]; // resta visibile anche se l'elenco si ridisegna
let vFilter = "", vQuery = "", vOrd = "";
/* un solo menu aperto; si chiude toccando fuori, scegliendo o con Esc */
document.addEventListener("click", (e) => document.querySelectorAll(".stmenu[open]").forEach((d) => { if (!d.querySelector("summary").contains(e.target)) d.open = false; }));
document.addEventListener("keydown", (e) => { const d = e.key === "Escape" && document.querySelector(".stmenu[open]"); if (d) { d.open = false; d.querySelector("summary").focus(); } });
document.addEventListener("toggle", (e) => { if (e.target.matches?.(".stmenu[open]")) e.target.lastChild.scrollIntoView({ block: "nearest" }); }, true);
function videoRow(v) {
  const s = videoState(v), msg = h("small", { role: "status" });
  const info = [h("span", { class: "badge " + BADGE[s], text: STATUS[s] }), " ", (s === "scheduled" ? "Esce il " + fmtDate(v.publishAt) : v.publishAt?.toDate?.().toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" })), " · ", plur(v.views || 0, "visualizzazione", "visualizzazioni"), v.duration ? " · " + mmss(v.duration) : ""];
  const note = (s === "rejected" || s === "removed" || s === "suspended") && v.modNote ? h("small", { class: "stnote", text: "La redazione dice: " + v.modNote }) : null;
  const condividi = (cl) => h("button", { class: cl, type: "button", text: "Condividi", "aria-label": "Condividi " + v.title, onclick: () => shareLink(v.title, "https://jhtv.eu/canale.html?v=" + encodeURIComponent(v.id), msg) });
  const cambia = ["removed", "suspended"].includes(v.status) ? null : (cl) => h("button", { class: cl, type: "button", text: "Modifica", "aria-label": "Modifica " + v.title, onclick: () => { if (!main.querySelector('.tabs [data-tab="video"][aria-selected="true"]')) pickTab("video"); editor(panel(), v); } });
  return h("li", { class: "row" },
    h("img", { class: "th", src: ytThumb(v.yt), alt: "", loading: "lazy" }),
    h("div", { class: "tx" }, h("b", { text: v.title }), h("small", {}, ...info), note, msg),
    h("div", { class: "ac" }, s === "approved" ? condividi("bt sm prim") : cambia ? cambia("bt sm prim") : null,
      h("details", { class: "stmenu" }, h("summary", { class: "bt sm", "aria-label": "Altre azioni: " + v.title, text: "⋯" }), h("div", {},
        s === "approved" ? h("a", { href: "./canale.html?v=" + encodeURIComponent(v.id), target: "_blank", rel: "noopener", text: "Apri su JH TV" }) : null,
        s === "approved" ? condividi() : null, cambia ? cambia() : null,
        h("button", { class: "danger", type: "button", text: "Elimina", "aria-label": "Elimina " + v.title, onclick: () => del(v) })))));
}
function tabVideo(area) {
  if (!loaded) return area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const head = h("div", { class: "sthd" }, h("h2", { text: "I tuoi video" }), h("div", { class: "btns" }, h("button", { class: "bt", type: "button", text: "Aggiungine tanti", onclick: () => insieme(area) }), h("button", { class: "bt main", type: "button", text: "＋ Aggiungi un video", onclick: () => editor(area, null) })));
  if (!videos.length) return area.replaceChildren(head, h("div", { class: "empty stempty" }, h("img", { src: "./img/buddy/saluto.webp", alt: "" }), h("b", { text: "Pubblica il tuo primo video" }), h("p", { text: "Incolla il link YouTube: la redazione lo guarda e lo mette online. Le visualizzazioni restano sul tuo canale." })));
  const ul = h("ul", { class: "list" }), n = {}; videos.forEach(v => { const x = videoState(v); n[x] = (n[x] || 0) + 1; }); if (vFilter && !n[vFilter]) vFilter = "";
  const chips = h("div", { class: "stchips", role: "group", "aria-label": "Mostra solo" });
  const paint = () => { const q = vQuery.trim().toLowerCase(), L = videos.filter(v => (!vFilter || videoState(v) === vFilter) && (!q || v.title.toLowerCase().includes(q)));
    if (vOrd) L.sort((a, b) => vOrd === "visti" ? (b.views || 0) - (a.views || 0) : a.title.localeCompare(b.title, "it"));
    chips.replaceChildren(...[["", "Tutti", videos.length], ...Object.keys(STATUS).filter(k => n[k]).map(k => [k, STATUS[k], n[k]])].map(([k, l, c]) => h("button", { type: "button", "aria-pressed": String(k === vFilter), text: l + " " + c, onclick: () => { vFilter = k; paint(); } })));
    ul.replaceChildren(...(L.length ? L.map(videoRow) : [h("li", { class: "empty", text: "Nessun video con questo nome." })])); };
  const find = h("input", { type: "search", placeholder: "Cerca tra i tuoi video", "aria-label": "Cerca tra i tuoi video", value: vQuery }); find.addEventListener("input", () => { vQuery = find.value; paint(); });
  const ord = h("select", { "aria-label": "Ordina i video" }, ...[["", "Recenti"], ["visti", "Più visti"], ["titolo", "Titolo A–Z"]].map(([k, t]) => h("option", { value: k, text: t, selected: k === vOrd }))); ord.addEventListener("change", () => { vOrd = ord.value; paint(); });
  paint();
  fill(area, head, Date.now() < esito[1] ? h("p", { class: "msg ok stesito", role: "status", text: esito[0] }) : null, videos.length > 3 ? h("div", { class: "sttools fld" }, chips, h("div", { class: "stcerca" }, videos.length > 6 ? find : null, ord)) : null, ul, h("details", { class: "sthelp" }, h("summary", { text: "Come funziona la pubblicazione" }), h("p", { text: "Una bozza la vedi solo tu. Quando la invii, la redazione la controlla: poi il video va online, oppure esce da solo nel giorno che hai scelto. Se modifichi un video già online, torna in revisione." })));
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

/* Categorie, da 1 a 5: le usano il modulo di un video e quello di tanti insieme */
function scegliCat(scelte = []) {
  const el = h("div", { class: "cats", role: "group", "aria-label": "Categorie (da 1 a 5)" }, ...CATS.map(c => h("label", {}, h("input", { type: "checkbox", value: c, checked: scelte.includes(c) }), c))), n = h("small");
  const upd = () => { const k = el.querySelectorAll("input:checked").length; n.textContent = k ? k + " di 5" : "Scegline da 1 a 5."; el.querySelectorAll("input:not(:checked)").forEach(x => { x.disabled = k >= 5; }); };
  el.addEventListener("change", upd); upd();
  return { el, n, upd, lista: () => [...el.querySelectorAll("input:checked")].map(x => x.value) };
}
const DIRITTI = "autorizzo JH TV a mostrarlo nell'On Demand e, se la redazione lo sceglie, in TV.";
const esiste = async (ref) => { try { return (await fs.getDoc(ref)).exists(); } catch (e) { return true; } }; // un video di altri non ancora pubblicato non si può leggere: esiste
const NO_YT = { 100: "Privato o rimosso: su YouTube rendilo pubblico o non in elenco.", 101: "Su YouTube Studio attiva «Consenti incorporamento».", 150: "Su YouTube Studio attiva «Consenti incorporamento».", 153: "Su YouTube Studio attiva «Consenti incorporamento»." };

/* ---------- Tanti video insieme: si incollano i link, categorie e diritti valgono per tutti, le uscite si distribuiscono da sole ---------- */
const MAXV = 20;
function insieme(area) {
  const righe = new Map(), ul = h("ul", { class: "list stmolti" }), C = scegliCat(), rights = h("input", { type: "checkbox" }), msg = h("p", { class: "msg", role: "status" });
  const testo = h("textarea", { placeholder: "https://youtu.be/…\nhttps://youtu.be/…", spellcheck: "false" }), avviso = h("p", { class: "msg", role: "status" });
  const ritmo = h("select", {}, h("option", { value: "0", text: "Appena approvati" }), h("option", { value: "1", text: "Uno al giorno" }), h("option", { value: "7", text: "Uno alla settimana" }));
  const dal = new Date(Date.now() + 864e5); dal.setHours(18, 0, 0, 0);
  const primo = h("input", { type: "datetime-local", value: toLocal({ toDate: () => dal }) }), primoF = h("label", { class: "fld", hidden: true }, "Prima uscita", primo);
  const invia = h("button", { class: "bt main", type: "button", onclick: () => manda() });
  const uscita = (i) => { const d = +ritmo.value ? new Date(primo.value) : new Date(); d.setDate(d.getDate() + i * +ritmo.value); return d; };
  const buone = () => [...righe.values()].filter((r) => !r.no);
  const conta = () => { const B = buone(); primoF.hidden = !+ritmo.value; invia.textContent = B.length > 1 ? "Invia " + B.length + " video" : "Invia il video"; invia.disabled = !B.length;
    B.forEach((r, i) => { const d = uscita(i); r.quando.textContent = +ritmo.value && !isNaN(d) ? "Esce " + d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }) + " alle " + d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) : ""; }); };
  const ferma = (r, t) => { r.no = true; r.quando.textContent = ""; say(r.stato, t, "err"); conta(); };
  /* una lettura alla volta: ogni video apre un player di YouTube */
  let legge = false;
  const leggi = async () => { if (legge) return; legge = true;
    for (let r; (r = [...righe.values()].find((x) => !x.letto && !x.no)) && ul.isConnected;) { r.letto = true; say(r.stato, "Leggo titolo e durata…"); const x = await readVideo(r.box, r.id); r.box.querySelector(".pl")?.remove(); if (!righe.has(r.id)) continue;
      if (NO_YT[x.err]) { ferma(r, NO_YT[x.err]); continue; }
      if (x.title && !r.titolo.value.trim()) r.titolo.value = x.title.slice(0, 120); if (x.d) r.dur = Math.round(x.d); say(r.stato, x.err ? "Scrivi tu il titolo: non riesco a leggerlo." : ""); }
    legge = false; };
  const riga = (id) => { const box = h("div", { class: "stprev" }, h("img", { src: ytThumb(id), alt: "" })), titolo = h("input", { maxlength: "120", "aria-label": "Titolo del video", placeholder: "Titolo" }), stato = h("p", { class: "msg", role: "status" }), quando = h("small");
    const r = { id, box, titolo, stato, quando, dur: 0 }; r.li = h("li", { class: "row" }, box, h("div", { class: "tx fld" }, titolo, quando, stato), h("button", { class: "bt sm", type: "button", text: "Togli", "aria-label": "Togli questo video", onclick: () => { righe.delete(id); r.li.remove(); conta(); } })); return r; };
  testo.addEventListener("input", () => { const pezzi = testo.value.split(/[\s,]+/).filter(Boolean), resto = []; let pieno = false;
    for (const p of pezzi) { const id = ytId(p); if (!id) { resto.push(p); continue; } if (righe.has(id)) continue; if (righe.size >= MAXV) { pieno = true; resto.push(p); continue; }
      const r = riga(id); righe.set(id, r); ul.append(r.li); if (videos.some((v) => v.id === id)) ferma(r, "È già tra i tuoi video."); }
    if (resto.length < pezzi.length) testo.value = resto.join("\n"); // i link riconosciuti passano nell'elenco
    say(avviso, pieno ? "Al massimo " + MAXV + " alla volta: manda questi, poi aggiungi gli altri." : resto.length && resto.length < pezzi.length ? "Non riconosco quello che è rimasto nel riquadro: controlla il link." : ""); conta(); leggi(); });
  ritmo.addEventListener("change", conta); primo.addEventListener("input", conta);
  const manda = async () => {
    const B = buone(), cat = C.lista(), bad = (el, t) => { el.setAttribute("aria-invalid", "true"); el.focus(); say(msg, t, "err"); };
    const vuoto = B.find((r) => !r.titolo.value.trim()); if (vuoto) return bad(vuoto.titolo, "Manca un titolo.");
    if (!cat.length) { C.el.querySelector("input").focus(); return say(msg, "Scegli da 1 a 5 categorie: valgono per tutti.", "err"); }
    if (+ritmo.value && !(uscita(0) > Date.now())) return bad(primo, "La prima uscita deve essere nel futuro.");
    if (!rights.checked) return bad(rights, "Conferma di avere i diritti sui video.");
    const tasti = [...area.querySelectorAll("button, input, select, textarea")].filter((b) => !b.disabled); tasti.forEach((b) => { b.disabled = true; }); let ok = 0;
    const date = B.map((_, i) => uscita(i)); // decise prima: un video saltato non sposta gli altri
    for (const [i, r] of B.entries()) { say(msg, "Invio " + (i + 1) + " di " + B.length + "…"); const ref = fs.doc(db, "videos", r.id);
      try { if (await esiste(ref)) { ferma(r, "Questo video è già su JH TV."); continue; }
        await fs.setDoc(ref, { owner: uid, yt: r.id, title: r.titolo.value.trim(), description: "", categories: cat, status: "review", publishAt: fs.Timestamp.fromDate(date[i]), updated: fs.serverTimestamp(), duration: r.dur, rightsOk: true, views: 0, created: fs.serverTimestamp() });
        ok++; righe.delete(r.id); r.li.remove(); }
      catch (e) { say(r.stato, "Non inviato (" + (e.code || e.message) + "). Riprova.", "err"); } }
    tasti.forEach((b) => { b.disabled = false; }); C.upd(); conta();
    if (!righe.size) { esito = [ok === 1 ? "Video inviato: la redazione lo controlla." : ok + " video inviati: la redazione li controlla.", Date.now() + 20000]; return tabVideo(area); }
    say(msg, (ok ? plur(ok, "video inviato", "video inviati") + ". " : "") + "Quelli rimasti nell'elenco non sono partiti: leggi il motivo accanto.", "err");
  };
  area.addEventListener("input", (e) => e.target.removeAttribute?.("aria-invalid"));
  fill(area, h("section", { id: "vedit", class: "stins" }, h("h2", { text: "Aggiungi tanti video insieme" }),
    h("label", { class: "fld" }, "Link dei video YouTube", h("small", { text: "Incollali tutti, anche uno di seguito all'altro. Fino a " + MAXV + " alla volta." }), testo), avviso, ul,
    h("div", { class: "fld" }, h("span", {}, "Categorie, uguali per tutti ", C.n), C.el),
    h("div", { class: "grid2", style: "gap:12px" }, h("label", { class: "fld" }, "Quando escono", ritmo), primoF),
    h("div", { class: "cats strights" }, h("label", {}, rights, "I video sono miei (o ho i diritti) e " + DIRITTI.replace("mostrarlo", "mostrarli").replace("lo sceglie", "li sceglie"))), msg,
    h("div", { class: "btns stbar" }, invia, h("button", { class: "bt", type: "button", text: "Annulla", onclick: () => tabVideo(area) }))));
  conta(); window.scrollTo(0, 0); testo.focus();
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
  const C = scegliCat(v?.categories), cats = C.el, catN = C.n, catUpd = C.upd;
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
  /* un video nuovo non si perde cambiando scheda o chiudendo la pagina: resta su questo dispositivo finché non lo invii o annulli */
  const KB = "jh_st_nuovo_" + uid, scorda = () => { if (isNew) { try { localStorage.removeItem(KB); } catch (e) {} } }, ripreso = h("p", { class: "sttip", hidden: true, text: "Abbiamo ritrovato il video che stavi preparando." });
  const tieni = () => { try { localStorage.setItem(KB, JSON.stringify({ link: link.value, title: title.value, desc: desc.value, cats: C.lista() })); } catch (e) {} };
  if (isNew && !pre) { let b = null; try { b = JSON.parse(localStorage.getItem(KB)); } catch (e) {}
    if (b && (b.link || b.title || b.desc)) { ripreso.hidden = false; title.value = b.title || ""; pvUpd(); desc.value = b.desc || ""; cats.querySelectorAll("input").forEach((x) => { x.checked = !!b.cats?.includes(x.value); }); catUpd(); link.value = b.link || ""; setTimeout(() => link.dispatchEvent(new Event("input"))); } }
  area.addEventListener("input", (e) => e.target.removeAttribute?.("aria-invalid"));
  const bad = (el, t) => { el.setAttribute("aria-invalid", "true"); el.focus(); say(msg, t, "err"); };
  const save = async (status) => {
    const chosen = C.lista();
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
        if (await esiste(ref)) throw { code: "already-exists" };
        await fs.setDoc(ref, { ...data, views: 0, created: fs.serverTimestamp() });
      } else await fs.updateDoc(ref, data);
      scorda(); tabVideo(area);
    } catch (e) {
      say(msg, e.code === "already-exists" ? "Questo video è già su JH TV." : "Salvataggio non riuscito (" + (e.code || e.message) + "). Riprova.", "err");
      area.querySelectorAll("button").forEach(b => b.disabled = false);
    }
  };
  area.replaceChildren(h("section", { id: "vedit", oninput: isNew ? tieni : null, onchange: isNew ? tieni : null }, ripreso,
    h("h2", { text: isNew ? "Aggiungi un video" : "Modifica «" + v.title + "»" }),
    v?.status === "approved" ? h("p", { class: "sttip", text: "Questo video è già approvato: se lo modifichi, torna in revisione finché la redazione non lo ricontrolla." }) : null,
    h("div", { class: "stedit" },
      h("div", {},
        h("label", { class: "fld" }, "Link del video YouTube", h("small", { text: isNew ? "Il video deve essere tuo, pubblico o non in elenco." : "Il link non si cambia: per un altro video aggiungine uno nuovo." }), link), chk,
        h("label", { class: "fld" }, "Titolo", title),
        h("label", { class: "fld" }, "Descrizione", h("small", { text: "Di cosa parla e chi c'è: aiuta le persone a trovarlo." }), desc),
        h("div", { class: "fld" }, h("span", {}, "Categorie ", catN), cats),
        h("div", { class: "grid2", style: "gap:12px" }, h("label", { class: "fld" }, "Quando esce", mode), h("label", { class: "fld" }, "Durata (facoltativa)", dur)), whenBox,
        h("div", { class: "cats strights" }, h("label", {}, rights, "Il video è mio (o ho i diritti) e " + DIRITTI))),
      h("aside", {}, h("small", { text: "Così appare su JH TV" }), prev, pvT, h("p", { class: "msg", text: "La miniatura è quella di YouTube: per cambiarla, cambiala lì." }))),
    msg,
    h("div", { class: "btns stbar" },
      h("button", { class: "bt main", type: "button", text: "Invia per la pubblicazione", onclick: () => save("review") }),
      h("button", { class: "bt", type: "button", text: "Salva come bozza", onclick: () => save("draft") }),
      h("button", { class: "bt", type: "button", text: "Annulla", onclick: () => { scorda(); tabVideo(area); } }))));
  window.scrollTo(0, 0);
  (isNew ? link : title).focus();
}

/* ---------- Canale ---------- */
async function tabCanale(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" })); if (!loaded) return;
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
  const online = videos.filter((v) => videoState(v) === "approved").slice(0, 6);
  /* l'immagine grande non c'è per tutti i video: YouTube al suo posto ne dà una di 120 pixel */
  const copDa = (id) => { const g = new Image(), usa = (u) => { coverU.value = u; coverU.dispatchEvent(new Event("input")); say(msg, "Copertina scelta: salva il canale per usarla.", "ok"); }, big = "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg"; g.onload = () => usa(g.naturalWidth > 200 ? big : ytThumb(id)); g.onerror = () => usa(ytThumb(id)); g.src = big; };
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
        h("label", { class: "fld", style: "margin-top:16px" }, "Indirizzo dell'immagine di copertina", h("small", { text: "Link https a un'immagine larga, meglio 1600 × 400." }), coverU),
        online.length ? h("div", { class: "fld" }, "Oppure parti da un tuo video", h("div", { class: "stcov" }, ...online.map((v) => h("button", { type: "button", "aria-label": "Copertina dal video " + v.title, onclick: () => copDa(v.yt) }, h("img", { src: ytThumb(v.yt), alt: "", loading: "lazy" }))))) : null),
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
  rows.sort((a, b) => b.views - a.views).filter((r) => videoState(r.v) === "approved").forEach(r => ul.append(h("li", { class: "row" },
    h("img", { class: "th", src: ytThumb(r.v.yt), alt: "" }),
    h("div", { class: "tx" }, h("b", { text: r.v.title }), h("small", { text: `${plur(r.views, "visualizzazione", "visualizzazioni")} · ${r.likes} mi piace · ${plur(r.comments, "commento", "commenti")}` }), h("div", { class: "bar" }, h("i", { style: `width:${(r.views / max * 100).toFixed(1)}%` }))))));
  const liked = rows.filter(r => r.views >= 5).sort((a, b) => b.likes / b.views - a.likes / a.views)[0];
  /* categorie con almeno due video online: quale rende di più in media */
  const M = new Map(); for (const r of rows) if (videoState(r.v) === "approved") for (const c of r.v.categories || []) { const x = M.get(c) || [0, 0]; x[0] += r.views; x[1]++; M.set(c, x); }
  const rende = [...M].filter(([, x]) => x[1] > 1).map(([c, x]) => [c, Math.round(x[0] / x[1])]).sort((a, b) => b[1] - a[1]);
  fill(area, h("h2", { text: "Statistiche" }), h("div", { class: "kpis" }, kpi(tot.views, "visualizzazioni"), kpi(tot.likes, "mi piace"), kpi(tot.comments, "commenti"), kpi(pub, "video online")),
    liked && liked.likes ? h("p", { class: "sttip" }, "Il più apprezzato è ", h("b", { text: liked.v.title }), `: piace a ${Math.min(100, Math.round(liked.likes / liked.views * 100))} spettatori su 100. Vale la pena farne un altro così.`) : null,
    rende.length > 1 && rende[0][1] > rende.at(-1)[1] ? h("p", { class: "sttip" }, "La tua categoria migliore è ", h("b", { text: rende[0][0] }), ": in media " + plur(rende[0][1], "visualizzazione", "visualizzazioni") + " a video.") : null,
    ul.children.length ? ul : h("p", { class: "empty", text: "Le statistiche compaiono quando pubblichi il primo video." }),
    h("p", { class: "msg", text: "Le visualizzazioni si contano una volta per sessione del browser." }));
}

/* ---------- Commenti ---------- */
/* dal più nuovo; «da»: non è mio, è visibile e dopo non ho scritto «@Nome» sotto lo stesso video */
async function leggiCommenti(quali, n) {
  const T = (c) => c.created?.toMillis?.() || 0;
  return (await Promise.all(quali.map(async (v) => { const D = (await fs.getDocs(fs.query(fs.collection(db, "videos", v.id, "comments"), fs.orderBy("created", "desc"), fs.limit(n)))).docs, mie = D.map((d) => d.data()).filter((c) => c.uid === uid);
    return D.map((d) => { const c = d.data(); return { d, v, c, da: c.uid !== uid && !c.hidden && !mie.some((m) => T(m) > T(c) && m.text.startsWith("@" + c.name)) }; }); }))).flat().sort((a, b) => T(b.c) - T(a.c));
}
function commento({ d, v, c, da }, load, unVideo) {
  const msg = h("p", { class: "msg", role: "status" }), prova = async (f) => { try { await f(); load(); } catch (e) { say(msg, "Non riuscito (" + (e.code || e.message) + "). Riprova.", "err"); } };
  const ta = h("textarea", { maxlength: "900", "aria-label": "Risposta a " + c.name, placeholder: "Rispondi a " + c.name + "…" }), manda = h("button", { class: "bt main", type: "submit", text: "Rispondi" });
  const form = h("form", { class: "fld strisp", hidden: true, onsubmit: async (e) => { e.preventDefault(); const t = ta.value.trim(); if (!t) return ta.focus(); manda.disabled = true;
    await prova(async () => { const ch = await getCh(), foto = ch.logoUrl || S.user.photoURL || ""; await fs.addDoc(fs.collection(db, "videos", v.id, "comments"), { uid, name: (ch.name || S.user.displayName || "Creator").slice(0, 60), photo: /^https:\/\//.test(foto) ? foto : "", text: "@" + c.name + " " + t, hidden: false, created: fs.serverTimestamp() }); }); manda.disabled = false; } }, ta, manda);
  return h("li", { class: "cmt" + (c.hidden ? " hid" : "") }, h("img", { src: c.photo || "", alt: "" }),
    h("div", { style: "flex:1;min-width:0" }, h("b", { text: c.name }), c.uid === uid ? h("em", { text: "Tu" }) : da ? h("i", { text: "Da rispondere" }) : null, " ", h("small", { text: fmtDate(c.created) + (c.hidden ? " · nascosto" : "") + (unVideo ? "" : " · su «" + v.title + "»") }), h("p", { text: c.text }),
      h("div", { class: "btns" }, c.uid === uid || c.hidden || v.status !== "approved" ? null : h("button", { class: "bt sm", type: "button", text: "Rispondi", "aria-expanded": "false", onclick: (e) => { form.hidden = !form.hidden; e.currentTarget.setAttribute("aria-expanded", String(!form.hidden)); if (!form.hidden) ta.focus(); } }),
        c.uid === uid ? null : h("button", { class: "bt sm", type: "button", text: c.hidden ? "Mostra" : "Nascondi", onclick: () => prova(() => fs.updateDoc(d.ref, { hidden: !c.hidden })) }),
        h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: () => { if (confirm("Eliminare il commento?")) prova(() => fs.deleteDoc(d.ref)); } })), form, msg));
}
function tabComments(area) {
  if (!loaded) return area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const pub = videos.filter(v => videoState(v) === "approved");
  if (!pub.length) return area.replaceChildren(h("p", { class: "empty", text: "I commenti arrivano sui video pubblicati." }));
  const sel = h("select", {}, pub.length > 1 ? h("option", { value: "", text: "Tutti i video" }) : null, ...pub.map(v => h("option", { value: v.id, text: v.title })));
  const list = h("ul", { class: "cmts" }), chips = h("div", { class: "stchips", role: "group", "aria-label": "Mostra solo" }); let solo = false, A = [];
  const paint = () => { const D = A.filter((x) => x.da), L = solo ? D : A;
    chips.replaceChildren(...[[false, "Tutti", A.length], [true, "Da rispondere", D.length]].map(([k, t, n]) => h("button", { type: "button", "aria-pressed": String(k === solo), text: t + " " + n, onclick: () => { solo = k; paint(); } })));
    list.replaceChildren(...(L.length ? L.map((x) => commento(x, load, !!sel.value)) : [h("li", { class: "empty", text: solo ? "Hai risposto a tutti." : "Ancora nessun commento." })])); };
  // «Tutti i video»: gli ultimi 30 commenti di ognuno dei 25 video più recenti
  const load = async () => { try { A = await leggiCommenti(sel.value ? pub.filter(v => v.id === sel.value) : pub.slice(0, 25), sel.value ? 200 : 30); paint(); }
    catch (e) { list.replaceChildren(h("li", { class: "msg err", text: "Non riesco a caricare i commenti (" + (e.code || e.message) + ")." })); } };
  sel.addEventListener("change", load); list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
  area.replaceChildren(h("h2", { text: "Commenti della tua community" }), h("div", { class: "sttools fld" }, chips, h("label", { class: "fld stsel" }, "Video", sel)), list);
  load();
}
