/* Firebase finto per i controlli automatici (tests/smoke.py): database in memoria e utente già scelto.
   Servito al posto di firebase-app/auth/firestore.js. Dati iniziali in window.__DB, utente in window.__USER.
   shortcut: non applica le regole di sicurezza (le prova firebase/tests/ con gli emulatori veri). */
const D = (window.__STORE ||= new Map(Object.entries(window.__DB || {}))), subs = (window.__SUBS ||= new Set());
class TS { constructor(ms) { this.ms = ms; } toMillis() { return this.ms; } toDate() { return new Date(this.ms); } static fromMillis(m) { return new TS(m); } static fromDate(d) { return new TS(+d); } }
export const Timestamp = TS;
const T0 = Date.now(); // orari fissi: una data non cambia da una lettura all'altra, come nel database vero
const rev = (v) => v && typeof v === "object" && "$t" in v ? new TS(T0 + v.$t) : v;
const val = (v, old) => v && v.$now ? new TS(Date.now()) : v && "$inc" in Object(v) ? (old || 0) + v.$inc : v;
const read = (p) => { const x = D.get(p); if (!x) return undefined; const o = {}; for (const k in x) o[k] = rev(x[k]); return o; };
const cmp = (v) => v instanceof TS ? v.ms : v;
const snap = (p) => { const d = read(p); return { id: p.split("/").pop(), ref: { path: p }, exists: () => !!d, data: () => d }; };
const put = (p, d, merge) => { const o = read(p) || {}, n = merge ? { ...o } : {}; for (const k in d) { const [a, b] = k.split("."); if (b && merge) n[a] = { ...n[a], [b]: val(d[k]) }; else n[k] = val(d[k], o[k]); } D.set(p, n); fire(); };
const fire = () => setTimeout(() => subs.forEach(f => f()), 0);
const list = (q) => { let L = [...D.keys()].filter(p => q.group ? p.split("/").at(-2) === q.group : p.startsWith(q.path + "/") && !p.slice(q.path.length + 1).includes("/")).map(snap);
  for (const c of q.c || []) {
    if (c.w) { const [f, op, v] = c.w; L = L.filter(s => { const x = cmp(s.data()[f]), y = cmp(v); return op === "==" ? x === y : op === "array-contains" ? (x || []).includes(y) : x == null ? false : op === "<=" ? x <= y : op === "<" ? x < y : op === ">" ? x > y : x >= y; }); }
    if (c.o) L.sort((a, b) => (cmp(a.data()[c.o]) > cmp(b.data()[c.o]) ? 1 : -1) * (c.desc ? -1 : 1));
    if (c.l) L = c.l < 0 ? L.slice(c.l) : L.slice(0, c.l); }
  return { docs: L, size: L.length, empty: !L.length, forEach: f => L.forEach(f) }; };
export const initializeApp = () => ({}), getAuth = () => ({}), getFirestore = () => ({ path: "" }), connectAuthEmulator = () => {}, connectFirestoreEmulator = () => {};
export const getRedirectResult = async () => null, onAuthStateChanged = (a, f) => setTimeout(() => f(window.__USER || null), 0), signOut = async () => {};
export class GoogleAuthProvider { setCustomParameters() {} }
export const signInWithPopup = async () => {};
const join = (b, s) => [b.path, ...s].filter(Boolean).join("/");
let nn = 0; export const doc = (b, ...s) => { const p = join(b, s); return p.split("/").length % 2 ? { path: p + "/n" + ++nn, id: "n" + nn } : { path: p, id: p.split("/").pop() }; }, collection = (b, ...s) => ({ path: join(b, s) }), collectionGroup = (b, g) => ({ group: g });
export const query = (q, ...c) => ({ ...q, c: [...(q.c || []), ...c] }), where = (...w) => ({ w }), orderBy = (o, d) => ({ o, desc: d === "desc" }), limit = (l) => ({ l }), limitToLast = (l) => ({ l: -l });
export const serverTimestamp = () => ({ $now: 1 }), increment = (n) => ({ $inc: n });
export const getDoc = async (r) => snap(r.path), getDocs = async (q) => { if (q.path === "roles" && D.get("roles/" + window.__USER?.uid)?.role !== "admin") throw { code: "permission-denied" }; return list(q); };
export const setDoc = async (r, d, o) => put(r.path, d, o && o.merge), updateDoc = async (r, d) => put(r.path, d, true), deleteDoc = async (r) => { D.delete(r.path); fire(); };
export const addDoc = async (r, d) => { const p = r.path + "/x" + D.size; put(p, d); return { path: p, id: p.split("/").pop() }; };
export const getCountFromServer = async (q) => ({ data: () => ({ count: list(q).size }) });
export const onSnapshot = (q, f) => { const g = () => f(q.c || q.group ? list(q) : /^([^/]+\/[^/]+)(\/[^/]+\/[^/]+)*$/.test(q.path) ? snap(q.path) : list(q)); subs.add(g); setTimeout(g, 0); return () => subs.delete(g); };
export const writeBatch = () => { const A = []; return { set: (r, d) => A.push(() => setDoc(r, d)), update: (r, d) => A.push(() => updateDoc(r, d)), delete: (r) => A.push(() => deleteDoc(r)), commit: async () => { for (const a of A) await a(); } }; };
