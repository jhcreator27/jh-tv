/* JH TV · dirette dei creator: cose in comune fra JH STUDIO (chi trasmette), la pagina live.html (chi guarda)
   e la lista canali della Diretta TV. Il video è la diretta YouTube del creator; il sito aggiunge canale e chat.
   Dati: lives/{uid} = in onda adesso; programmate/{uid} = la prossima diretta annunciata (una per creator). */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { h, fill, fmtDate } = F;

export const LIVE_FRESH = 3 * 60000; // senza segnale dallo studio da 3 minuti = diretta finita
export const LIVE_BEAT = 60000;      // lo studio conferma ogni minuto
export const liveOn = (d, now = Date.now()) => !!d && !!d.vid && (d.beat?.toMillis?.() || 0) > now - LIVE_FRESH;
export const liveHref = (u) => "./live.html?c=" + encodeURIComponent(u);
export const liveUrl = (u) => "https://jhtv.eu/live.html?c=" + encodeURIComponent(u);
export const liveSince = (d) => { const m = Math.max(0, Math.round((Date.now() - (d.started?.toMillis?.() || Date.now())) / 60000)); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min"; };

/* dirette annunciate: valgono fino a un'ora dopo l'orario, se il creator è in ritardo */
export const progOn = (p) => !!p && (p.at?.toMillis?.() || 0) > Date.now() - 3600e3;
const midn = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
export function progWhen(p) {
  const t = p.at.toMillis(), g = Math.round((midn(t) - midn(Date.now())) / 864e5), o = new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  return (g === 0 ? "Oggi" : g === 1 ? "Domani" : new Date(t).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase())) + " alle " + o;
}
export function progLeft(p) {
  const m = Math.ceil((p.at.toMillis() - Date.now()) / 60000), g = Math.floor(m / 1440), o = Math.floor(m % 1440 / 60);
  return m <= 0 ? "Sta per iniziare" : g ? "Tra " + F.plur(g, "giorno", "giorni") + (o ? " e " + o + " h" : "") : o ? "Tra " + o + " h" + (m % 60 ? " e " + m % 60 + " min" : "") : "Tra " + m + " min";
}
/* promemoria nel calendario del telefono o del computer, con avviso 10 minuti prima */
export function progIcs(u, p) {
  const z = (t) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, ""), e = (t) => String(t).replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " "), t = p.at.toMillis();
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JH TV//Dirette//IT", "BEGIN:VEVENT", "UID:live-" + u + "-" + t + "@jhtv.eu", "DTSTAMP:" + z(Date.now()), "DTSTART:" + z(t), "DTEND:" + z(t + 3600e3), "SUMMARY:" + e(p.title + " · in diretta su JH TV"), "DESCRIPTION:" + e(p.name + " in diretta: " + liveUrl(u)), "URL:" + liveUrl(u), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:JH TV", "TRIGGER:-PT10M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
export function progCal(u, p) { const a = h("a", { href: URL.createObjectURL(new Blob([progIcs(u, p)], { type: "text/calendar" })), download: "diretta-jhtv.ics" }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

const REAZ = [["👏", "un applauso"], ["❤️", "un cuore"], ["😂", "una risata"], ["🔥", "un fuoco"], ["😮", "stupore"]];
const SOLO = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\uFE0F|\s){1,12}$/u;

/* Chat in tempo reale. canMod: il creator (o l'admin) può togliere i messaggi. Mostra solo quelli di questa diretta. */
export function mountChat(box, { fs, db, u, started, getUser, canMod, signIn }) {
  const list = h("ol", { class: "lvmsgs", role: "log", tabindex: "0", "aria-label": "Messaggi della chat" });
  const input = h("input", { maxlength: "300", placeholder: "Scrivi un messaggio…", "aria-label": "Messaggio", autocomplete: "off", enterkeyhint: "send" });
  const send = h("button", { class: "bt main", type: "submit", text: "Invia" });
  const err = h("p", { class: "msg", role: "status" });
  const form = h("form", { class: "lvform" }, h("div", { class: "lvre", role: "group", "aria-label": "Reazioni" }, ...REAZ.map(([e, t]) => h("button", { type: "button", text: e, "aria-label": "Manda " + t, onclick: () => manda(e) }))), input, send);
  const foot = h("div", { class: "lvfoot" }), giu = h("button", { class: "lvgiu", type: "button", hidden: true, text: "Nuovi messaggi", onclick: () => fondo() });
  fill(box, h("h2", { class: "lvchh", text: "Chat" }), h("div", { class: "lvbox" }, list, giu), foot, err);
  let last = 0, chiusa = false;
  const paintFoot = () => { const me = getUser(); foot.replaceChildren(chiusa ? h("p", { class: "lvclosed", text: "La chat è chiusa." }) : me ? form : h("div", { class: "lvsign" }, h("span", { text: "Accedi per scrivere in chat" }), signIn())); };
  paintFoot();
  const fondo = () => { list.scrollTop = list.scrollHeight; giu.hidden = true; }, inFondo = () => list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  list.addEventListener("scroll", () => { if (inFondo()) giu.hidden = true; }, { passive: true });
  async function manda(text) {
    const me = getUser(); if (!me || !text) return false;
    if (Date.now() - last < 3000) { F.say(err, "Aspetta qualche secondo prima del prossimo messaggio.", "err"); return false; }
    last = Date.now(); send.disabled = true; let ok = true;
    try { await fs.addDoc(fs.collection(db, "lives", u, "chat"), { uid: me.uid, name: (me.displayName || "Spettatore").slice(0, 60), photo: me.photoURL || "", text, at: fs.serverTimestamp() }); F.say(err, ""); fondo(); }
    catch (x) { ok = false; F.say(err, x.code === "permission-denied" ? "Non puoi scrivere in questa chat: forse la diretta è finita." : "Messaggio non inviato, riprova.", "err"); }
    send.disabled = false; return ok;
  }
  form.addEventListener("submit", async (e) => { e.preventDefault(); const t = input.value.trim(); if (await manda(t) && input.value.trim() === t) input.value = ""; input.focus(); });
  /* si aggiungono e si tolgono solo le righe cambiate: chi legge, seleziona o usa un lettore di schermo non viene interrotto */
  const righe = new Map(), vuota = h("li", { class: "lvempty", text: "Nessun messaggio: scrivi il primo!" }); let prima = true;
  const riga = (d, m) => h("li", { class: "lvm" + (m.uid === u ? " host" : "") + (SOLO.test(m.text) ? " solo" : "") }, h("img", { src: m.photo || "logo-bug.png", alt: "" }),
    h("div", {}, h("b", { text: m.name }), m.uid === u ? h("em", { text: "Creator" }) : null, h("small"), h("p", { text: m.text })),
    canMod() || getUser()?.uid === m.uid ? h("button", { class: "lvdel", type: "button", "aria-label": "Elimina il messaggio di " + m.name, text: "×", onclick: (e) => { const b = e.currentTarget; b.disabled = true; fs.deleteDoc(d.ref).catch(() => { b.disabled = false; F.say(err, "Messaggio non eliminato, riprova.", "err"); }); } }) : null);
  const q = fs.query(fs.collection(db, "lives", u, "chat"), fs.where("at", ">=", started), fs.orderBy("at", "asc"), fs.limitToLast(150));
  let ultimo = null;
  const disegna = (snap) => { ultimo = snap;
    const giuPrima = prima || inFondo(), ids = new Set(snap.docs.map((d) => d.id)); let nuovi = 0;
    for (const [id, li] of righe) if (!ids.has(id)) { li.remove(); righe.delete(id); }
    for (const d of snap.docs) { const m = d.data(); let li = righe.get(d.id); if (!li) { li = riga(d, m); righe.set(d.id, li); list.append(li); nuovi++; } if (m.at) li.querySelector("small").textContent = fmtDate(m.at).split(" ").pop(); }
    if (righe.size) vuota.remove(); else list.append(vuota);
    if (giuPrima) fondo(); else if (nuovi) giu.hidden = false;
    prima = false;
  };
  const stop = fs.onSnapshot(q, disegna, () => list.replaceChildren(h("li", { class: "lvempty", text: "La chat non è disponibile." })));
  /* l'accesso può arrivare dopo i messaggi: si ridisegnano per mostrare «Elimina» a chi può */
  return { stop, refresh: () => { paintFoot(); for (const li of righe.values()) li.remove(); righe.clear(); prima = true; if (ultimo) disegna(ultimo); }, close: (x) => { if (chiusa !== x) { chiusa = x; paintFoot(); } } };
}
