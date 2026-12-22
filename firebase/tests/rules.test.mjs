// Test delle regole di sicurezza con l'emulatore Firebase.
// Uso (dalla cartella firebase/): npm install && npm test
import { test, before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, collectionGroup, query, where, getDocs, writeBatch, serverTimestamp, Timestamp, deleteField, increment } from "firebase/firestore";

let env;
const ADMIN = "admin1", CR = "creator1", U = "user1", SUS = "sospeso1", U2 = "user2";
const db = (uid, email) => uid ? env.authenticatedContext(uid, { email: email || uid + "@example.com" }).firestore() : env.unauthenticatedContext().firestore();
const past = Timestamp.fromMillis(Date.now() - 86400000), future = Timestamp.fromMillis(Date.now() + 7 * 86400000);
// ID YouTube di prova (11 caratteri): sono anche i nomi dei documenti
const PUB = "pubAAAAAAAA", PROG = "progAAAAAAA", MOD = "modAAAAAAAA";
const vid = (owner, yt, extra = {}) => ({ owner, yt, title: "Il mio corto", description: "", categories: ["Animazione"], status: "review", publishAt: past, created: serverTimestamp(), updated: serverTimestamp(), views: 0, rightsOk: true, ...extra });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-jhtv",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.firestore();
    await setDoc(doc(d, "roles", ADMIN), { role: "admin", suspended: false });
    await setDoc(doc(d, "roles", CR), { role: "creator", suspended: false });
    await setDoc(doc(d, "roles", SUS), { role: "creator", suspended: true });
    await setDoc(doc(d, "roles", "redattore1"), { role: "user", suspended: false, news: true });
    await setDoc(doc(d, "videos", PUB), { ...vid(CR, PUB), status: "approved", created: past, updated: past });
    await setDoc(doc(d, "videos", PROG), { ...vid(CR, PROG), status: "approved", publishAt: future, created: past, updated: past });
    await setDoc(doc(d, "videos", MOD), { ...vid(CR, MOD), status: "review", created: past, updated: past });
    await setDoc(doc(d, "creatorRequests", U2), { name: "Due", email: "user2@example.com", channelName: "Canale Due", description: "Descrizione lunga abbastanza", links: "", status: "pending", created: past, updated: past });
  });
});

