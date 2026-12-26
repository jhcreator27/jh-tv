/* JH Social: regole provate con l'emulatore vero. Solo nomi di prova. */
import { test, before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where, orderBy, limit, writeBatch, serverTimestamp, increment, Timestamp } from "firebase/firestore";
const A = "anna", B = "bruno", C = "carla", AD = "capo", NO = "senza-profilo", K = "kaos";
let env; const db = (u) => (u ? env.authenticatedContext(u, { email: u + "@example.com", email_verified: true }) : env.unauthenticatedContext()).firestore();
const now = serverTimestamp, T = (ms) => Timestamp.fromMillis(Date.now() + ms), Z = Timestamp.fromMillis(0);
const seed = (f) => env.withSecurityRulesDisabled((c) => f(c.firestore()));
const profilo = (x = {}) => ({ name: "Prova", handle: "", bio: "", photo: "", cover: "", tipo: "", sost: "", spon: false, patto: now(), nf: 0, created: now(), updated: now(), last: Z, ...x });
before(async () => { env = await initializeTestEnvironment({ projectId: "demo-jhtv-soc", firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") } }); });
beforeEach(async () => { await env.clearFirestore(); await seed(async (d) => { for (const u of [A, B, C, AD, K]) await setDoc(doc(d, "profili", u), profilo({ spon: u === A })); await setDoc(doc(d, "roles", AD), { role: "admin", suspended: false }); await setDoc(doc(d, "roles", K), { role: "user", suspended: true }); }); });
after(() => env.cleanup());

const P = (u, x = {}) => ({ uid: u, name: "Prova", photo: "", tipo: "", kind: "post", text: "Ciao #palermo", media: [], tags: ["palermo"], ref: null, spons: "", comm: true, at: now(), created: now(), updated: now(), nl: 0, nc: 0, rep: 0, lc: "", ...x });
const pubblica = (u, id, x = {}, last = true) => { const d = db(u), b = writeBatch(d), p = P(u, x); b.set(doc(d, "post", id), p); b.set(doc(d, "sidx", "u:" + u, "p", id), { at: p.at, uid: u }); for (const t of p.tags) b.set(doc(d, "sidx", "t:" + t, "p", id), { at: p.at, uid: u }); if (p.kind === "short") b.set(doc(d, "sidx", "short", "p", id), { at: p.at, uid: u }); if (last) b.update(doc(d, "profili", u), { last: now() }); return b.commit(); };
const inRete = (id, u, x = {}) => seed((d) => setDoc(doc(d, "post", id), P(u, { at: T(-60000), created: T(-60000), updated: T(-60000), ...x })));

test("profilo: si crea da soli, accettando le regole, senza gradi inventati", async () => {
  const d = db(NO), mio = doc(d, "profili", NO);
  await assertFails(setDoc(mio, profilo({ patto: T(-1000) }))); await assertFails(setDoc(mio, profilo({ nf: 50 }))); await assertFails(setDoc(mio, profilo({ tipo: "jhtv" }))); await assertFails(setDoc(mio, profilo({ tipo: "creator" })));
  await assertFails(setDoc(mio, profilo({ sost: "https://truffa.example/dona" }))); await assertFails(setDoc(mio, profilo({ altro: 1 }))); await assertFails(setDoc(doc(d, "profili", "altri"), profilo()));
  const b = writeBatch(d); b.set(doc(d, "handles", "nuovo.nome"), { owner: NO, updated: now() }); b.set(mio, profilo({ handle: "nuovo.nome", sost: "https://ko-fi.com/prova" })); await assertSucceeds(b.commit());
  await assertFails(updateDoc(doc(db(A), "profili", A), { handle: "nuovo.nome", updated: now() }));
  await assertSucceeds(updateDoc(mio, { bio: "Nuova bio", updated: now() })); await assertFails(updateDoc(mio, { nf: 9 })); await assertFails(updateDoc(doc(db(B), "profili", A), { bio: "x", updated: now() }));
  await assertSucceeds(getDoc(doc(db(), "profili", A)));
});
test("post: serve il profilo, link solo dai quattro servizi, uno ogni 15 secondi", async () => {
  await assertFails(pubblica(NO, "x1")); await assertFails(pubblica(K, "x2"));
  await assertFails(pubblica(A, "x3", { media: ["https://sito.example/foto.jpg"] })); await assertFails(pubblica(A, "x4", { text: "", tags: [] })); await assertFails(pubblica(A, "x5", { nl: 100 })); await assertFails(pubblica(A, "x6", { tipo: "jhtv" })); await assertFails(pubblica(A, "x7", {}, false)); await assertFails(pubblica(A, "x8", { uid: B }));
  await assertSucceeds(pubblica(A, "p1", { media: ["yt:dQw4w9WgXcQ", "ig:p/Cabc123_-x", "tt:7123456789012345678", "fb:https://www.facebook.com/pagina/posts/123"], ref: { k: "film", id: "dQw4w9WgXcQ", t: "Un film" }, spons: "Azienda" }));
  await assertFails(pubblica(A, "p2")); // subito dopo: troppo presto
  await assertSucceeds(pubblica(B, "s1", { kind: "short", media: ["tt:7123456789012345678"] })); await assertFails(pubblica(C, "s2", { kind: "short", media: [] }));
  await assertSucceeds(getDoc(doc(db(), "post", "p1")));
});
test("post programmati: li vede solo chi li ha scritti, e la data si sposta solo prima dell'uscita", async () => {
  const at = T(3600e3); await assertSucceeds(pubblica(A, "f1", { at }));
  await assertFails(getDoc(doc(db(B), "post", "f1"))); await assertFails(getDoc(doc(db(), "sidx", "t:palermo", "p", "f1"))); await assertSucceeds(getDoc(doc(db(A), "post", "f1")));
  await assertSucceeds(getDocs(query(collection(db(A), "sidx", "u:" + A, "p"), orderBy("at", "desc"), limit(50))));
  const ora = Timestamp.fromMillis(Date.now() - 5000);
  for (const u of [undefined, B]) { await assertSucceeds(getDocs(query(collection(db(u), "post"), where("at", "<=", ora), orderBy("at", "desc"), limit(20)))); await assertSucceeds(getDocs(query(collection(db(u), "sidx", "u:" + A, "p"), where("at", "<=", ora), orderBy("at", "desc"), limit(20)))); }
  await assertFails(getDocs(query(collection(db(B), "post"), orderBy("at", "desc"), limit(20))));
  const d = db(A), n = T(7200e3), b = writeBatch(d); b.update(doc(d, "post", "f1"), { at: n, updated: now() }); b.update(doc(d, "sidx", "u:" + A, "p", "f1"), { at: n }); b.update(doc(d, "sidx", "t:palermo", "p", "f1"), { at: n }); await assertSucceeds(b.commit());
  await inRete("v1", A); await assertFails(updateDoc(doc(d, "post", "v1"), { at: n, updated: now() })); await assertSucceeds(updateDoc(doc(d, "post", "v1"), { text: "Corretto", tags: [], updated: now() })); await assertFails(updateDoc(doc(db(B), "post", "v1"), { text: "Rubato", updated: now() }));
});
const like = (u, p, n = 1) => { const d = db(u), b = writeBatch(d); n > 0 ? b.set(doc(d, "post", p, "like", u), { at: now() }) : b.delete(doc(d, "post", p, "like", u)); b.update(doc(d, "post", p), { nl: increment(n) }); return b.commit(); };
const commenta = (u, p, c, x = {}) => { const d = db(u), b = writeBatch(d); b.set(doc(d, "post", p, "commenti", c), { uid: u, name: "Prova", photo: "", text: "Bello", at: now(), ...x }); b.update(doc(d, "post", p), { nc: increment(1), lc: c }); return b.commit(); };
test("like e commenti: i numeri cambiano solo con l'azione vera", async () => {
  await inRete("p1", A); await inRete("chiusi", A, { comm: false });
  await assertFails(updateDoc(doc(db(B), "post", "p1"), { nl: increment(1) })); await assertSucceeds(like(B, "p1")); await assertFails(like(B, "p1")); await assertSucceeds(like(B, "p1", -1)); await assertFails(like(B, "p1", -1)); await assertFails(like(NO, "p1")); await assertFails(setDoc(doc(db(B), "post", "p1", "like", B), { at: now() }));
  await assertSucceeds(commenta(B, "p1", "c1")); await assertFails(commenta(B, "chiusi", "c2")); await assertFails(commenta(B, "p1", "c3", { uid: A })); await assertFails(updateDoc(doc(db(B), "post", "p1"), { nc: increment(1), lc: "finto" }));
  const togli = (u) => { const d = db(u), b = writeBatch(d); b.delete(doc(d, "post", "p1", "commenti", "c1")); b.update(doc(d, "post", "p1"), { nc: increment(-1), lc: "c1" }); return b.commit(); };
  await assertFails(togli(C)); await assertSucceeds(togli(A));
});
const segui = (u, x, n = 1) => { const d = db(u), b = writeBatch(d); if (n > 0) { b.set(doc(d, "profili", x, "seguaci", u), { at: now() }); b.set(doc(d, "profili", u, "segue", x), { name: "Prova", at: now() }); } else { b.delete(doc(d, "profili", x, "seguaci", u)); b.delete(doc(d, "profili", u, "segue", x)); } b.update(doc(d, "profili", x), { nf: increment(n) }); return b.commit(); };
test("seguire e bloccare", async () => {
  await assertSucceeds(segui(B, A)); await assertFails(segui(B, A)); await assertFails(segui(A, A)); await assertFails(updateDoc(doc(db(C), "profili", A), { nf: increment(1) }));
  await assertSucceeds(getDocs(collection(db(A), "profili", A, "seguaci"))); await assertFails(getDocs(collection(db(C), "profili", A, "seguaci"))); await assertFails(getDocs(collection(db(C), "profili", B, "segue")));
  await assertSucceeds(segui(B, A, -1));
  await assertSucceeds(setDoc(doc(db(A), "profili", A, "bloccati", B), { name: "Prova", at: now() })); await inRete("p1", A); await assertFails(segui(B, A)); await assertFails(like(B, "p1")); await assertFails(commenta(B, "p1", "c1"));
});
test("avvisi: solo per azioni avvenute, li legge chi li riceve", async () => {
  await inRete("p1", A); const av = (k, p, t = "") => ({ k, da: B, name: "Prova", photo: "", p, t, at: now() });
  await assertFails(setDoc(doc(db(B), "profili", A, "avvisi", "l_p1_" + B), av("like", "p1"))); await like(B, "p1"); await assertSucceeds(setDoc(doc(db(B), "profili", A, "avvisi", "l_p1_" + B), av("like", "p1")));
  await commenta(B, "p1", "c1"); await assertSucceeds(setDoc(doc(db(B), "profili", A, "avvisi", "c1"), av("commento", "p1", "Bello"))); await assertFails(setDoc(doc(db(B), "profili", A, "avvisi", "m1"), av("mod", "p1", "Finto avviso")));
  await assertSucceeds(getDocs(query(collection(db(A), "profili", A, "avvisi"), orderBy("at", "desc"), limit(50)))); await assertFails(getDocs(collection(db(C), "profili", A, "avvisi"))); await assertSucceeds(deleteDoc(doc(db(A), "profili", A, "avvisi", "c1")));
});
test("storie: 24 ore", async () => {
  const st = (u, x = {}) => { const d = db(u), b = writeBatch(d); b.set(doc(d, "storie", "s_" + u), { uid: u, name: "Prova", photo: "", text: "Dietro le quinte", bg: 1, m: "", ref: null, at: now(), exp: T(24 * 3600e3), ...x }); b.update(doc(d, "profili", u), { last: now() }); return b.commit(); };
  await assertFails(st(A, { exp: T(48 * 3600e3) })); await assertFails(st(A, { m: "https://sito.example" })); await assertSucceeds(st(A)); await assertSucceeds(getDocs(query(collection(db(), "storie"), where("exp", ">", T(5000)), orderBy("exp"), limit(100))));
  await seed((d) => setDoc(doc(d, "storie", "vecchia"), { uid: B, exp: T(-1000) })); await assertFails(getDoc(doc(db(A), "storie", "vecchia"))); await assertSucceeds(getDocs(query(collection(db(B), "storie"), where("uid", "==", B)))); await assertSucceeds(deleteDoc(doc(db(B), "storie", "vecchia")));
  await assertSucceeds(setDoc(doc(db(B), "storie", "s_" + A, "viste", B), { at: now() })); await assertSucceeds(getDocs(collection(db(A), "storie", "s_" + A, "viste"))); await assertFails(getDocs(collection(db(C), "storie", "s_" + A, "viste")));
});
test("messaggi privati: li leggono solo i due, il primo contatto va accettato", async () => {
  const id = A + "_" + B, chat = (x = {}) => ({ u: [A, B], n: { [A]: "Anna", [B]: "Bruno" }, f: {}, da: B, ok: false, last: "Ciao", at: now(), by: B, l: {}, bl: "", ...x });
  const apri = (u, x) => { const d = db(u), b = writeBatch(d); b.set(doc(d, "chat", id), chat(x)); b.set(doc(d, "chat", id, "msg", "m1"), { uid: u, text: "Ciao", at: now() }); return b.commit(); };
  const msg = (u, m, t = "Altro") => { const d = db(u), b = writeBatch(d); b.set(doc(d, "chat", id, "msg", m), { uid: u, text: t, at: now() }); b.update(doc(d, "chat", id), { last: t, at: now(), by: u }); return b.commit(); };
  await assertSucceeds(getDoc(doc(db(B), "chat", id))); await assertFails(apri(B, { ok: true })); await assertFails(apri(C)); await assertSucceeds(apri(B)); await assertFails(msg(B, "m2"));
  await assertFails(getDoc(doc(db(C), "chat", id))); await assertFails(getDocs(collection(db(AD), "chat", id, "msg"))); await assertSucceeds(getDocs(query(collection(db(A), "chat"), where("u", "array-contains", A)))); await assertSucceeds(getDocs(query(collection(db(A), "chat", id, "msg"), orderBy("at"), limit(100))));
  await assertFails(updateDoc(doc(db(B), "chat", id), { ok: true })); await assertSucceeds(updateDoc(doc(db(A), "chat", id), { ok: true })); await assertSucceeds(msg(B, "m3")); await assertSucceeds(msg(A, "m4")); await assertFails(msg(C, "m5"));
  await assertSucceeds(updateDoc(doc(db(A), "chat", id), { bl: A })); await assertFails(msg(B, "m6")); await assertFails(updateDoc(doc(db(B), "chat", id), { bl: "" }));
});
test("segnalazioni: alla quinta il post si nasconde; solo l'amministrazione le legge", async () => {
  await inRete("p1", A); const gente = ["q1", "q2", "q3", "q4", "q5"]; await seed(async (d) => { for (const u of gente) await setDoc(doc(d, "profili", u), profilo()); });
  const segnala = (u, x) => { const d = db(u), b = writeBatch(d); b.set(doc(d, "segnalazioni", u + "_post_p1"), { da: u, k: "post", id: "p1", p: "post/p1", uid: A, motivo: "spam", nota: "", testo: "", stato: "nuova", at: now() }); b.update(doc(d, "post", "p1"), x); return b.commit(); };
  await assertFails(updateDoc(doc(db("q1"), "post", "p1"), { rep: increment(1) })); await assertFails(segnala("q1", { rep: 5, at: null }));
  for (const u of gente.slice(0, 4)) await assertSucceeds(segnala(u, { rep: increment(1) })); await assertFails(segnala("q1", { rep: increment(1) }));
  const was = (await getDoc(doc(db("q5"), "post", "p1"))).data().at; await assertFails(segnala("q5", { rep: increment(1) })); await assertSucceeds(segnala("q5", { rep: increment(1), at: null, was }));
  await assertFails(getDoc(doc(db(B), "post", "p1"))); await assertSucceeds(getDoc(doc(db(A), "post", "p1"))); await assertFails(getDocs(collection(db(A), "segnalazioni"))); await assertSucceeds(getDocs(query(collection(db(AD), "segnalazioni"), where("stato", "==", "nuova"), limit(200))));
  await assertFails(updateDoc(doc(db(A), "post", "p1"), { at: was })); await assertSucceeds(updateDoc(doc(db(AD), "post", "p1"), { at: was, rep: 0, mod: "" })); await assertSucceeds(getDoc(doc(db(B), "post", "p1")));
});
test("proposte degli sponsor: solo a chi le ha attivate", async () => {
  const pr = (a, x = {}) => ({ a, da: B, nome: "Bruno", azienda: "Bar di prova", mail: "bar@example.com", budget: "", msg: "Vorremmo un video insieme.", stato: "nuova", at: now(), ...x });
  await assertFails(setDoc(doc(db(B), "proposte", "z1"), pr(C))); await assertSucceeds(setDoc(doc(db(B), "proposte", "z2"), pr(A))); await assertFails(getDoc(doc(db(C), "proposte", "z2"))); await assertSucceeds(getDocs(query(collection(db(A), "proposte"), where("a", "==", A)))); await assertSucceeds(updateDoc(doc(db(A), "proposte", "z2"), { stato: "vista" }));
});
