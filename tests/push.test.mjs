// Testo e tempi delle notifiche dei promemoria (tools/push/messaggio.mjs)
import assert from "node:assert/strict";
import { messaggio } from "../tools/push/messaggio.mjs";
const now = Date.parse("2026-12-21T20:55:00+01:00"), at = Date.parse("2026-12-21T21:00:00+01:00");
assert.equal(messaggio({ at, title: "Film", ch: "jhtv" }, now - 60 * 60000), null, "troppo presto: si aspetta");
const m = messaggio({ at, title: "Film", ch: "azione" }, now);
assert.equal(m.body, "Tra 5 min su JH Azione. Tocca per guardare.");
assert.equal(m.url, "./?ch=azione#top");
assert.match(messaggio({ at, title: "Film", ch: "jhtv" }, at).body, /^Sta iniziando su JH TV/);
assert.match(messaggio({ at, title: "Film", ch: "ignoto" }, at + 8 * 60000).body, /^È iniziato da 8 min su JH TV/);
assert.equal(messaggio({ at, title: "Film", ch: "jhtv" }, at + 20 * 60000), "scaduto");
console.log("Tutti i test dei promemoria superati");