// --- JH NEWS
test("JH NEWS: solo la redazione scrive, il pubblico legge solo i pubblicati", async () => {
  const RED = "redattore1";
  const art = (by, o = {}) => ({ titolo: "Palermo, nuova linea del tram", occhiello: "Mobilità", sommario: "Il Comune presenta il progetto.", testo: "Primo paragrafo.\n\nSecondo.", cat: "palermo", autore: "Redazione JH NEWS", img: "", imgCap: "", vid: "", fonti: "", stato: "bozza", evidenza: false, ultimora: false, sponsor: "", created: serverTimestamp(), updated: serverTimestamp(), by, ...o });
  await assertFails(setDoc(doc(db(U), "articoli", "a1"), art(U)));
  await assertFails(setDoc(doc(db(CR), "articoli", "a1"), art(CR)));
  await assertSucceeds(setDoc(doc(db(RED), "articoli", "a1"), art(RED)));
  await assertFails(getDoc(doc(db(), "articoli", "a1")));
  await assertFails(setDoc(doc(db(RED), "articoli", "a2"), art(RED, { cat: "gossip" })));
  await assertFails(setDoc(doc(db(RED), "articoli", "a3"), art(RED, { stato: "pubblicato" })));
  await assertSucceeds(updateDoc(doc(db(RED), "articoli", "a1"), { stato: "pubblicato", pubAt: serverTimestamp(), updated: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(db(), "articoli", "a1")));
  await assertSucceeds(getDocs(query(collection(db(), "articoli"), where("stato", "==", "pubblicato"))));
  await assertFails(getDocs(collection(db(), "articoli")));
  await assertFails(updateDoc(doc(db(ADMIN), "articoli", "a1"), { by: ADMIN, updated: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(db(ADMIN), "roles", "x9"), { role: "user", suspended: false, note: "", updated: serverTimestamp(), news: true }));
  await assertFails(setDoc(doc(db(ADMIN), "roles", "x8"), { role: "user", suspended: false, note: "", updated: serverTimestamp(), news: "si" }));
  await assertSucceeds(deleteDoc(doc(db(ADMIN), "articoli", "a1")));
});

// --- Ruoli
test("un utente non può darsi il ruolo creator o admin", async () => {
  await assertFails(setDoc(doc(db(U), "roles", U), { role: "creator", suspended: false }));
  await assertFails(setDoc(doc(db(CR), "roles", CR), { role: "admin", suspended: false }));
});
test("l'admin assegna e sospende ruoli", async () => {
  await assertSucceeds(setDoc(doc(db(ADMIN), "roles", U), { role: "creator", suspended: false, updated: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db(ADMIN), "roles", CR), { suspended: true }));
});
test("i ruoli degli altri non sono leggibili", async () => {
  await assertFails(getDoc(doc(db(U), "roles", CR)));
  await assertSucceeds(getDoc(doc(db(CR), "roles", CR)));
});

test("l'admin sospende anche un account personale (ruolo user)", async () => {
  await assertSucceeds(setDoc(doc(db(ADMIN), "roles", U), { role: "user", suspended: true }));
  await assertFails(setDoc(doc(db(U), "videos", PUB, "likes", U), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(db(ADMIN), "roles", U2), { role: "superuser", suspended: false }));
});

test("il proprietario (email verificata) è amministratore anche senza ruolo", async () => {
  const owner = env.authenticatedContext("julian", { email: "julian.haramis28@gmail.com", email_verified: true }).firestore();
  const fake = env.authenticatedContext("finto", { email: "julian.haramis28@gmail.com", email_verified: false }).firestore();
  await assertSucceeds(getDocs(query(collection(owner, "roles"))));
  await assertSucceeds(updateDoc(doc(owner, "videos", MOD), { status: "approved", modNote: "", updated: serverTimestamp() }));
  await assertFails(getDocs(query(collection(fake, "roles"))));
  await assertFails(getDocs(query(collection(db(U), "roles"))));
});

// --- Account e dati personali
test("account: email uguale a quella di Google, letto solo da sé e dall'admin", async () => {
  await assertFails(setDoc(doc(db(U), "accounts", U), { email: "altro@example.com", name: "U", created: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(db(U), "accounts", U), { email: "user1@example.com", name: "U", created: serverTimestamp() }));
  await assertFails(getDoc(doc(db(U2), "accounts", U)));
  await assertSucceeds(getDoc(doc(db(ADMIN), "accounts", U)));
});
test("preferiti e cronologia: solo il proprietario", async () => {
  await assertSucceeds(setDoc(doc(db(U), "userdata", U), { mylist: ["abc"], history: { abc: { t: 10 } }, updated: serverTimestamp() }));
  await assertFails(getDoc(doc(db(U2), "userdata", U)));
  await assertFails(setDoc(doc(db(U2), "userdata", U), { mylist: [], history: {}, updated: serverTimestamp() }));
});

// --- Richieste Creator
const req = (o = {}) => ({ name: "Uno", email: "user1@example.com", channelName: "Canale Uno", description: "Faccio cortometraggi a Palermo", links: "", status: "pending", created: serverTimestamp(), updated: serverTimestamp(), ...o });
test("richiesta creator: solo in attesa, con la propria email", async () => {
  await assertFails(setDoc(doc(db(U), "creatorRequests", U), req({ status: "approved" })));
  await assertFails(setDoc(doc(db(U), "creatorRequests", U), req({ email: "finta@example.com" })));
  await assertSucceeds(setDoc(doc(db(U), "creatorRequests", U), req()));
});
test("richiesta creator: l'utente non può approvarsi, l'admin sì", async () => {
  await assertFails(updateDoc(doc(db(U2), "creatorRequests", U2), { status: "approved" }));
  await assertSucceeds(updateDoc(doc(db(ADMIN), "creatorRequests", U2), { status: "approved", note: "", updated: serverTimestamp(), decidedBy: ADMIN }));
});
test("richiesta creator: dopo un rifiuto si può ripresentare", async () => {
  await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), "creatorRequests", U2), { status: "rejected", note: "manca il link" }));
  await assertSucceeds(updateDoc(doc(db(U2), "creatorRequests", U2), { status: "pending", description: "Ecco il link al mio canale", links: "https://youtube.com/@due", note: deleteField(), updated: serverTimestamp() }));
});
test("un account sospeso non presenta richieste", async () => {
  await assertFails(setDoc(doc(db(SUS, "sospeso1@example.com"), "creatorRequests", SUS), req({ email: "sospeso1@example.com" })));
});

