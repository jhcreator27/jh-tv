/* JH TV · dirette dei creator: cose in comune fra JH STUDIO (chi trasmette), la pagina live.html (chi guarda)
   e la lista canali della Diretta TV. Il video è la diretta YouTube del creator; il sito aggiunge canale e chat. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { h, fmtDate } = F;

export const LIVE_FRESH = 3 * 60000; // senza segnale dallo studio da 3 minuti = diretta finita
export const LIVE_BEAT = 60000;      // lo studio conferma ogni minuto
export const liveOn = (d, now = Date.now()) => !!d && !!d.vid && (d.beat?.toMillis?.() || 0) > now - LIVE_FRESH;
export const liveHref = (u) => "./live.html?c=" + encodeURIComponent(u);
export const liveSince = (d) => { const m = Math.max(0, Math.round((Date.now() - (d.started?.toMillis?.() || Date.now())) / 60000)); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min"; };

/* Chat in tempo reale. canMod: il creator (o l'admin) può togliere i messaggi. Mostra solo quelli di questa diretta. */
export function mountChat(box, { fs, db, u, started, getUser, canMod, signIn }) {
  const list = h("ol", { class: "lvmsgs", "aria-live": "polite", "aria-label": "Messaggi della chat" });
  const input = h("input", { maxlength: "300", placeholder: "Scrivi un messaggio…", "aria-label": "Messaggio", autocomplete: "off" });
  const send = h("button", { class: "bt main", type: "submit", text: "Invia" });
  const err = h("p", { class: "msg", role: "status" });
  const form = h("form", { class: "lvform" }, input, send);
  const foot = h("div", { class: "lvfoot" });
  box.replaceChildren(h("h2", { class: "lvchh", text: "Chat della diretta" }), list, foot, err);
  const paintFoot = () => { const me = getUser(); foot.replaceChildren(me ? form : h("div", { class: "lvsign" }, h("span", { text: "Accedi per scrivere in chat" }), signIn())); };
  paintFoot();
  let last = 0;
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const me = getUser(); const text = input.value.trim(); if (!me || !text) return;
    if (Date.now() - last < 3000) return F.say(err, "Aspetta qualche secondo prima del prossimo messaggio.", "err");
    send.disabled = true; last = Date.now();
    try { await fs.addDoc(fs.collection(db, "lives", u, "chat"), { uid: me.uid, name: (me.displayName || "Spettatore").slice(0, 60), photo: me.photoURL || "", text, at: fs.serverTimestamp() }); input.value = ""; F.say(err, ""); }
    catch (x) { F.say(err, x.code === "permission-denied" ? "La diretta è terminata: la chat è chiusa." : "Messaggio non inviato, riprova.", "err"); }
    send.disabled = false; input.focus();
  });
  const q = fs.query(fs.collection(db, "lives", u, "chat"), fs.where("at", ">=", started), fs.orderBy("at", "asc"), fs.limitToLast(150));
  const stop = fs.onSnapshot(q, (snap) => {
    const nearEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    list.replaceChildren(...(snap.empty ? [h("li", { class: "lvempty", text: "Nessun messaggio: scrivi il primo!" })] : snap.docs.map((d) => { const m = d.data();
      return h("li", { class: "lvm" + (m.uid === u ? " host" : "") }, h("img", { src: m.photo || "logo-bug.png", alt: "" }),
        h("div", {}, h("b", { text: m.name + (m.uid === u ? " · creator" : "") }), " ", h("small", { text: m.at ? fmtDate(m.at).split(" ").pop() : "" }), h("p", { text: m.text })),
        canMod() || getUser()?.uid === m.uid ? h("button", { class: "lvdel", type: "button", "aria-label": "Elimina il messaggio", text: "×", onclick: () => fs.deleteDoc(d.ref).catch(() => {}) }) : null); })));
    if (nearEnd) list.scrollTop = list.scrollHeight;
  }, () => list.replaceChildren(h("li", { class: "lvempty", text: "La chat non è disponibile." })));
  return { stop, refresh: paintFoot };
}
