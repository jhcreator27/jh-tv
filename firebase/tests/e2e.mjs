// Prova completa nel browser con gli emulatori Firebase (accesso, database, file).
// Uso (dalla cartella firebase/): npm run e2e
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc } from "firebase/firestore";
import assert from "node:assert/strict";

const ROOT = new URL("../../", import.meta.url).pathname, PORT = 8765, BASE = `http://127.0.0.1:${PORT}`;
const CFG = `window.JHTV_FIREBASE={apiKey:"demo-key",authDomain:"demo-jhtv.firebaseapp.com",projectId:"demo-jhtv",storageBucket:"demo-jhtv.appspot.com",appId:"1:1:web:1",emulator:true};`;
let fails = 0; const pages = {}; const NAV = { waitUntil: "domcontentloaded", timeout: 60000 };
const step = async (name, fn) => { try { await fn(); console.log("OK   " + name); } catch (e) { fails++; console.log("FAIL " + name + "\n     " + String(e.message).split("\n")[0]);
  for (const [n, p] of Object.entries(pages)) { try { console.log("     [" + n + "] " + p.url() + " :: " + (await p.evaluate(() => (document.querySelector("#accBox")||document.querySelector("main")||document.body).innerText.replace(/\s+/g, " ").slice(0, 400)))); } catch (x) {} } } };

const srv = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
await new Promise(r => setTimeout(r, 1200));
const env = await initializeTestEnvironment({ projectId: "demo-jhtv", firestore: { host: "127.0.0.1", port: 8080 } });
const seed = async (fn) => { let out; await env.withSecurityRulesDisabled(async c => { out = await fn(c.firestore()); }); return out; };
const browser = await chromium.launch();
const errors = [], NTFY = [];
import { mkdirSync } from "node:fs";
mkdirSync(new URL("../shots/", import.meta.url), { recursive: true });
async function shot(page, name) { // schermate desktop e smartphone per il controllo visivo
  for (const [w, hgt, tag] of [[1280, 900, "desktop"], [390, 844, "mobile"]]) {
    await page.setViewportSize({ width: w, height: hgt }); await page.waitForTimeout(400);
    const buf = await page.screenshot({ path: new URL(`../shots/${name}-${tag}.jpg`, import.meta.url).pathname, type: "jpeg", quality: 55, fullPage: tag !== "mobile" });
    if (process.env.SHOTS_LOG) console.log(`SHOT ${name}-${tag} ${buf.toString("base64")}`); // leggibili anche dal registro dell'azione
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

async function user(name) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route("**/js/jhtv-firebase-config.js*", r => r.fulfill({ contentType: "text/javascript", body: CFG }));
  await ctx.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
  await ctx.route(/ntfy\.sh/, r => { NTFY.push({ method: r.request().method(), url: r.request().url(), body: r.request().postData() || "", headers: r.request().headers() }); r.fulfill({ status: 200, body: "{}" }); });
  await ctx.route(/youtube\.com|youtube-nocookie\.com|ytimg\.com|googlesyndication|doubleclick/, r => r.abort());
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(name + ": " + e.message));
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") console.log("     (" + name + " console) " + m.text().slice(0, 300)); });
  pages[name] = page;
  page.on("dialog", d => d.accept(d.type() === "prompt" ? "Motivo di prova" : undefined));
  return { ctx, page };
}
async function login(page, url, who) {
  await page.goto(BASE + url, NAV);
  await page.waitForFunction(() => typeof window.__jhtvTestLogin === "function", null, { timeout: 30000 });
  const uid = await page.evaluate(async (w) => (await window.__jhtvTestLogin(w, "Utente " + w)).user.uid, who);
  return uid;
}