// --- Canali
const ch = (o = {}) => ({ name: "Canale Creator", description: "", info: "", logoUrl: "", coverUrl: "", updated: serverTimestamp(), ...o });
test("canale: solo un creator attivo crea il proprio", async () => {
  await assertSucceeds(setDoc(doc(db(CR), "channels", CR), ch()));
  await assertFails(setDoc(doc(db(U), "channels", U), ch()));
  await assertFails(setDoc(doc(db(CR), "channels", U), ch()));
  await assertFails(setDoc(doc(db(SUS), "channels", SUS), ch()));
  await assertFails(setDoc(doc(db(CR), "channels", CR), ch({ logoUrl: "javascript:alert(1)" })));
  await assertSucceeds(setDoc(doc(db(CR), "channels", CR), ch({ logoUrl: "https://i.imgur.com/logo.png" })));
});
test("canale: il creator non può togliersi il blocco dell'admin", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "channels", CR), { name: "X", hidden: true, updated: past }));
  await assertFails(setDoc(doc(db(CR), "channels", CR), ch({ hidden: false })));
  await assertFails(getDoc(doc(db(U), "channels", CR)));
  await assertSucceeds(updateDoc(doc(db(ADMIN), "channels", CR), { hidden: false, updated: serverTimestamp() }));
});

// --- Link pubblici jhtv.eu/@nome
test("link @nome: un creator lo prende, nessun altro può rubarlo", async () => {
  const hd = (o) => ({ owner: o, updated: serverTimestamp() });
  await assertSucceeds(getDoc(doc(db(), "handles", "chi")));
  await assertFails(setDoc(doc(db(U), "handles", "utente"), hd(U)));
  await assertFails(setDoc(doc(db(CR), "handles", "altro"), hd(U)));
  await assertFails(setDoc(doc(db(CR), "handles", "Maiuscole"), hd(CR)));
  await assertFails(setDoc(doc(db(CR), "handles", "jhtv"), hd(CR)));
  await assertFails(setDoc(doc(db(CR), "channels", CR), ch({ handle: "mio.canale" })));
  const dc = db(CR), b = writeBatch(dc);
  b.set(doc(dc, "handles", "mio.canale"), hd(CR)); b.set(doc(dc, "channels", CR), ch({ handle: "mio.canale" }));
  await assertSucceeds(b.commit());
  await assertSucceeds(getDoc(doc(db(), "handles", "mio.canale")));
  await assertFails(setDoc(doc(db(ADMIN), "handles", "mio.canale"), hd(ADMIN)));
  await assertFails(deleteDoc(doc(db(U), "handles", "mio.canale")));
  await assertSucceeds(deleteDoc(doc(db(CR), "handles", "mio.canale")));
});

// --- Promemoria con notifica web
test("promemoria: si crea senza account, non si legge, si toglie con il suo ID", async () => {
  const pm = (o = {}) => ({ endpoint: "https://fcm.googleapis.com/fcm/send/abcdefghij", p256dh: "B".repeat(87), auth: "a".repeat(22), at: Timestamp.fromMillis(Date.now() + 3600000), title: "Film della sera", ch: "jhtv", created: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(db(), "promemoria", "p1"), pm()));
  await assertFails(getDoc(doc(db(), "promemoria", "p1")));
  await assertFails(getDocs(collection(db(ADMIN), "promemoria")));
  await assertFails(setDoc(doc(db(), "promemoria", "p2"), pm({ endpoint: "http://evil.example/x/yyyyyyyyyyyy" })));
  await assertFails(setDoc(doc(db(), "promemoria", "p3"), pm({ at: Timestamp.fromMillis(Date.now() + 30 * 86400000) })));
  await assertFails(setDoc(doc(db(), "promemoria", "p4"), pm({ ch: "altro" })));
  await assertFails(setDoc(doc(db(), "promemoria", "p5"), pm({ extra: 1 })));
  await assertFails(updateDoc(doc(db(), "promemoria", "p1"), { title: "Cambiato" }));
  await assertSucceeds(deleteDoc(doc(db(), "promemoria", "p1")));
});

