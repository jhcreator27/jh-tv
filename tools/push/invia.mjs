// Invia le notifiche dei promemoria in arrivo e cancella quelle inviate o scadute.
// Gira nell'azione GitHub «Promemoria» ogni 5 minuti. Chiavi solo nei Secrets:
//   FIREBASE_PUSH_ACCOUNT (account di servizio con ruolo «Utente Cloud Datastore»), VAPID_PRIVATE_KEY.
import { readFileSync } from "node:fs";
import admin from "firebase-admin";
import webpush from "web-push";
import { messaggio, ANTICIPO } from "./messaggio.mjs";

const cfg = readFileSync(new URL("../../js/jhtv-firebase-config.js", import.meta.url), "utf8");
const pub = (cfg.match(/JHTV_PUSH_KEY\s*=\s*"([\w-]+)"/) || [])[1];
if (!pub) { console.log("Chiave pubblica JHTV_PUSH_KEY assente: niente da fare."); process.exit(0); }
webpush.setVapidDetails("https://jhtv.eu", pub, process.env.VAPID_PRIVATE_KEY);
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_PUSH_ACCOUNT)) });
const db = admin.firestore(), now = Date.now();
const snap = await db.collection("promemoria").where("at", "<=", admin.firestore.Timestamp.fromMillis(now + ANTICIPO)).limit(500).get();
let inviati = 0, scaduti = 0, persi = 0;
for (const d of snap.docs) {
  const p = d.data(), m = messaggio({ at: p.at.toMillis(), title: p.title, ch: p.ch }, now);
  if (m === "scaduto") { scaduti++; await d.ref.delete(); continue; }
  if (!m) continue;
  try { await webpush.sendNotification({ endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } }, JSON.stringify(m), { TTL: 900 }); inviati++; }
  catch (e) { persi++; console.log("Invio non riuscito (" + (e.statusCode || e.message) + ")"); } // 404/410: iscrizione revocata
  await d.ref.delete(); // un solo tentativo: niente doppie notifiche
}
console.log(`Promemoria: ${inviati} inviati, ${persi} non consegnati, ${scaduti} scaduti.`);
