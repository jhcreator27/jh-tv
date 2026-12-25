/* Dirette annunciate (programmate/{uid}): regole provate con l'emulatore vero. Solo nomi di prova. */
import { test, before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, setDoc, deleteDoc, collection, getDocs, Timestamp } from "firebase/firestore";
const U = "prova-utente", CR = "prova-creator";
let env;
const db = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
before(async () => { env = await initializeTestEnvironment({ projectId: "demo-jhtv-prog", firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") } }); });
beforeEach(async () => { await env.clearFirestore(); await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "roles", CR), { role: "creator" })); });
after(() => env.cleanup());
const pr = (ore, x = {}) => ({ name: "Canale", title: "Prossima diretta", logoUrl: "", at: Timestamp.fromMillis(Date.now() + ore * 3600e3), ...x });

test("dirette annunciate: le scrive solo il creator, con una data futura entro due mesi", async () => {
  await assertFails(setDoc(doc(db(), "programmate", CR), pr(5)));
  await assertFails(setDoc(doc(db(U), "programmate", U), pr(5)));
  await assertFails(setDoc(doc(db(CR), "programmate", U), pr(5)));
  await assertFails(setDoc(doc(db(CR), "programmate", CR), pr(-1)));
  await assertFails(setDoc(doc(db(CR), "programmate", CR), pr(24 * 70)));
  await assertFails(setDoc(doc(db(CR), "programmate", CR), pr(5, { altro: 1 })));
  await assertSucceeds(setDoc(doc(db(CR), "programmate", CR), pr(5)));
  await assertSucceeds(setDoc(doc(db(CR), "programmate", CR), pr(48)));
  await assertSucceeds(getDocs(collection(db(), "programmate")));
  await assertFails(deleteDoc(doc(db(U), "programmate", CR)));
  await assertSucceeds(deleteDoc(doc(db(CR), "programmate", CR)));
});