// --- Dirette dei creator
test("diretta: solo il creator la avvia, tutti la vedono, la chat vive solo durante la diretta", async () => {
  const lv = (o = {}) => ({ name: "Canale Prova", title: "In diretta da Palermo", vid: "dQw4w9WgXcQ", logoUrl: "", started: serverTimestamp(), beat: serverTimestamp(), ...o });
  const msg = (uid, o = {}) => ({ uid, name: "Spettatore", photo: "", text: "Ciao!", at: serverTimestamp(), ...o });
  await assertFails(setDoc(doc(db(U), "lives", U), lv()));
  await assertFails(setDoc(doc(db(CR), "lives", U), lv()));
  await assertFails(setDoc(doc(db(CR), "lives", CR), lv({ vid: "non-valido" })));
  await assertFails(addDoc(collection(db(U), "lives", CR, "chat"), msg(U)));
  await assertSucceeds(setDoc(doc(db(CR), "lives", CR), lv()));
  await assertSucceeds(getDoc(doc(db(), "lives", CR)));
  await assertSucceeds(updateDoc(doc(db(CR), "lives", CR), { beat: serverTimestamp() }));
  await assertFails(updateDoc(doc(db(U), "lives", CR), { beat: serverTimestamp() }));
  await assertFails(addDoc(collection(db(), "lives", CR, "chat"), msg("x")));
  await assertFails(addDoc(collection(db(U), "lives", CR, "chat"), msg(CR)));
  await assertFails(addDoc(collection(db(U), "lives", CR, "chat"), msg(U, { text: "x".repeat(301) })));
  await assertSucceeds(setDoc(doc(db(U), "lives", CR, "chat", "m1"), msg(U)));
  await assertSucceeds(getDocs(collection(db(), "lives", CR, "chat")));
  await assertSucceeds(deleteDoc(doc(db(CR), "lives", CR, "chat", "m1")));
  await assertFails(deleteDoc(doc(db(U), "lives", CR)));
  await assertSucceeds(deleteDoc(doc(db(CR), "lives", CR)));
  await assertFails(addDoc(collection(db(U), "lives", CR, "chat"), msg(U)));
});

// --- Registro errori
test("errori: il sito li scrive senza account, solo l'admin li legge e li cancella", async () => {
  const er = (o = {}) => ({ msg: "TypeError: x is undefined", src: "js/jhtv-main.js", line: 12, col: 4, page: "home", ua: "Chrome 131 · Android", ver: "abc123", at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(doc(db(), "errori", "e1"), er()));
  await assertFails(getDoc(doc(db(U), "errori", "e1")));
  await assertFails(setDoc(doc(db(), "errori", "e2"), er({ email: "a@b.it" })));
  await assertFails(setDoc(doc(db(), "errori", "e3"), er({ msg: "x".repeat(301) })));
  await assertFails(setDoc(doc(db(), "errori", "e4"), er({ line: "12" })));
  await assertFails(updateDoc(doc(db(ADMIN), "errori", "e1"), { msg: "cambiato" }));
  await assertSucceeds(getDocs(collection(db(ADMIN), "errori")));
  await assertSucceeds(deleteDoc(doc(db(ADMIN), "errori", "e1")));
});

// --- Video
test("video: il creator crea solo in bozza o moderazione, mai pubblicato", async () => {
  await assertSucceeds(setDoc(doc(db(CR), "videos", "n1AAAAAAAAA"), vid(CR, "n1AAAAAAAAA")));
  await assertFails(setDoc(doc(db(CR), "videos", "n2AAAAAAAAA"), vid(CR, "n2AAAAAAAAA", { status: "approved" })));
  await assertFails(setDoc(doc(db(CR), "videos", "n3AAAAAAAAA"), vid(CR, "n3AAAAAAAAA", { views: 999 })));
  await assertFails(setDoc(doc(db(U), "videos", "n4AAAAAAAAA"), vid(U, "n4AAAAAAAAA")));
  await assertFails(setDoc(doc(db(CR), "videos", "n5AAAAAAAAA"), vid(CR, "altroAAAAAA")));
  await assertFails(setDoc(doc(db(CR), "videos", "corto"), vid(CR, "corto")));
  await assertFails(setDoc(doc(db(CR), "videos", "n6AAAAAAAAA"), vid(CR, "n6AAAAAAAAA", { rightsOk: false })));
});
test("video: lo stesso link YouTube non entra due volte", async () => {
  await assertSucceeds(getDoc(doc(db(CR), "videos", "nuovoAAAAAA")));
  await assertFails(getDoc(doc(db(null), "videos", "nuovoAAAAAA")));
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "roles", "creator2"), { role: "creator", suspended: false }));
  await assertFails(setDoc(doc(db("creator2"), "videos", PUB), vid("creator2", PUB)));
});
test("video: modificare un video pubblicato lo rimanda in moderazione", async () => {
  await assertFails(updateDoc(doc(db(CR), "videos", PUB), { title: "Nuovo titolo", updated: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db(CR), "videos", PUB), { title: "Nuovo titolo", status: "review", updated: serverTimestamp() }));
});
test("video: visibili al pubblico solo se approvati e già usciti", async () => {
  await assertSucceeds(getDoc(doc(db(null), "videos", PUB)));
  await assertFails(getDoc(doc(db(null), "videos", PROG)));
  await assertFails(getDoc(doc(db(U), "videos", MOD)));
  await assertSucceeds(getDoc(doc(db(CR), "videos", MOD)));
  await assertSucceeds(getDocs(query(collection(db(null), "videos"), where("status", "==", "approved"), where("publishAt", "<=", Timestamp.fromMillis(Date.now() - 120000)))));
  await assertFails(getDocs(query(collection(db(null), "videos"), where("status", "==", "approved"))));
});
test("video: visualizzazioni solo +1, e solo sui pubblicati", async () => {
  await assertSucceeds(updateDoc(doc(db(null), "videos", PUB), { views: increment(1) }));
  await assertFails(updateDoc(doc(db(null), "videos", PUB), { views: 500 }));
  await assertFails(updateDoc(doc(db(U), "videos", MOD), { views: increment(1) }));
});
test("moderazione: solo l'admin approva", async () => {
  await assertFails(updateDoc(doc(db(CR), "videos", MOD), { status: "approved", updated: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db(ADMIN), "videos", MOD), { status: "approved", modNote: "", updated: serverTimestamp() }));
});
test("un video rimosso dall'admin non può essere rimesso dal creator", async () => {
  await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), "videos", MOD), { status: "removed" }));
  await assertFails(updateDoc(doc(db(CR), "videos", MOD), { status: "review", updated: serverTimestamp() }));
});

