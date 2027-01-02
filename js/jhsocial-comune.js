/* JH Social · lingua, collegamento ai dati e contenuti incorporati. Lo usano social.html, JH STUDIO e Admin.
   Stesso account di JH TV. Nessun file caricato: foto e video restano su YouTube, Instagram, Facebook e TikTok.
   Le regole che difendono questi dati sono in firebase/firestore.rules (prove: firebase/tests/social.test.mjs). */
const V = new URL(import.meta.url).search;
export const F = await import("./jhtv-fb.js" + V);
const { h, ytId, ytThumb } = F;

/* ---------- memoria di questo dispositivo ---------- */
export const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
export const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- lingua: il testo italiano è la chiave, l'inglese sta in jhsocial-en.js ---------- */
export const lingua = leggi("jh_lang", "") || (/^it\b/i.test(navigator.language || "it") ? "it" : "en");
const EN = lingua === "en" ? (await import("./jhsocial-en.js" + V)).default : {};
export const t = (s, x) => { let o = lingua === "en" ? EN[s] ?? s : s; for (const k in x || {}) o = o.replaceAll("{" + k + "}", x[k]); return o; };
export const cambiaLingua = (l) => { scrivi("jh_lang", l); location.reload(); };
export const loc = lingua === "en" ? "en-GB" : "it-IT";
export const num = (n) => (n || 0).toLocaleString(loc, n >= 10000 ? { notation: "compact", maximumFractionDigits: 1 } : { useGrouping: "always" });
export const conta = (n, uno, piu) => num(n) + " " + (n === 1 && EN[uno + "|1"] || t(n === 1 ? uno : piu));
export const ms = (x) => x?.toMillis?.() || 0;
export function fa(m) {
  const s = (Date.now() - m) / 1000; if (s < 60) return t("adesso"); if (s < 3600) return Math.floor(s / 60) + " min"; if (s < 86400) return Math.floor(s / 3600) + " h";
  const d = new Date(m); return s < 604800 ? Math.floor(s / 86400) + (lingua === "en" ? " d" : " g") : d.toLocaleDateString(loc, { day: "numeric", month: "short", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
}
export const quando = (m) => new Date(m).toLocaleString(loc, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/* ---------- icone ---------- */
const IC = { casa: "M4 11 12 4l8 7v9h-5v-6H9v6H4z", lente: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5.2 12.2L21 21", short: "M7 3h10v18H7zM10.5 9.2v5.6l4.4-2.8z", piu: "M12 5v14M5 12h14", msg: "M4 5h16v11H10l-4.5 4V16H4z", campana: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4", io: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7.5 8.5a7.5 7.5 0 0 1 15 0",
  salva: "M6 4h12v16l-6-4.5L6 20z", cuore: "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z", condividi: "M12 15V4m0 0L8 8m4-4 4 4M5 13v7h14v-7", altro: "M5 12h.01M12 12h.01M19 12h.01", grafico: "M5 20V11m7 9V4m7 16v-7", via: "M6 6l12 12M18 6 6 18", su: "M6 15l6-6 6 6", giu: "M6 9l6 6 6-6", sx: "M15 5l-7 7 7 7", dx: "M9 5l7 7-7 7", tv: "M4 6h16v11H4zM9 21h6", dir: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M6 6a8.5 8.5 0 0 0 0 12M18 6a8.5 8.5 0 0 1 0 12", ok: "M5 12.5 10 17l9-10", play: "M8 5v14l11-7z" };
export function ic(n) { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ic ic-" + n); p.setAttribute("d", IC[n]); s.append(p); return s; }

/* ---------- contenuti degli altri servizi: da link a "yt:…", "ig:…", "tt:…", "fb:…" ---------- */
export const SERV = { yt: "YouTube", ig: "Instagram", tt: "TikTok", fb: "Facebook" };
export function daLink(s) {
  let u; s = String(s || "").trim(); if (!/^https?:\/\//.test(s)) s = "https://" + s;
  try { u = new URL(s); } catch (e) { return { err: "Questo non sembra un link." }; }
  const o = u.hostname.replace(/^(www|m|web|it-it)\./, ""), p = u.pathname;
  if (/(^|\.)youtube\.com$|^youtu\.be$|youtube-nocookie\.com$/.test(o)) { const v = ytId(s); return v ? { m: "yt:" + v, alto: /\/shorts\//.test(p) } : { err: "Serve il link di un singolo video YouTube." }; }
  if (o === "instagram.com") { const x = p.match(/\/(p|reels?|tv)\/([A-Za-z0-9_-]{5,40})/); return x ? { m: "ig:" + x[1].replace("reels", "reel") + "/" + x[2], alto: /reel/.test(x[1]) } : { err: "Serve il link di un post o di un Reel pubblico di Instagram." }; }
  if (/(^|\.)tiktok\.com$/.test(o)) { const x = p.match(/\/(?:video|photo|v1|v2)\/(\d{8,25})/); return x ? { m: "tt:" + x[1], alto: true } : { err: "Il link breve di TikTok non basta: aprilo nel browser e copia quello lungo, con dentro /video/." }; }
  if (o === "facebook.com") {
    if (/^\/share\//.test(p) || p.length < 4 && !u.search) return { err: "Il link breve di Facebook non basta: apri il post, tocca la data e copia l'indirizzo lungo." };
    const q = new URLSearchParams(); for (const k of ["v", "story_fbid", "id", "fbid", "set"]) if (u.searchParams.get(k)) q.set(k, u.searchParams.get(k));
    const m = "fb:https://www.facebook.com" + p + (String(q) ? "?" + q : ""); return m.length <= 300 && !/[ |]/.test(m) ? { m, alto: /\/reel\//.test(p) } : { err: "Questo link di Facebook non va: prova con un altro post." };
  }
  if (o === "fb.watch") return { err: "Il link breve di Facebook non basta: apri il post, tocca la data e copia l'indirizzo lungo." };
  return { err: "Accettiamo link da YouTube, Instagram, Facebook e TikTok." };
}
export const linkDi = (m) => { const [k, x] = [m.slice(0, 2), m.slice(3)]; return k === "yt" ? "https://www.youtube.com/watch?v=" + x : k === "ig" ? "https://www.instagram.com/" + x + "/" : k === "tt" ? "https://www.tiktok.com/player/v1/" + x : x; };
const cornice = (m) => { const [k, x] = [m.slice(0, 2), m.slice(3)], e = encodeURIComponent;
  return k === "yt" ? F.ytEmbed(x) + "&playsinline=1&autoplay=1" : k === "ig" ? "https://www.instagram.com/" + x + "/embed/" : k === "tt" ? "https://www.tiktok.com/player/v1/" + x + "?rel=0&autoplay=1"
    : "https://www.facebook.com/plugins/" + (/\/(videos|reel|watch)\b/.test(x) ? "video" : "post") + ".php?href=" + e(x) + "&show_text=false&width=500"; };
/* Prima del tocco non parte nessuna richiesta a Instagram, Facebook e TikTok: usano cookie loro. YouTube qui è in modalità senza cookie. */
const consenso = () => leggi("jh_embed", {});
export const consensoVia = () => scrivi("jh_embed", {});
export function media(m, { alto, titolo, pronto } = {}) {
  const k = m.slice(0, 2), box = h("div", { class: "med med-" + k + (alto ? " alto" : ""), "data-m": m });
  const apri = () => { const f = h("iframe", { src: cornice(m), title: titolo || SERV[k], allow: "autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin", loading: "lazy" }); box.classList.add("su"); box.replaceChildren(f); };
  const chiudi = () => { box.classList.remove("su");
    if (k === "yt") { box.replaceChildren(h("button", { class: "medb", type: "button", "aria-label": t("Riproduci il video"), onclick: apri }, h("img", { src: ytThumb(m.slice(3)), alt: "", loading: "lazy" }), h("span", { class: "medp" }, ic("play")))); return; }
    box.replaceChildren(h("div", { class: "medc" }, h("b", { text: SERV[k] }), h("p", { text: t("Se lo apri qui, {s} riceve i tuoi dati di navigazione e può usare cookie.", { s: SERV[k] }) }),
      h("button", { class: "bt main", type: "button", text: t("Mostra"), onclick: apri }), h("button", { class: "bt", type: "button", text: t("Mostra sempre {s}", { s: SERV[k] }), onclick: () => { scrivi("jh_embed", { ...consenso(), [k]: 1 }); apri(); } }),
      h("a", { href: linkDi(m), target: "_blank", rel: "noopener nofollow ugc", text: t("Apri su {s}", { s: SERV[k] }) }))); };
  if (k !== "yt" && consenso()[k] || pronto && k === "yt") apri(); else chiudi();
  box.apri = apri; box.chiudi = chiudi; return box;
}
/* Instagram dice quanto è alto il suo riquadro */
addEventListener("message", (e) => { if (e.origin !== "https://www.instagram.com") return; try { const d = typeof e.data === "string" ? JSON.parse(e.data) : e.data, a = +d?.details?.height; if (d.type === "MEASURE" && a > 100 && a < 3000) for (const f of document.querySelectorAll(".med-ig iframe")) if (f.contentWindow === e.source) f.style.height = a + "px"; } catch (x) {} });

/* ---------- testo: link, hashtag e nomi diventano collegamenti ---------- */
export const tagDi = (s) => [...new Set([...String(s || "").matchAll(/(?:^|[^\p{L}\p{N}_&])#([\p{L}\p{N}_]{2,30})/gu)].map((x) => tagNorm(x[1])).filter((x) => /^[a-z0-9_]{2,30}$/.test(x)))].slice(0, 10);
export const tagNorm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const testo = (s) => F.linkify(s).flatMap((x) => typeof x !== "string" ? [x] : x.split(/((?<![\p{L}\p{N}_&/])[#@][\p{L}\p{N}_.-]{2,30})/u).map((y, i) => i % 2 ? h("a", { href: y[0] === "#" ? "#tag/" + tagNorm(y.slice(1)) : "#@" + y.slice(1).toLowerCase().replace(/[.-]+$/, ""), text: y }) : y));

/* ---------- dati ---------- */
export const S = { user: null, role: "user", io: null, blocchi: new Set(), seguo: new Map(), mioLike: new Map(), salvati: new Set() };
let fs, db; export const usa = (m) => { ({ fs, db } = m); S.fs = fs; S.db = db; };
const d = (...p) => fs.doc(db, ...p), c = (...p) => fs.collection(db, ...p), adesso = () => fs.serverTimestamp();
/* L'ora la dà il server del sito: con l'orologio del dispositivo sbagliato il database rifiuterebbe le letture. */
let sfaso = -60000;
export async function orologio() { try { const r = await fetch("./robots.txt", { method: "HEAD", cache: "no-store" }), x = Date.parse(r.headers.get("date")); if (x) sfaso = x - Date.now() - 3000; } catch (e) {} }
const ora = () => fs.Timestamp.fromMillis(Date.now() + sfaso);
const dati = (s) => s.docs.map((x) => ({ id: x.id, ...x.data() }));
const uid = () => S.user?.uid;
export const profilo = async (u) => { const x = await fs.getDoc(d("profili", u)); return x.exists() ? { id: u, ...x.data() } : null; };
export const perNome = async (n) => { const x = await fs.getDoc(d("handles", n)); return x.exists() ? x.data().owner : ""; };

export async function caricaIo() {
  S.io = null; S.blocchi = new Set(); S.seguo = new Map(); S.salvati = new Set(); S.mioLike = new Map(); if (!S.user) return;
  S.io = await profilo(uid()); if (!S.io) return;
  const [b, s, v] = await Promise.all(["bloccati", "segue", "salvati"].map((k) => fs.getDocs(fs.query(c("profili", uid(), k), fs.limit(500)))));
  S.blocchi = new Set(b.docs.map((x) => x.id)); S.seguo = new Map(s.docs.map((x) => [x.id, x.data().name])); S.salvati = new Set(v.docs.map((x) => x.id));
}
/* dati di partenza del profilo: quelli che JH TV ha già (canale del creator o account Google) */
export async function bozzaProfilo() {
  const u = S.user, crea = S.role === "creator" || S.role === "admin"; let ch = null;
  if (crea) { try { const x = await fs.getDoc(d("channels", uid())); ch = x.exists() ? x.data() : null; } catch (e) {} }
  const jh = S.role === "admin";
  return { name: (ch?.name || (jh ? "JH TV" : u.displayName) || "").slice(0, 60), handle: ch?.handle || "", bio: (ch?.description || "").slice(0, 500), photo: ch?.logoUrl || (jh ? "https://jhtv.eu/icon.png" : /^https:/.test(u.photoURL || "") ? u.photoURL : ""), tipo: jh ? "jhtv" : crea ? "creator" : "", canale: !!ch };
}
export const HANDLE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export async function salvaProfilo(x, nuovo) {
  const b = fs.writeBatch(db), prima = S.io?.handle || "";
  if (x.handle && x.handle !== prima) { const o = await perNome(x.handle); if (o && o !== uid()) throw { code: "nome-preso" }; if (!o) b.set(d("handles", x.handle), { owner: uid(), updated: adesso() }); }
  if (nuovo) b.set(d("profili", uid()), { ...x, cover: "", sost: "", spon: false, patto: adesso(), nf: 0, created: adesso(), updated: adesso(), last: fs.Timestamp.fromMillis(0) });
  else b.update(d("profili", uid()), { ...x, updated: adesso() });
  await b.commit();
  /* il nome vecchio si libera, tranne quando è anche quello del canale JH TV */
  if (prima && x.handle !== prima) { try { const ch = await fs.getDoc(d("channels", uid())); if (!ch.exists() || ch.data().handle !== prima) await fs.deleteDoc(d("handles", prima)); } catch (e) {} }
  S.io = await profilo(uid());
}
const firma = () => ({ uid: uid(), name: S.io.name, photo: S.io.photo || "" });
const avvisa = (a, id, k, p = "", x = "") => a === uid() ? null : fs.setDoc(d("profili", a, "avvisi", id), { k, da: uid(), name: S.io.name, photo: S.io.photo || "", p, t: String(x).slice(0, 500), at: adesso() }).catch(() => {});
const visibile = (p) => !S.blocchi.has(p.uid);

/* post */
export async function recenti(prima, n = 30) { const L = dati(await fs.getDocs(fs.query(c("post"), prima ? fs.where("at", "<", prima) : fs.where("at", "<=", ora()), fs.orderBy("at", "desc"), fs.limit(n)))); const v = L.filter(visibile); v.ultimo = L.length === n ? L.at(-1).at : null; return v; }
export async function unPost(id) { try { const x = await fs.getDoc(d("post", id)); return x.exists() ? { id, ...x.data() } : null; } catch (e) { return null; } }
/* elenchi: "u:uid", "t:hashtag", "short" */
export async function elenco(k, prima, n = 18, tutti) {
  const q = [c("sidx", k, "p")]; if (!tutti) q.push(prima ? fs.where("at", "<", prima) : fs.where("at", "<=", ora())); else if (prima) q.push(fs.where("at", "<", prima));
  const I = dati(await fs.getDocs(fs.query(...q, fs.orderBy("at", "desc"), fs.limit(n)))), L = (await Promise.all(I.map((x) => unPost(x.id)))).filter((p) => p && visibile(p)); L.ultimo = I.length === n ? I.at(-1).at : null; return L;
}
export async function dagliAmici(n = 5) {
  const U = [...S.seguo.keys()].slice(0, 40), R = await Promise.all(U.map((u) => elenco("u:" + u, null, n).catch(() => []))); return R.flat().sort((a, b) => ms(b.at) - ms(a.at));
}
const chiavi = (p) => ["u:" + uid(), ...p.tags.map((x) => "t:" + x), ...(p.kind === "short" ? ["short"] : [])];
export async function pubblica({ kind, text, media: M, ref, spons, comm, quando: q }) {
  const p = { ...firma(), tipo: S.io.tipo, kind, text, media: M, tags: tagDi(text), ref: ref || null, spons: spons || "", comm, at: q ? fs.Timestamp.fromMillis(q) : adesso(), created: adesso(), updated: adesso(), nl: 0, nc: 0, rep: 0, lc: "" };
  const r = fs.doc(c("post")), b = fs.writeBatch(db); b.set(r, p); for (const k of chiavi(p)) b.set(d("sidx", k, "p", r.id), { at: p.at, uid: uid() });
  b.update(d("profili", uid()), { last: adesso() }); await b.commit(); return unPost(r.id);
}
export async function correggi(p, x) {
  const n = { text: x.text, tags: tagDi(x.text), spons: x.spons, comm: x.comm, updated: adesso() }, b = fs.writeBatch(db), at = x.quando ? fs.Timestamp.fromMillis(x.quando) : null;
  if (at) n.at = at; b.update(d("post", p.id), n);
  const A = chiavi(p), B = chiavi({ ...p, tags: n.tags }); for (const k of A) if (!B.includes(k)) b.delete(d("sidx", k, "p", p.id)); for (const k of B) if (at || !A.includes(k)) b.set(d("sidx", k, "p", p.id), { at: at || p.at, uid: uid() });
  await b.commit(); return unPost(p.id);
}
export const cancellaPost = (p) => F.socialPostVia({ fs, db }, p);
export async function mioLike(id) { if (!S.io) return false; if (!S.mioLike.has(id)) S.mioLike.set(id, (await fs.getDoc(d("post", id, "like", uid()))).exists()); return S.mioLike.get(id); }
export async function like(p, si) {
  const b = fs.writeBatch(db), r = d("post", p.id, "like", uid()), tr = d("profili", uid(), "traccia", "l_" + p.id);
  if (si) { b.set(r, { at: adesso() }); b.set(tr, { p: "post/" + p.id + "/like/" + uid(), at: adesso() }); } else { b.delete(r); b.delete(tr); }
  b.update(d("post", p.id), { nl: fs.increment(si ? 1 : -1) }); await b.commit(); S.mioLike.set(p.id, si); const av = "l_" + p.id + "_" + uid();
  if (si) avvisa(p.uid, av, "like", p.id, p.text.slice(0, 80)); else if (p.uid !== uid()) fs.deleteDoc(d("profili", p.uid, "avvisi", av)).catch(() => {});
}
export async function salva(id, si) { const r = d("profili", uid(), "salvati", id); si ? await fs.setDoc(r, { at: adesso() }) : await fs.deleteDoc(r); si ? S.salvati.add(id) : S.salvati.delete(id); }
export async function commenti(id) { return dati(await fs.getDocs(fs.query(c("post", id, "commenti"), fs.orderBy("at", "desc"), fs.limit(100)))).filter(visibile).reverse(); }
export async function commenta(p, x) {
  const r = fs.doc(c("post", p.id, "commenti")), b = fs.writeBatch(db); b.set(r, { ...firma(), text: x, at: adesso() }); b.set(d("profili", uid(), "traccia", "c_" + r.id), { p: "post/" + p.id + "/commenti/" + r.id, at: adesso() });
  b.update(d("post", p.id), { nc: fs.increment(1), lc: r.id }); await b.commit(); avvisa(p.uid, r.id, "commento", p.id, x); return { id: r.id, ...firma(), text: x, at: { toMillis: () => Date.now() } };
}
export async function commentoVia(p, x) { const b = fs.writeBatch(db); b.delete(d("post", p.id, "commenti", x.id)); b.update(d("post", p.id), { nc: fs.increment(-1), lc: x.id }); if (x.uid === uid()) b.delete(d("profili", uid(), "traccia", "c_" + x.id)); await b.commit(); }

/* persone */
export async function segui(p, si) {
  const b = fs.writeBatch(db), a = d("profili", p.id, "seguaci", uid()), m = d("profili", uid(), "segue", p.id);
  if (si) { b.set(a, { at: adesso() }); b.set(m, { name: p.name, at: adesso() }); } else { b.delete(a); b.delete(m); }
  b.update(d("profili", p.id), { nf: fs.increment(si ? 1 : -1) }); await b.commit(); si ? S.seguo.set(p.id, p.name) : S.seguo.delete(p.id);
  if (p.tipo === "creator" && !!F.follows()[p.id] !== si) F.followToggle(p.id, p.name); // chi segui qui lo ritrovi su JH TV
  if (si) avvisa(p.id, "s_" + uid(), "segue"); else fs.deleteDoc(d("profili", p.id, "avvisi", "s_" + uid())).catch(() => {});
}
export async function blocca(u, name, si) { const r = d("profili", uid(), "bloccati", u); if (si) { await fs.setDoc(r, { name, at: adesso() }); S.blocchi.add(u); if (S.seguo.has(u)) { const p = await profilo(u); if (p) await segui(p, false).catch(() => {}); } } else { await fs.deleteDoc(r); S.blocchi.delete(u); } }
export async function consigliati(n = 20) { return dati(await fs.getDocs(fs.query(c("profili"), fs.orderBy("nf", "desc"), fs.limit(n)))).filter((p) => p.id !== uid() && !S.blocchi.has(p.id)); }
export async function cercaPersone(q) {
  const h1 = q.toLowerCase().replace(/^@/, ""), N = [...new Set([q, q[0].toUpperCase() + q.slice(1), q.toLowerCase()])], fine = (x) => x + "\uf8ff";
  const R = await Promise.all([fs.query(c("profili"), fs.where("handle", ">=", h1), fs.where("handle", "<=", fine(h1)), fs.limit(12)), ...N.map((x) => fs.query(c("profili"), fs.where("name", ">=", x), fs.where("name", "<=", fine(x)), fs.limit(12)))].map((x) => fs.getDocs(x).then(dati, () => [])));
  return [...new Map(R.flat().map((p) => [p.id, p])).values()].filter((p) => !S.blocchi.has(p.id)).slice(0, 20);
}

/* storie */
export async function storie() { return dati(await fs.getDocs(fs.query(c("storie"), fs.where("exp", ">", fs.Timestamp.fromMillis(Date.now() + sfaso + 10000)), fs.orderBy("exp"), fs.limit(200)))).filter(visibile); }
export async function nuovaStoria(x) { const r = fs.doc(c("storie")), b = fs.writeBatch(db); b.set(r, { ...firma(), text: x.text, bg: x.bg, m: x.m || "", ref: x.ref || null, at: adesso(), exp: fs.Timestamp.fromMillis(Date.now() + sfaso + 864e5 - 5000) }); b.update(d("profili", uid()), { last: adesso() }); await b.commit(); }
export const storiaVista = (s) => S.io && s.uid !== uid() ? fs.setDoc(d("storie", s.id, "viste", uid()), { at: adesso() }).catch(() => {}) : null;
export async function vista(s) { return (await fs.getCountFromServer(c("storie", s.id, "viste"))).data().count; }
export async function storiaVia(s) { await F.socialStoriaVia({ fs, db }, s.id); }
/* le storie finite si cancellano davvero alla prima visita di chi le ha scritte */
export async function pulisciStorie() { const L = dati(await fs.getDocs(fs.query(c("storie"), fs.where("uid", "==", uid())))); for (const s of L) if (ms(s.exp) < Date.now() - 60000) await storiaVia(s).catch(() => {}); }

/* messaggi */
export const chatId = (u) => [uid(), u].sort().join("_");
export const ascoltaChat = (f) => fs.onSnapshot(fs.query(c("chat"), fs.where("u", "array-contains", uid())), (s) => f(dati(s).sort((a, b) => ms(b.at) - ms(a.at))), () => f([]));
export const ascoltaMsg = (id, f) => fs.onSnapshot(fs.query(c("chat", id, "msg"), fs.orderBy("at"), fs.limitToLast(200)), (s) => f(dati(s)), () => f([]));
export async function scriviMsg(p, chat, x) {
  const id = chatId(p.id), b = fs.writeBatch(db), last = x.slice(0, 120); b.set(fs.doc(c("chat", id, "msg")), { uid: uid(), text: x, at: adesso() });
  if (chat) b.update(d("chat", id), { last, at: adesso(), by: uid(), ["l." + uid()]: adesso() });
  else {
    const base = { u: [uid(), p.id].sort(), n: { [uid()]: S.io.name, [p.id]: p.name }, f: { [uid()]: S.io.photo || "", [p.id]: p.photo || "" }, da: uid(), last, at: adesso(), by: uid(), l: {}, bl: "" };
    /* se l'altra persona mi segue la chat è già aperta: le regole accettano solo il valore giusto, quindi si prova prima così */
    b.set(d("chat", id), { ...base, ok: true }); try { return await b.commit(); } catch (e) { if (e.code !== "permission-denied") throw e; const b2 = fs.writeBatch(db); b2.set(fs.doc(c("chat", id, "msg")), { uid: uid(), text: x, at: adesso() }); b2.set(d("chat", id), { ...base, ok: false }); return b2.commit(); } }
  await b.commit();
}
export const letta = (id) => fs.updateDoc(d("chat", id), { ["l." + uid()]: adesso() }).catch(() => {});
export const accetta = (id) => fs.updateDoc(d("chat", id), { ok: true });
export const bloccaChat = (id, si) => fs.updateDoc(d("chat", id), { bl: si ? uid() : "" });
export const chatVia = (id) => F.socialChatVia({ fs, db }, id);
export const daLeggere = (x) => x.by !== uid() && ms(x.at) > ms(x.l?.[uid()]);

/* avvisi, segnalazioni, proposte */
export const ascoltaAvvisi = (f) => fs.onSnapshot(fs.query(c("profili", uid(), "avvisi"), fs.orderBy("at", "desc"), fs.limit(60)), (s) => f(dati(s)), () => f([]));
export const avvisiVia = async (L) => { for (const a of L) await fs.deleteDoc(d("profili", uid(), "avvisi", a.id)); };
export const MOTIVI = [["spam", "Spam o pubblicità nascosta"], ["odio", "Odio, insulti o molestie"], ["nudita", "Nudità o contenuti sessuali"], ["violenza", "Violenza o contenuti pericolosi"], ["minori", "Mette a rischio un minore"], ["truffa", "Truffa o falsa identità"], ["diritti", "Usa contenuti miei senza permesso"], ["autolesionismo", "Autolesionismo o disturbi alimentari"], ["altro", "Altro"]];
export async function segnala({ k, id, p, uid: di, testo: x, motivo, nota, post }) {
  const b = fs.writeBatch(db); b.set(d("segnalazioni", uid() + "_" + k + "_" + id), { da: uid(), k, id, p, uid: di, motivo, nota, testo: String(x || "").slice(0, 600), stato: "nuova", at: adesso() });
  if (k === "post") { const y = await unPost(id) || post, n = (y.rep || 0) + 1; b.update(d("post", id), n < 5 ? { rep: fs.increment(1) } : { rep: n, at: null, was: y.at }); }
  await b.commit(); if (["minori", "autolesionismo", "violenza"].includes(motivo)) F.notifyAdmin("JH Social: segnalazione urgente", "Un contenuto va controllato subito", "social");
}
export async function proponi(a, x) { const r = fs.doc(c("proposte")); await fs.setDoc(r, { a, da: uid(), ...x, stato: "nuova", at: adesso() }); await avvisa(a, r.id, "proposta", "", x.azienda); }
export async function proposte() { return dati(await fs.getDocs(fs.query(c("proposte"), fs.where("a", "==", uid())))).sort((a, b) => ms(b.at) - ms(a.at)); }
export const propostaStato = (id, stato) => fs.updateDoc(d("proposte", id), { stato });
export const propostaVia = (id) => fs.deleteDoc(d("proposte", id));

/* ---------- titoli di JH TV da collegare ai post (foglio Libreria, lo stesso del sito) ---------- */
let CAT = null;
export function catalogo() {
  return CAT ||= (async () => { const R = await import("./jhnews-regia.js" + V), r = await fetch("https://docs.google.com/spreadsheets/d/1k0RfKEsp_eAr22Et5erWKmaRquF-YmmuaOEw4fY2IEc/gviz/tq?tqx=out:csv&sheet=Libreria&headers=1"); if (!r.ok) throw 0;
    return R.parseCSV(await r.text()).slice(1).map((x) => ({ id: ytId(x[2]), t: String(x[0] || "").replace(/^🎄\s*/, "").trim(), s: String(x[1] || "").trim(), dir: x[9] || "", on: /^s[iì]/i.test(String(x[6] || "").trim()), adulti: /adult/i.test(x[5] || ""), pub: x[12] || "" })).filter((x) => x.id && x.t && x.on && !x.adulti && !/non autorizzat|bloccat|solo\s*(in\s*)?(tv|diretta)/i.test(x.dir)); })().catch(() => { CAT = null; return []; });
}
export const CANALI = [["jhtv", "JH TV", "./#top"], ["azione", "JH Azione", "./?ch=azione#top"], ["news", "JH NEWS", "./?ch=news#top"], ["avventura", "JH Avventura", "./?ch=avventura#top"], ["animazione", "JH Animazione", "./?ch=animazione#top"], ["commedia", "JH Commedia", "./?ch=commedia#top"], ["crime", "JH Crime", "./?ch=crime#top"]];
export const refLink = (r) => r.k === "film" ? "./#guarda/" + r.id : r.k === "news" ? "./notizie/" + r.id + ".html" : (CANALI.find((x) => x[0] === r.id) || CANALI[0])[2];

/* ---------- errori detti con parole normali ---------- */
export const errore = (e) => t(e?.code === "nome-preso" ? "Questo nome è già di qualcun altro: scegline uno diverso." : e?.code === "permission-denied" ? "Non riesco a farlo: aspetta qualche secondo e riprova. Se hai appena pubblicato, serve una breve pausa." : /unavailable|network|offline/.test(e?.code || "") ? "Non c'è connessione: riprova tra poco." : "Qualcosa non ha funzionato. Riprova.");