try {
  const A = await user("admin"), C = await user("creator"), U = await user("utente");
  let adminUid, crUid, videoId;

  await step("admin: dopo l'accesso il pannello si apre solo con il ruolo admin", async () => {
    adminUid = await login(A.page, "/admin.html", "admin1");
    await A.page.getByText("Accesso negato").waitFor({ timeout: 15000 });
    await seed(db => setDoc(doc(db, "roles", adminUid), { role: "admin", suspended: false }));
    await A.page.reload(NAV);
    await A.page.getByRole("tab", { name: "Richieste Creator" }).waitFor({ timeout: 15000 });
  });

  await step("utente: accesso Google dal profilo, account personale", async () => {
    crUid = await login(C.page, "/index.html#profilo", "creator1");
    await C.page.locator("#accBox .badge", { hasText: "Account personale" }).waitFor({ timeout: 20000 });
    const acc = await seed(db => getDoc(doc(db, "accounts", crUid)));
    assert.equal(acc.data().email, "creator1@example.com");
  });

  await step("utente: richiesta per diventare Creator", async () => {
    await C.page.locator("#accBox summary", { hasText: "Diventa Creator" }).click({ timeout: 20000 });
    await C.page.locator("#accBox input[name=ch]").fill("Canale di Prova", { timeout: 20000 });
    await C.page.locator("#accBox textarea[name=desc]").fill("Cortometraggi d'animazione girati a Palermo");
    await C.page.getByRole("button", { name: "Invia la richiesta" }).click();
    await C.page.getByText("In revisione").waitFor({ timeout: 15000 });
    for (let i = 0; i < 50 && !NTFY.some(x => x.method === "POST"); i++) await new Promise(r => setTimeout(r, 100));
    const posts = NTFY.filter(x => x.method === "POST"); NTFY.length = 0; NTFY.push(...posts);
    assert.equal(NTFY.length, 1, "un avviso all'amministrazione (ricevuti: " + posts.length + ")");
    assert.match(NTFY[0].url, /^https:\/\/ntfy\.sh\/jhtv-richieste-/);
    assert.match(NTFY[0].body, /nuova richiesta/i);
    assert.ok(!NTFY[0].body.includes("creator1@example.com") && !NTFY[0].body.includes("Canale di Prova"), "niente dati personali nell'avviso");
    assert.equal(NTFY[0].headers.click, "https://jhtv.eu/admin.html#richieste");
    await C.page.locator("#accBox").scrollIntoViewIfNeeded(); await shot(C.page, "1-profilo-account");
  });

  await step("JH STUDIO chiuso a chi non è Creator", async () => {
    await C.page.goto(BASE + "/jhstudio.html", NAV);
    await C.page.getByText("Riservato ai Creator").waitFor({ timeout: 20000 });
  });

  await step("admin: approva la richiesta (ruolo e canale creati)", async () => {
    await A.page.getByRole("tab", { name: "Richieste Creator" }).click();
    await A.page.getByText("Canale di Prova").waitFor({ timeout: 15000 });
    await A.page.locator(".row").getByRole("button", { name: "Approva" }).first().click(); await A.page.locator("dialog .bt.main").click();
    await A.page.getByText("è ora un Creator").waitFor({ timeout: 15000 });
    const r = await seed(db => getDoc(doc(db, "roles", crUid)));
    assert.equal(r.data().role, "creator");
    assert.equal((await seed(db => getDoc(doc(db, "channels", crUid)))).data().name, "Canale di Prova");
  });

  await step("creator: JH STUDIO, personalizza il canale", async () => {
    await C.page.goto(BASE + "/jhstudio.html#canale", NAV); await C.page.reload(NAV);
    await C.page.getByRole("tab", { name: "Canale" }).waitFor({ timeout: 20000 });
    await C.page.getByRole("tab", { name: "Canale" }).click();
    await C.page.getByLabel("Descrizione").fill("Il canale dei corti di prova.");
    await C.page.getByLabel("Indirizzo del logo").fill("https://example.com/logo.png");
    await C.page.getByLabel("Il tuo link da condividere").fill("@Corti.Prova");
    await C.page.getByRole("button", { name: "Salva il canale" }).click();
    await C.page.getByText("Canale salvato.").waitFor({ timeout: 20000 });
    const ch = (await seed(db => getDoc(doc(db, "channels", crUid)))).data();
    assert.equal(ch.description, "Il canale dei corti di prova.");
    assert.equal(ch.logoUrl, "https://example.com/logo.png");
    assert.equal(ch.handle, "corti.prova");
    assert.equal((await seed(db => getDoc(doc(db, "handles", "corti.prova")))).data().owner, crUid);
  });

  await step("pubblico: il link jhtv.eu/@nome apre il canale del creator", async () => {
    await U.page.goto(BASE + "/canale.html?h=corti.prova", NAV);
    await U.page.getByRole("button", { name: "Condividi il canale" }).waitFor({ timeout: 20000 });
    await U.page.getByText("@corti.prova").waitFor();
    await U.page.goto(BASE + "/canale.html?h=nessuno.qui", NAV);
    await U.page.getByText("Canale non trovato").waitFor({ timeout: 20000 });
  });

  await step("diretta: il creator la avvia da JH STUDIO, compare in Diretta TV con la chat, sparisce quando termina", async () => {
    await C.page.getByRole("tab", { name: "Diretta" }).click();
    await C.page.getByLabel("Titolo della diretta").fill("Prova in diretta");
    await C.page.getByLabel("Link della diretta YouTube").fill("https://www.youtube.com/live/dQw4w9WgXcQ");
    await C.page.getByRole("button", { name: "● Avvia la diretta" }).click();
    await C.page.getByRole("button", { name: "■ Termina la diretta" }).waitFor({ timeout: 20000 });
    const live = await seed(db => getDoc(doc(db, "lives", crUid)));
    assert.equal(live.data().title, "Prova in diretta"); assert.equal(live.data().vid, "dQw4w9WgXcQ");
    await U.page.goto(BASE + "/index.html#top", NAV);
    const ch = U.page.locator("#crLives a.crl");
    await ch.waitFor({ timeout: 20000 });
    assert.match(await ch.innerText(), /Prova in diretta/); assert.match(await ch.innerText(), /IN DIRETTA/);
    await ch.click();
    await U.page.getByRole("heading", { name: "Prova in diretta" }).waitFor({ timeout: 20000 });
    await U.page.getByText("Accedi per scrivere in chat").waitFor();
    await login(U.page, new URL(U.page.url()).pathname + new URL(U.page.url()).search, "fan1");
    await U.page.getByLabel("Messaggio").fill("Ciao dalla prova!", { timeout: 20000 });
    await U.page.getByRole("button", { name: "Invia" }).click();
    await C.page.getByText("Ciao dalla prova!").waitFor({ timeout: 20000 });
    await C.page.getByRole("button", { name: "■ Termina la diretta" }).click();
    await C.page.getByRole("button", { name: "● Avvia la diretta" }).waitFor({ timeout: 20000 });
    await U.page.getByText("La diretta è terminata").waitFor({ timeout: 20000 });
    assert.equal((await seed(db => getDoc(doc(db, "lives", crUid)))).exists(), false);
    await U.page.goto(BASE + "/index.html#top", NAV); await U.page.waitForTimeout(3000);
    assert.equal(await U.page.locator("#crLives a.crl").count(), 0);
  });

  await step("creator: aggiunge un video con il link YouTube e lo invia in revisione", async () => {
    await C.page.getByRole("tab", { name: "Video" }).click();
    await C.page.getByRole("button", { name: "＋ Aggiungi un video" }).click();
    await C.page.getByLabel("Link del video YouTube").fill("https://youtu.be/dQw4w9WgXc0?si=prova");
    await C.page.getByLabel("Durata (facoltativa)").fill("12:30");
    await C.page.locator("#vedit").getByLabel("Titolo").fill("Il mio primo corto");
    await C.page.locator("#vedit .cats label", { hasText: "Animazione" }).click();
    await C.page.getByRole("button", { name: "Invia per la pubblicazione" }).click();
    await C.page.getByText("Conferma di avere i diritti sul video.").waitFor({ timeout: 10000 });
    await C.page.locator("#vedit label", { hasText: "Il video è mio" }).click();
    await shot(C.page, "2-studio-carica");
    await C.page.getByRole("button", { name: "Invia per la pubblicazione" }).click();
    await C.page.locator(".row", { hasText: "Il mio primo corto" }).getByText("In revisione").waitFor({ timeout: 30000 });
    await shot(C.page, "3-studio-video");
    assert.equal((await seed(db => getDoc(doc(db, "videos", "dQw4w9WgXc0")))).data().yt, "dQw4w9WgXc0");
  });

  await step("creator: lo stesso link non si aggiunge due volte", async () => {
    await C.page.getByRole("button", { name: "＋ Aggiungi un video" }).click();
    await C.page.getByLabel("Link del video YouTube").fill("https://www.youtube.com/watch?v=dQw4w9WgXc0");
    await C.page.locator("#vedit").getByLabel("Titolo").fill("Doppione");
    await C.page.locator("#vedit .cats label", { hasText: "Animazione" }).click();
    await C.page.locator("#vedit label", { hasText: "Il video è mio" }).click();
    await C.page.getByRole("button", { name: "Invia per la pubblicazione" }).click();
    await C.page.getByText("Questo video è già su JH TV.").waitFor({ timeout: 15000 });
    await C.page.getByRole("button", { name: "Annulla" }).click();
  });

  await step("il pubblico non vede il video prima dell'approvazione", async () => {
    await U.page.goto(BASE + "/canale.html?c=" + crUid, NAV);
    await U.page.getByText("Questo canale non ha ancora pubblicato video.").waitFor({ timeout: 20000 });
  });

  await step("admin: approva il video in moderazione", async () => {
    await A.page.getByRole("tab", { name: "Moderazione" }).click();
    await A.page.getByText("Il mio primo corto").waitFor({ timeout: 15000 });
    await shot(A.page, "4-admin-moderazione");
    await A.page.locator(".row", { hasText: "Il mio primo corto" }).getByRole("button", { name: "Approva" }).click();
    await A.page.getByText("Stato aggiornato: Pubblicato.").waitFor({ timeout: 15000 });
  });

  await step("pubblico: il video compare nel canale e si apre la pagina con il player", async () => {
    await new Promise(r => setTimeout(r, 2500)); // la lista pubblica esclude gli ultimi 2 minuti: aspettiamo l'orario di uscita
    await seed(async db => { const { Timestamp, updateDoc, collection, getDocs } = await import("firebase/firestore"); const s = await getDocs(collection(db, "videos")); for (const d of s.docs) { videoId = d.id; await updateDoc(d.ref, { publishAt: Timestamp.fromMillis(Date.now() - 600000) }); } });
    await U.page.goto(BASE + "/canale.html?c=" + crUid, NAV);
    await U.page.locator(".crc", { hasText: "Il mio primo corto" }).click();
    assert.match(await U.page.locator("iframe.player").getAttribute("src"), /youtube-nocookie\.com\/embed\/dQw4w9WgXc0/);
    await U.page.getByRole("heading", { name: "Il mio primo corto" }).waitFor();
  });

  await step("visualizzazione contata una volta", async () => {
    await new Promise(r => setTimeout(r, 1500));
    assert.equal((await seed(db => getDoc(doc(db, "videos", videoId)))).data().views, 1);
    await U.page.reload(NAV); await new Promise(r => setTimeout(r, 1500));
    assert.equal((await seed(db => getDoc(doc(db, "videos", videoId)))).data().views, 1);
  });

  let fanUid;
  await step("utente: mi piace e commento", async () => {
    fanUid = await login(U.page, "/canale.html?v=" + videoId, "fan1");
    await U.page.getByRole("button", { name: "Pubblica commento" }).waitFor({ timeout: 20000 });
    await U.page.getByRole("button", { name: /Mi piace/ }).click();
    await U.page.getByRole("button", { name: /Mi piace · 1/ }).waitFor({ timeout: 15000 });
    await U.page.getByLabel("Il tuo commento").fill("Bellissimo corto!");
    await U.page.getByRole("button", { name: "Pubblica commento" }).click();
    await U.page.locator(".cmt", { hasText: "Bellissimo corto!" }).waitFor({ timeout: 15000 });
    await shot(U.page, "5-video-pubblico");
  });

  await step("creator: statistiche e moderazione dei commenti in JH STUDIO", async () => {
    await C.page.getByRole("tab", { name: "Statistiche" }).click();
    await C.page.getByText("1 visualizzazione · 1 mi piace · 1 commento").waitFor({ timeout: 20000 });
    await shot(C.page, "6-studio-statistiche");
    await C.page.getByRole("tab", { name: "Commenti" }).click();
    await C.page.locator(".cmt", { hasText: "Bellissimo corto!" }).getByRole("button", { name: "Nascondi" }).click();
    await C.page.locator(".cmt.hid", { hasText: "Bellissimo corto!" }).waitFor({ timeout: 15000 });
    await U.page.reload(NAV);
    await U.page.getByText("Ancora nessun commento").waitFor({ timeout: 20000 });
  });

  await step("On Demand: fila «Dai creator di JH TV»", async () => {
    await U.page.goto(BASE + "/index.html#ondemand", NAV);
    await U.page.locator(".crrail .crc", { hasText: "Il mio primo corto" }).waitFor({ timeout: 30000 });
    await U.page.locator(".crrail").scrollIntoViewIfNeeded(); await shot(U.page, "7-ondemand-creator");
    await U.page.goto(BASE + "/canale.html?c=" + crUid, NAV); await U.page.locator(".crc").first().waitFor({ timeout: 20000 }); await shot(U.page, "8-canale-pubblico");
  });

  await step("On Demand: il video del creator si trova con la ricerca e si apre nella pagina video del sito", async () => {
    await U.page.goto(BASE + "/index.html#ondemand", NAV);
    await U.page.locator(".crrail").waitFor({ timeout: 30000 }); // i video dei creator sono stati caricati
    await U.page.locator("#odq").fill("primo corto");
    await U.page.locator("#odlist", { hasText: "Il mio primo corto" }).waitFor({ timeout: 20000 });
    await U.page.goto(BASE + "/index.html#guarda/" + videoId, NAV);
    await U.page.locator("#wcrlink").waitFor({ timeout: 30000 });
    assert.equal(await U.page.locator("#wcrlink").getAttribute("href"), "./canale.html?c=" + encodeURIComponent(crUid));
  });

  await step("il video del creator non entra da solo nel palinsesto", async () => {
    const r = await U.page.evaluate((id) => {
      // cerca l'ID nello stato del motore e nei programmi di oggi e dei prossimi giorni su tutti i canali
      const where = [], seen = new WeakSet();
      (function walk(v, path) { if (!v || typeof v !== "object" || seen.has(v) || where.length > 5) return; seen.add(v);
        const ent = v instanceof Map ? [...v.entries()] : v instanceof Set ? [...v].map((x, k) => [k, x]) : Object.entries(v);
        for (const [k, x] of ent) { if (x === id) where.push(path + "." + k); else walk(x, path + "." + k); } })(jh3State(), "JH3");
      const days = [];
      for (const ch of ["jhtv", "azione", "news", "avventura", "animazione", "commedia"]) for (let d = 0; d < 4; d++) {
        try { const L = itemsFor(new Date(Date.now() + d * 86400000), ch) || []; if (JSON.stringify(L).includes(id)) days.push(ch + "+" + d); } catch (e) { days.push("errore " + ch + ": " + e.message); }
      }
      return { inLib: window.jhLib().some(x => x.vid === id && x.src === "creator"), where, days };
    }, videoId);
    assert.equal(r.inLib, true, "il video deve essere nel catalogo On Demand");
    assert.deepEqual(r.days, [], "nei programmi: " + r.days.join(", "));
    assert.deepEqual(r.where, [], "nello stato del motore: " + r.where.join(", "));
  });

  await step("admin: «Proponi per la TV» apre la conferma Google per la Libreria", async () => {
    await A.page.getByRole("tab", { name: "Moderazione" }).click();
    await A.page.getByRole("button", { name: "Pubblicati", exact: true }).click();
    await A.page.locator(".row", { hasText: "Il mio primo corto" }).getByRole("button", { name: "Proponi per la TV" }).click();
    const url = new URL((await A.page.evaluate(() => window.__opened)).pop());
    assert.equal(url.origin, "https://script.google.com");
    assert.equal(url.searchParams.get("action"), "add"); assert.equal(url.searchParams.get("creator"), "1");
    assert.equal(url.searchParams.get("seconds"), "750"); assert.equal(url.searchParams.get("url"), "https://youtu.be/" + videoId);
    assert.equal(url.searchParams.get("channel"), "Canale di Prova");
  });

  await step("admin: sospende l'utente, che non può più commentare", async () => {
    await A.page.getByRole("tab", { name: "Account" }).click();
    await A.page.locator(".row", { hasText: "fan1@example.com" }).getByRole("button", { name: "Sospendi" }).click(); await A.page.locator("dialog .bt.main").click();
    await A.page.getByText("Account sospeso").first().waitFor({ timeout: 15000 });
    await shot(A.page, "9-admin-account");
    await U.page.goto(BASE + "/canale.html?v=" + videoId, NAV);
    await U.page.getByText("Il tuo account è sospeso: non puoi commentare.").waitFor({ timeout: 20000 });
  });

  await step("admin: sospendere un creator toglie i suoi video dal pubblico", async () => {
    await A.page.locator(".row", { hasText: "creator1@example.com" }).getByRole("button", { name: "Sospendi" }).click(); await A.page.locator("dialog .bt.main").click();
    await A.page.getByText("1 video aggiornati").waitFor({ timeout: 15000 });
    const ctx = await browser.newContext(); await ctx.route("**/js/jhtv-firebase-config.js*", r => r.fulfill({ contentType: "text/javascript", body: CFG }));
    const p = await ctx.newPage(); await p.goto(BASE + "/canale.html?v=" + videoId, NAV);
    await p.getByText("Video non disponibile").waitFor({ timeout: 20000 }); await ctx.close();
  });

  await step("«Elimina il mio account»: l'utente cancella tutti i suoi dati (anche se sospeso)", async () => {
    const likeBefore = await seed(db => getDoc(doc(db, "videos", videoId, "likes", fanUid)));
    assert.ok(likeBefore.exists() && likeBefore.data().uid === fanUid, "il like registra chi lo ha messo");
    await U.page.goto(BASE + "/index.html#profilo", NAV);
    await U.page.getByText("Privacy e dati").click();
    await U.page.getByRole("button", { name: "Elimina il mio account" }).click();
    await U.page.getByText("Account eliminato").waitFor({ timeout: 30000 });
    for (const c of ["users", "accounts", "userdata"]) assert.equal((await seed(db => getDoc(doc(db, c, fanUid)))).exists(), false, c);
    assert.equal((await seed(db => getDoc(doc(db, "videos", videoId, "likes", fanUid)))).exists(), false, "like");
    const { collectionGroup, query, where, getDocs } = await import("firebase/firestore");
    assert.equal((await seed(db => getDocs(query(collectionGroup(db, "comments"), where("uid", "==", fanUid))))).size, 0, "commenti");
  });

  await step("«Elimina il mio account»: il creator cancella anche canale e video", async () => {
    await C.page.goto(BASE + "/index.html#profilo", NAV);
    await C.page.getByText("Privacy e dati").click();
    await C.page.getByRole("button", { name: "Elimina il mio account" }).click();
    await C.page.getByText("Account eliminato").waitFor({ timeout: 30000 });
    assert.equal((await seed(db => getDoc(doc(db, "videos", videoId)))).exists(), false, "video");
    assert.equal((await seed(db => getDoc(doc(db, "channels", crUid)))).exists(), false, "canale");
    assert.equal((await seed(db => getDoc(doc(db, "creatorRequests", crUid)))).exists(), false, "richiesta");
  });

  await step("visitatore senza account: richiesta di pubblicità, arriva nel pannello Admin", async () => {
    const V = await user("visitatore");
    await V.page.goto(BASE + "/index.html#pubblicita", NAV);
    await V.page.waitForFunction(() => typeof window.jhSendLead === "function", null, { timeout: 30000 });
    NTFY.length = 0;
    await V.page.locator('[data-afmt="Serata speciale"]').click();
    await V.page.fill("#aaz", "Bar di Prova"); await V.page.fill("#aref", "Mario Rossi"); await V.page.fill("#amail", "mario@example.com");
    await V.page.getByRole("button", { name: "Richiedi la proposta gratuita" }).click();
    await V.page.getByText("Richiesta inviata!").waitFor({ timeout: 20000 });
    await shot(V.page, "5-pubblicita-inviata");
    for (let i = 0; i < 50 && !NTFY.some(x => x.method === "POST"); i++) await new Promise(r => setTimeout(r, 100));
    const posts = NTFY.filter(x => x.method === "POST");
    assert.equal(posts.length, 1, "un avviso all'amministrazione");
    assert.ok(!posts[0].body.includes("mario@example.com") && !posts[0].body.includes("Bar di Prova"), "niente dati personali nell'avviso");
    assert.equal(posts[0].headers.click, "https://jhtv.eu/admin.html#contatti");
    const { collection, getDocs } = await import("firebase/firestore");
    const all = await seed(db => getDocs(collection(db, "contatti")));
    assert.equal(all.size, 1); const r = all.docs[0].data();
    assert.equal(r.kind, "sponsor"); assert.equal(r.area, "Serata speciale"); assert.equal(r.status, "nuovo"); assert.match(r.msg, /Bar di Prova/);
    await A.page.getByRole("tab", { name: "Contatti" }).click();
    await A.page.getByText("Mario Rossi").waitFor({ timeout: 15000 });
    await A.page.getByRole("button", { name: "Prendi in carico" }).click();
    for (let i = 0; i < 50; i++) { if ((await seed(db => getDoc(doc(db, "contatti", all.docs[0].id)))).data().status === "in corso") break; await new Promise(r => setTimeout(r, 100)); }
    assert.equal((await seed(db => getDoc(doc(db, "contatti", all.docs[0].id)))).data().status, "in corso");
    await shot(A.page, "6-admin-contatti");
    await V.ctx.close();
  });

  await step("JH NEWS: la redazione scrive e pubblica un articolo, il lettore lo trova in prima pagina e lo apre", async () => {
    await A.page.goto(BASE + "/redazione.html", NAV);
    await A.page.getByRole("link", { name: "Scrivi un articolo" }).click({ timeout: 20000 });
    await A.page.getByLabel("Titolo", { exact: true }).fill("Palermo, inaugurata la nuova biblioteca comunale");
    await A.page.locator("select[name=cat]").selectOption("palermo");
    await A.page.getByLabel("Sommario").fill("Apre al pubblico con 40 mila volumi e una sala per ragazzi.");
    await A.page.getByLabel("Testo dell'articolo").fill("Primo paragrafo.\n\n## Gli orari\n\nAperta tutti i giorni.");
    await A.page.getByLabel("Ultim'ora").check();
    await A.page.getByRole("button", { name: "Salva bozza" }).click();
    await A.page.getByText("Bozza salvata.").waitFor({ timeout: 20000 });
    await U.page.goto(BASE + "/news.html", NAV); await U.page.waitForTimeout(2500);
    assert.equal(await U.page.getByText("Palermo, inaugurata la nuova biblioteca comunale").count(), 0, "una bozza non si vede sul giornale");
    await A.page.getByRole("button", { name: "Pubblica", exact: true }).click();
    await A.page.getByText("Pubblicato: è già sul giornale.").waitFor({ timeout: 20000 });
    await U.page.locator(".nx-lead h2 a", { hasText: "nuova biblioteca" }).waitFor({ timeout: 20000 });
    await U.page.locator("#nxTicker").getByText("nuova biblioteca", { exact: false }).waitFor();
    await U.page.locator(".nx-lead h2 a").click();
    await U.page.getByRole("heading", { level: 1, name: "Palermo, inaugurata la nuova biblioteca comunale" }).waitFor({ timeout: 20000 });
    await U.page.getByRole("heading", { name: "Gli orari" }).waitFor();
    assert.ok(await U.page.locator(".nx-share a[href*='wa.me']").first().isVisible());
  });

  await step("JH Social: due persone e l'Admin, con le regole vere", async () => {
    const X = await user("social1"), Y = await user("social2"); for (const u of [X, Y]) await u.ctx.addInitScript(() => localStorage.setItem("jh_lang", '"it"'));
    const pausa = () => X.page.waitForTimeout(16500); // le regole vogliono 15 secondi tra una pubblicazione e l'altra
    const leggi = (...p) => seed(async (db) => (await getDoc(doc(db, ...p))).data()), finche = async (f, che) => { for (let i = 0; i < 100; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 150)); } assert.fail(che); };
    const entra = async (u, who) => { const uid = await login(u.page, "/social.html", who); await u.page.getByRole("button", { name: "Crea il tuo profilo" }).first().click({ timeout: 20000 }); await u.page.locator(".fin input[type=checkbox]").check(); await u.page.locator(".fin [type=submit]").click(); await finche(() => leggi("profili", uid), "profilo di " + who); return uid; };
    const x = await entra(X, "social1"), y = await entra(Y, "social2"); await pausa();
    await X.page.goto(BASE + "/social.html", NAV); await X.page.locator(".nuovo:visible").first().click(); await X.page.locator(".comp textarea").fill("Prima prova sul set #cinema"); await X.page.locator(".comp [type=submit]").click(); await X.page.locator(".comp").waitFor({ state: "detached", timeout: 15000 }); await X.page.waitForTimeout(5000); // gli altri lo leggono dopo il margine dell'orologio
    await Y.page.goto(BASE + "/social.html", NAV); const P = Y.page.locator(".post", { hasText: "Prima prova sul set" }).first(); await P.waitFor({ timeout: 20000 }); const id = await P.getAttribute("data-p");
    await P.locator(".cu").click(); await finche(async () => (await leggi("post", id)).nl === 1, "il like conta");
    await Y.page.goto(BASE + "/social.html#p/" + id, NAV); await Y.page.reload(NAV); await Y.page.locator(".cf textarea").fill("Ci vengo anch'io"); await Y.page.locator(".cf button").click(); await finche(async () => (await leggi("post", id)).nc === 1, "il commento conta");
    await Y.page.goto(BASE + "/social.html#u/" + x, NAV); await Y.page.reload(NAV); await Y.page.locator(".prof button[aria-pressed]").first().click({ timeout: 20000 }); await finche(async () => (await leggi("profili", x)).nf === 1, "il follower conta");
    await pausa(); await Y.page.goto(BASE + "/social.html#messaggi/" + x, NAV); await Y.page.reload(NAV); await Y.page.locator(".msf textarea").fill("Ciao, ti serve una mano?"); await Y.page.locator(".msf [type=submit]").click(); const ch = [x, y].sort().join("_"); await finche(async () => (await leggi("chat", ch))?.last === "Ciao, ti serve una mano?", "il messaggio parte");
    await X.page.goto(BASE + "/social.html#messaggi/" + y, NAV); await X.page.reload(NAV); await X.page.getByRole("button", { name: "Accetta" }).click({ timeout: 20000 }); await finche(async () => (await leggi("chat", ch)).ok === true, "la richiesta si accetta");
    await X.page.goto(BASE + "/social.html#avvisi", NAV); await X.page.reload(NAV); await X.page.locator(".avv li").nth(2).waitFor({ timeout: 20000 }); // like, commento, follower
    await Y.page.goto(BASE + "/social.html#p/" + id, NAV); await Y.page.reload(NAV); await Y.page.locator(".ph > .bi").click({ timeout: 20000 }); await Y.page.getByRole("menuitem", { name: "Segnala" }).click(); await Y.page.locator(".fin [type=submit]").click(); await finche(async () => (await leggi("post", id)).rep === 1, "la segnalazione conta");
    await A.page.goto(BASE + "/admin.html#social", NAV); await A.page.reload(NAV); await A.page.locator(".row.mod").getByRole("button", { name: "Togli", exact: true }).click({ timeout: 20000 }); await A.page.locator("dialog.chiedi .bt.main").click(); await A.page.locator(".row.mod").waitFor({ state: "detached", timeout: 15000 });
    assert.equal((await leggi("post", id)).at, null, "il post è tolto"); assert.equal((await leggi("segnalazioni", y + "_post_" + id)).stato, "chiusa");
    await Y.page.goto(BASE + "/social.html#u/" + y, NAV); await Y.page.reload(NAV); await Y.page.getByRole("button", { name: "Modifica il profilo" }).click({ timeout: 20000 }); await Y.page.locator(".fin summary", { hasText: "Privacy" }).click(); await Y.page.getByRole("button", { name: "Elimina il profilo social" }).click(); await finche(async () => !(await leggi("profili", y)), "il profilo si elimina");
    assert.equal((await leggi("profili", x)).nf, 0, "il conto dei follower scende"); assert.equal(await leggi("chat", ch), undefined, "la conversazione è cancellata");
    await X.ctx.close(); await Y.ctx.close();
  });

  await step("pagina privacy raggiungibile dal sito", async () => {
    await U.page.goto(BASE + "/privacy.html", NAV);
    await U.page.getByRole("heading", { name: /Informativa/ }).waitFor({ timeout: 15000 });
    await U.page.getByText("Elimina il mio account").first().waitFor();
  });

  await step("nessun errore JavaScript nelle pagine", async () => { assert.deepEqual(errors, []); });
} finally {
  await browser.close(); await env.cleanup(); srv.kill();
}
console.log(fails ? `\n${fails} passaggi falliti` : "\nProva completa superata");
process.exit(fails ? 1 : 0);