// --- Like e commenti
test("like: utente attivo, solo per sé, solo su video pubblicati", async () => {
  await assertSucceeds(setDoc(doc(db(U), "videos", PUB, "likes", U), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(db(U), "videos", PUB, "likes", U2), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(db(U), "videos", MOD, "likes", U), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(db(SUS), "videos", PUB, "likes", SUS), { at: serverTimestamp() }));
});
const cm = (uid, o = {}) => ({ uid, name: "Utente", photo: "", text: "Bel corto!", hidden: false, created: serverTimestamp(), ...o });
test("commenti: scritti a proprio nome, non da sospesi, non nascosti in partenza", async () => {
  await assertSucceeds(setDoc(doc(db(U), "videos", PUB, "comments", "c1"), cm(U)));
  await assertFails(setDoc(doc(db(U), "videos", PUB, "comments", "c2"), cm(U2)));
  await assertFails(setDoc(doc(db(SUS), "videos", PUB, "comments", "c3"), cm(SUS)));
  await assertFails(setDoc(doc(db(U), "videos", PUB, "comments", "c4"), cm(U, { text: "" })));
});
test("commenti: il creator del video li nasconde e li cancella, gli altri no", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "videos", PUB, "comments", "c9"), { ...cm(U), created: past }));
  await assertFails(updateDoc(doc(db(U2), "videos", PUB, "comments", "c9"), { hidden: true }));
  await assertSucceeds(updateDoc(doc(db(CR), "videos", PUB, "comments", "c9"), { hidden: true }));
  await assertFails(getDoc(doc(db(U2), "videos", PUB, "comments", "c9")));
  await assertSucceeds(getDoc(doc(db(U), "videos", PUB, "comments", "c9")));
  await assertFails(deleteDoc(doc(db(U2), "videos", PUB, "comments", "c9")));
  await assertSucceeds(deleteDoc(doc(db(CR), "videos", PUB, "comments", "c9")));
});



