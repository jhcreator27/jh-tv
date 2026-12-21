/* JH TV · promemoria con notifiche web: arrivano anche a sito chiuso.
   Il browser dà un indirizzo di consegna (endpoint); lo salviamo in Firestore «promemoria» con orario e titolo.
   L'azione GitHub «Promemoria» (tools/push/invia.mjs) li invia 5 minuti prima e cancella il documento. */
const { enabled, fb } = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const KEY = window.JHTV_PUSH_KEY || ""; // chiave pubblica VAPID (js/jhtv-firebase-config.js)
const ok = !!(KEY && enabled && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window);
const b64u = (s) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
window.jhPushOk = ok;
if (ok) {
  // chiamata dal tocco su «promemoria»: la richiesta del permesso parte subito, dentro il gesto
  window.jhPushAdd = async (o) => {
    try {
      if ((await Notification.requestPermission()) !== "granted") return "";
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(KEY) }));
      const j = sub.toJSON(), { fs, db } = await fb();
      const r = await fs.addDoc(fs.collection(db, "promemoria"), { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, at: fs.Timestamp.fromMillis(o.at), title: String(o.t || "").replace(/^🎄\s*/, "").slice(0, 200) || "Programma", ch: o.ch || "jhtv", created: fs.serverTimestamp() });
      return r.id;
    } catch (e) { return ""; }
  };
  window.jhPushDel = (id) => fb().then(({ fs, db }) => fs.deleteDoc(fs.doc(db, "promemoria", id))).catch(() => {});
}