// --- «Elimina il mio account»
test("eliminazione: ognuno cancella i propri dati, non quelli degli altri", async () => {
  await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
    await setDoc(doc(d, "users", U), { name: "U", updated: past }); await setDoc(doc(d, "accounts", U), { email: "user1@example.com", name: "U", created: past });
    await setDoc(doc(d, "userdata", U), { mylist: [], history: {}, updated: past });
    await setDoc(doc(d, "channels", CR), { name: "C", updated: past }); });
  await assertFails(deleteDoc(doc(db(U2), "users", U)));
  await assertFails(deleteDoc(doc(db(U2), "accounts", U)));
  await assertSucceeds(deleteDoc(doc(db(U), "users", U)));
  await assertSucceeds(deleteDoc(doc(db(U), "accounts", U)));
  await assertSucceeds(deleteDoc(doc(db(U), "userdata", U)));
  await assertSucceeds(deleteDoc(doc(db(U2), "creatorRequests", U2)));
  await assertFails(deleteDoc(doc(db(U), "channels", CR)));
  await assertSucceeds(deleteDoc(doc(db(CR), "channels", CR)));
  await assertFails(deleteDoc(doc(db(U), "roles", U)));
});
test("eliminazione: ritrovare solo i propri like e commenti su tutti i video", async () => {
  await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
    await setDoc(doc(d, "videos", PUB, "likes", U), { at: past, uid: U });
    await setDoc(doc(d, "videos", PUB, "comments", "k1"), { uid: U, name: "U", photo: "", text: "ciao", hidden: true, created: past }); });
  await assertSucceeds(getDocs(query(collectionGroup(db(U), "likes"), where("uid", "==", U))));
  await assertSucceeds(getDocs(query(collectionGroup(db(U), "comments"), where("uid", "==", U))));
  await assertFails(getDocs(query(collectionGroup(db(U2), "comments"), where("uid", "==", U))));
  await assertSucceeds(deleteDoc(doc(db(CR), "videos", PUB, "likes", U)));
});
test("eliminazione: anche un creator sospeso cancella i propri video, non quelli altrui", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "videos", "susAAAAAAAA"), { ...vid(SUS, "susAAAAAAAA"), status: "suspended", created: past, updated: past }));
  await assertFails(deleteDoc(doc(db(U), "videos", "susAAAAAAAA")));
  await assertSucceeds(deleteDoc(doc(db(SUS), "videos", "susAAAAAAAA")));
});
test("like: con il proprio uid, non con quello di altri", async () => {
  await assertSucceeds(setDoc(doc(db(U), "videos", PUB, "likes", U), { at: serverTimestamp(), uid: U }));
  await assertFails(setDoc(doc(db(U2), "videos", PUB, "likes", U2), { at: serverTimestamp(), uid: U }));
});

// --- Contatti dai moduli del sito
const lead = (extra = {}) => ({ kind: "sponsor", tipo: "Pubblicità e sponsor", nome: "Bar Centrale", mail: "info@barcentrale.it", tel: "", area: "Spot nelle pause", link: "", msg: "AZIENDA: Bar Centrale\nFormato: Spot", status: "nuovo", created: serverTimestamp(), ...extra });
test("contatti: chiunque invia un modulo, anche senza account", async () => {
  await assertSucceeds(addDoc(collection(db(null), "contatti"), lead()));
  await assertSucceeds(addDoc(collection(db(U), "contatti"), lead({ kind: "programma", tipo: "Proposta di programma" })));
});
test("contatti: dati controllati (tipo, email, lunghezze, stato iniziale)", async () => {
  await assertFails(addDoc(collection(db(null), "contatti"), lead({ kind: "spam" })));
  await assertFails(addDoc(collection(db(null), "contatti"), lead({ mail: "non-una-email" })));
  await assertFails(addDoc(collection(db(null), "contatti"), lead({ msg: "x".repeat(4001) })));
  await assertFails(addDoc(collection(db(null), "contatti"), lead({ status: "chiuso" })));
  await assertFails(addDoc(collection(db(null), "contatti"), lead({ extra: "campo in più" })));
  await assertFails(addDoc(collection(db(null), "contatti"), lead({ created: past })));
});
test("contatti: li leggono e gestiscono solo gli admin", async () => {
  await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), "contatti", "L1"), { ...lead(), created: past }));
  const ref = { id: "L1" };
  await assertFails(getDoc(doc(db(null), "contatti", ref.id)));
  await assertFails(getDoc(doc(db(U), "contatti", ref.id)));
  await assertFails(getDocs(collection(db(CR), "contatti")));
  await assertFails(updateDoc(doc(db(U), "contatti", ref.id), { status: "chiuso" }));
  await assertSucceeds(getDocs(collection(db(ADMIN), "contatti")));
  await assertSucceeds(updateDoc(doc(db(ADMIN), "contatti", ref.id), { status: "in corso", note: "Richiamare lunedì" }));
  await assertFails(updateDoc(doc(db(ADMIN), "contatti", ref.id), { msg: "modificato" }));
  await assertSucceeds(deleteDoc(doc(db(ADMIN), "contatti", ref.id)));
});
