/* JH Social · il social dei creator di JH TV (social.html).
   Pagine nell'indirizzo: # · #seguiti · #esplora · #tag/x · #shorts · #p/ID · #u/UID · #@nome · #messaggi[/UID] · #avvisi · #salvati · #studio · #regole
   Da fuori: social.html?film=ID&t=Titolo apre un nuovo post con il titolo di JH TV già collegato. */
const V = new URL(import.meta.url).search;
const C = await import("./jhsocial-comune.js" + V);
const { F, S, t, ic, num, conta, ms, fa, quando, media, testo, leggi, scrivi, errore } = C;
const { h, fill } = F;
const $ = (id) => document.getElementById(id), main = $("main"), lato = $("lato"), nav = $("nav"), sopra = $("sopra");
document.documentElement.lang = C.lingua;
let chat = [], avvisi = [], ferma = [], rotta = null, giro = 0, pronto = false;
const visti = () => leggi("jh_soc_visti", 0), storieViste = () => leggi("jh_soc_storie", []);

/* ---------- pezzi comuni ---------- */
let tT; export function toast(x) { const b = $("toast"); b.textContent = x; b.classList.add("on"); clearTimeout(tT); tT = setTimeout(() => b.classList.remove("on"), 3600); }
const prova = async (f, ok) => { try { const r = await f(); if (ok) toast(t(ok)); return r ?? true; } catch (e) { console.warn("JH Social", e.code || e.message); toast(errore(e)); return false; } };
const COL = ["#ff6600", "#ff8b3d", "#fff", "#ffc299", "#d95700"];
const foto = (p, cls = "") => { const n = String(p.name || "?"), b = h("span", { class: "fo " + cls, "aria-hidden": "true", style: "--c:" + COL[[...n].reduce((a, x) => a + x.charCodeAt(0), 0) % COL.length] }, n[0]?.toUpperCase()); if (p.photo) { const i = h("img", { src: p.photo, alt: "", loading: "lazy", referrerpolicy: "no-referrer" }); i.onerror = () => i.remove(); b.append(i); } return b; };
const grado = (x) => x === "jhtv" ? h("em", { class: "gr uff", text: t("Ufficiale") }) : x === "creator" ? h("em", { class: "gr", text: "Creator" }) : null;
const bt = (x, on, cls = "") => h("button", { class: "bt " + cls, type: "button", text: t(x), onclick: on });
const bi = (i, et, on, cls = "") => h("button", { class: "bi " + cls, type: "button", "aria-label": t(et), title: t(et), onclick: on }, ic(i));
const vuoto = (a, b, ...az) => h("div", { class: "vuoto" }, h("h2", { text: t(a) }), b ? h("p", { text: t(b) }) : null, az.length ? h("div", { class: "btns" }, ...az) : null);
const attesa = () => h("p", { class: "attesa", role: "status", text: t("Caricamento…") });
const linkP = (u) => "#u/" + u, urlPost = (p) => "https://jhtv.eu/social.html#p/" + p.id;
async function condividi(titolo, url) { if (navigator.share) { try { await navigator.share({ title: titolo, url }); } catch (e) { /* annullato */ } } else { try { await navigator.clipboard.writeText(url); toast(t("Link copiato.")); } catch (e) { toast(url); } } }
/* finestra: si chiude con ✕, Esc o toccando fuori */
function finestra(titolo, corpo, cls = "") {
  const x = h("dialog", { class: "fin " + cls, "aria-label": t(titolo) }, h("div", { class: "finh" }, h("h2", { text: t(titolo) }), bi("via", "Chiudi", () => x.close())), h("div", { class: "finb" }, corpo));
  x.addEventListener("close", () => x.remove()); x.addEventListener("mousedown", (e) => { if (e.target === x) x.close(); }); document.body.append(x); x.showModal(); return x;
}
const campo = (et, el, aiuto) => h("label", { class: "fld" }, h("span", { text: t(et) }), el, aiuto ? h("small", { text: t(aiuto) }) : null);

/* ---------- accesso: un solo account JH TV; il profilo social nasce al primo gesto ---------- */
function accedi() { const d = finestra("Entra con il tuo account JH TV", h("div", {}, h("p", { text: t("È lo stesso account di JH TV: se ce l'hai già, non devi registrarti di nuovo.") }), F.signInButton(t("Continua con Google"))), "stretta"); accedi.d = d; }
let inCorso = null;
function conProfilo() {
  if (!S.user) { accedi(); return Promise.resolve(false); }
  if (S.io) return Promise.resolve(true);
  return inCorso ||= creaProfilo().finally(() => { inCorso = null; });
}
async function creaProfilo() {
  const b = await C.bozzaProfilo(), n = h("input", { maxlength: "60", required: true, value: b.name }), hn = h("input", { maxlength: "30", value: b.handle || C.tagNorm(b.name).replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "").slice(0, 30), autocapitalize: "none", spellcheck: "false" }), ok = h("input", { type: "checkbox", required: true }), msg = h("p", { class: "msg", role: "status" });
  return new Promise((res) => {
    let fatto = false; const go = h("button", { class: "bt main", type: "submit", text: t("Entra in JH Social") });
    const f = h("form", { novalidate: true }, h("p", { text: t(b.canale ? "Abbiamo già preso nome, foto e link dal tuo canale JH TV. Controlla e parti." : "Scegli come ti vedono gli altri. Potrai cambiarlo quando vuoi.") }), campo("Nome", n), campo("Nome utente", hn, "Lettere, numeri e punti. Diventa il tuo link: jhtv.eu/@nome"),
      h("label", { class: "spunta" }, ok, h("span", {}, t("Ho almeno 14 anni e accetto le"), " ", h("a", { href: "#regole", target: "_blank", text: t("regole di JH Social") }))), h("div", { class: "btns" }, go), msg);
    const d = finestra("Il tuo profilo", f, "stretta"); d.addEventListener("close", () => res(fatto));
    f.addEventListener("submit", async (e) => { e.preventDefault(); const nome = n.value.trim(), hd = hn.value.trim().toLowerCase();
      if (!nome) return F.say(msg, t("Scrivi il tuo nome."), "err"); if (!C.HANDLE.test(hd)) return F.say(msg, t("Il nome utente va da 3 a 30 caratteri: lettere, numeri, punti e trattini."), "err"); if (!ok.checked) return F.say(msg, t("Per entrare devi confermare l'età e le regole."), "err");
      go.disabled = true; try { await C.salvaProfilo({ name: nome, handle: hd, bio: b.bio, photo: b.photo, tipo: b.tipo }, true); fatto = true; d.close(); ascolta(); menu(); toast(t("Benvenuto in JH Social!")); }
      catch (x) { go.disabled = false; F.say(msg, x.code === "permission-denied" ? t("JH Social apre tra poco: riprova più tardi, oppure scegli un altro nome utente.") : errore(x), "err"); } });
  });
}
const serve = (f) => async (...a) => { if (await conProfilo()) return f(...a); };

/* ---------- post ---------- */
function refCard(r) { return h("a", { class: "ref", href: C.refLink(r) }, r.k === "film" ? h("img", { src: F.ytThumb(r.id), alt: "", loading: "lazy" }) : h("span", { class: "refi" }, ic("tv")), h("span", {}, h("small", { text: t(r.k === "film" ? "Su JH TV, gratis" : r.k === "news" ? "Su JH NEWS" : "In diretta su JH TV") }), h("b", { text: r.t })), h("i", { text: t(r.k === "news" ? "Leggi" : "Guarda") })); }
export function carosello(M, alto, titolo) {
  if (M.length === 1) return media(M[0], { alto, titolo });
  const L = M.map((m) => h("li", {}, media(m, { titolo }))), tr = h("ul", { class: "cart", tabindex: "0", "aria-label": t("{n} contenuti", { n: M.length }) }, ...L), n = h("span", { class: "carn", "aria-live": "polite" }); let i = 0;
  const segna = () => { n.textContent = t("{a} di {b}", { a: i + 1, b: M.length }); pre.disabled = !i; suc.disabled = i === M.length - 1; }, va = (k) => tr.scrollTo({ left: L[k].offsetLeft - tr.offsetLeft, behavior: "smooth" });
  const pre = bi("sx", "Precedente", () => va(i - 1)), suc = bi("dx", "Successivo", () => va(i + 1)); tr.addEventListener("scroll", () => { const k = Math.round(tr.scrollLeft / tr.clientWidth); if (k !== i) { L[i]?.firstChild.chiudi(); i = k; segna(); } }, { passive: true }); segna();
  return h("div", { class: "car" }, tr, h("div", { class: "carc" }, pre, n, suc));
}
function postEl(p, aperto) {
  let mio = false; const mia = p.uid === S.user?.uid, prog = ms(p.at) > Date.now() + 5000, nl = h("span"), nc = h("span"), segnaL = () => { nl.textContent = p.nl ? num(p.nl) : ""; cu.setAttribute("aria-pressed", mio); cu.setAttribute("aria-label", t(mio ? "Togli il mi piace" : "Mi piace") + ", " + num(p.nl)); };
  const cu = h("button", { class: "az cu", type: "button", onclick: serve(async () => { const si = !(await C.mioLike(p.id).catch(() => mio)); mio = si; p.nl += si ? 1 : -1; segnaL(); if (!await prova(() => C.like(p, si))) { mio = !si; p.nl += si ? -1 : 1; segnaL(); } }) }, ic("cuore"), nl);
  const segnaS = () => { const on = S.salvati.has(p.id); sa.setAttribute("aria-pressed", on); sa.setAttribute("aria-label", t(on ? "Togli dai salvati" : "Salva")); };
  const sa = h("button", { class: "az sa", type: "button", onclick: serve(async () => { const si = !S.salvati.has(p.id); await prova(() => C.salva(p.id, si), si ? "Salvato: lo ritrovi nel tuo profilo." : "Tolto dai salvati."); segnaS(); }) }, ic("salva"));
  const co = p.comm ? h("a", { class: "az", href: "#p/" + p.id, "aria-label": t("Commenti") + ", " + num(p.nc) }, ic("msg"), nc) : null; nc.textContent = p.nc ? num(p.nc) : "";
  const solo = !p.media.length && p.text.length < 160;
  const el = h("article", { class: "post" + (solo ? " grande" : ""), "data-p": p.id, "aria-label": t("Post di {n}", { n: p.name }) },
    h("header", { class: "ph" }, h("a", { class: "chi", href: linkP(p.uid) }, foto(p), h("span", {}, h("b", { text: p.name }), grado(p.tipo))), h("a", { class: "ora", href: "#p/" + p.id, text: prog ? t("Esce {q}", { q: quando(ms(p.at)) }) : fa(ms(p.at)) }), bi("altro", "Altre azioni", (e) => azioni(p, el, e.currentTarget))),
    p.at === null ? h("p", { class: "nota", text: t("Questo post è nascosto: è in controllo da parte della redazione.") }) : null, p.mod ? h("p", { class: "nota", text: t("Messaggio della redazione: {m}", { m: p.mod }) }) : null,
    p.spons ? h("p", { class: "spons", text: t("Collaborazione pagata con {n}", { n: p.spons }) }) : null, p.text ? h("p", { class: "tx" }, ...testo(p.text)) : null, p.media.length ? carosello(p.media, p.kind === "short", p.text.slice(0, 80)) : null, p.ref ? refCard(p.ref) : null,
    h("footer", { class: "azs" }, cu, co, h("button", { class: "az", type: "button", "aria-label": t("Condividi"), onclick: () => condividi(p.name + " · JH Social", urlPost(p)) }, ic("condividi")), sa));
  segnaL(); segnaS(); if (S.io) C.mioLike(p.id).then((x) => { mio = x; segnaL(); }).catch(() => {});
  if (!mia) el.dataset.u = p.uid; return el;
}
/* menu ⋯ */
let tendina = null; const chiudiTendina = () => { tendina?.remove(); tendina = null; }; addEventListener("click", (e) => { if (tendina && !tendina.contains(e.target)) chiudiTendina(); }, true); addEventListener("keydown", (e) => { if (e.key === "Escape") chiudiTendina(); });
function apriMenu(da, voci) { chiudiTendina(); tendina = h("div", { class: "tend", role: "menu" }, ...voci.filter(Boolean).map(([x, f, g]) => h("button", { type: "button", role: "menuitem", class: g ? "grave" : "", text: t(x), onclick: () => { chiudiTendina(); f(); } }))); da.after(tendina); tendina.firstChild.focus(); }
function azioni(p, el, da) {
  const mia = p.uid === S.user?.uid;
  apriMenu(da, [["Copia il link", () => navigator.clipboard.writeText(urlPost(p)).then(() => toast(t("Link copiato.")), () => toast(urlPost(p)))], mia && ["Modifica", () => compositore({ post: p, fatto: (n) => el.replaceWith(postEl(n)) })],
    mia && ["Elimina", async () => { if (confirm(t("Eliminare il post? Si cancellano anche like e commenti."))) if (await prova(() => C.cancellaPost(p), "Post eliminato.")) { el.remove(); if (location.hash.startsWith("#p/")) location.hash = "#"; } }, 1],
    !mia && ["Segnala", serve(() => segnalaF({ k: "post", id: p.id, p: "post/" + p.id, uid: p.uid, testo: p.text, post: p }, el)), 1], !mia && ["Blocca", serve(() => bloccaF(p.uid, p.name)), 1]]);
}
async function bloccaF(u, n) { if (!confirm(t("Bloccare {n}? Non vedrai più i suoi contenuti e non potrà seguirti, commentare i tuoi post o scriverti.", { n }))) return; if (await prova(() => C.blocca(u, n, true), "Bloccato. Puoi sbloccarlo dal tuo profilo.")) document.querySelectorAll(`[data-u="${CSS.escape(u)}"]`).forEach((x) => x.remove()); }
function segnalaF(x, el) {
  const nota = h("textarea", { rows: "2", maxlength: "500" }), msg = h("p", { class: "msg", role: "status" }), f = h("form", {}, h("fieldset", { class: "motivi" }, h("legend", { text: t("Che cosa non va?") }), ...C.MOTIVI.map(([v, y], i) => h("label", {}, h("input", { type: "radio", name: "m", value: v, checked: !i }), t(y)))), campo("Vuoi aggiungere qualcosa? (facoltativo)", nota),
    h("p", { class: "picc", text: t("La segnalazione è riservata: chi ha pubblicato non sa chi l'ha mandata.") }), h("div", { class: "btns" }, h("button", { class: "bt main", type: "submit", text: t("Manda la segnalazione") })), msg);
  const d = finestra("Segnala", f, "stretta");
  f.addEventListener("submit", async (e) => { e.preventDefault(); f.querySelector("[type=submit]").disabled = true; try { await C.segnala({ ...x, motivo: new FormData(f).get("m"), nota: nota.value.trim() }); d.close(); el?.remove(); toast(t("Grazie: la redazione la controlla.")); } catch (y) { F.say(msg, y.code === "permission-denied" ? t("L'hai già segnalato: la redazione lo sta controllando.") : errore(y), "err"); f.querySelector("[type=submit]").disabled = false; } });
}
/* elenco che si allunga scorrendo; «prendi(prima)» restituisce i post con .ultimo per continuare */
function flusso(box, prendi, { vuoto: v, dopo, ordina } = {}) {
  const g = giro, fine = h("div", { class: "fine" }); let prima = null, inc = false, n = 0; box.append(fine);
  const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) altri(); }, { rootMargin: "800px" });
  async function altri() {
    if (inc || g !== giro) return; inc = true; fine.replaceChildren(attesa());
    try { let L = await prendi(prima); const u = L.ultimo; if (g !== giro) return; if (ordina && !prima) L = ordina(L); for (const p of L) { fine.before(postEl(p)); n++; if (dopo) { const x = dopo(n); if (x) fine.before(x); } } prima = u; fine.replaceChildren(); if (!u) { io.disconnect(); if (!n && v) fine.before(v()); else if (n) fine.append(h("p", { class: "picc", text: t("Hai visto tutto.") })); } }
    catch (e) { console.warn("JH Social", e.code || e.message); io.disconnect(); fine.replaceChildren(vuoto(n ? "Non riesco a caricare altri post" : "JH Social apre tra poco", n ? "" : "Stiamo preparando tutto. Intanto guarda che cosa c'è su JH TV.", h("a", { class: "bt main", href: "./#top", text: t("Guarda la diretta") }))); }
    inc = false; if (prima && n < 4) altri();
  }
  io.observe(fine); ferma.push(() => io.disconnect());
}

/* ---------- prima pagina ---------- */
function schede(su) { return h("div", { class: "sch", role: "tablist" }, ...[["", "Per te"], ["seguiti", "Seguiti"]].map(([k, x]) => h("a", { href: "#" + k, role: "tab", "aria-selected": String(su === k), text: t(x) }))); }
/* «Per te»: i più recenti, con in testa chi segui, i temi che ti piacciono e ciò di cui si parla. Tutto calcolato qui, senza profili pubblicitari. */
function perTe(L) {
  const gusti = leggi("jh_soc_gusti", {}), voto = (p) => (S.seguo.has(p.uid) ? 6 : 0) + p.tags.reduce((a, x) => a + Math.min(3, gusti[x] || 0), 0) + Math.log2(1 + p.nl + 2 * p.nc) + (p.tipo === "jhtv" ? 1 : 0) - (Date.now() - ms(p.at)) / 216e5;
  const R = L.map((p) => [voto(p), p]).sort((a, b) => b[0] - a[0]).map((x) => x[1]), o = []; // mai due post di fila della stessa persona, se si può
  while (R.length) { const k = R.findIndex((p) => p.uid !== o.at(-1)?.uid); o.push(R.splice(k < 0 ? 0 : k, 1)[0]); } return o;
}
function daJhtv(quanti = 4) {
  const box = h("section", { class: "jhtv", hidden: true, "aria-label": t("Da JH TV") });
  C.catalogo().then((A) => { if (!A.length) return; const g = new Date().getDate(), L = A.slice(-24), M = [0, 1, 2, 3, 4, 5, 6, 7].slice(0, quanti).map((i) => L[(g * 5 + i * 7) % L.length]).filter((x, i, a) => a.indexOf(x) === i); box.hidden = false;
    fill(box, h("div", { class: "jhh" }, h("h2", { text: t("Da vedere su JH TV") }), h("a", { href: "./#ondemand", text: t("Tutto il catalogo") })), h("ul", {}, ...M.map((x) => h("li", {}, h("a", { href: "./#guarda/" + x.id }, h("img", { src: F.ytThumb(x.id), alt: "", loading: "lazy" }), h("b", { text: x.t })), h("button", { type: "button", class: "lk", text: t("Parlane"), onclick: serve(() => compositore({ ref: { k: "film", id: x.id, t: x.t.slice(0, 160) } })) }))))); });
  return box;
}
function invito() { return h("section", { class: "invito" }, h("h1", { text: t("Il posto dove i creator parlano con chi li guarda.") }), h("p", { text: t("Post, storie, Shorts e dirette insieme ai film e ai canali di JH TV. Con lo stesso account.") }), h("div", { class: "btns" }, h("button", { class: "bt main", type: "button", text: t(S.user ? "Crea il tuo profilo" : "Entra con Google"), onclick: conProfilo }), h("a", { class: "bt", href: "#esplora", text: t("Dai un'occhiata") }))); }
/* ---------- da dove si comincia: riga per scrivere, spunto del giorno, interessi, primi passi ---------- */
const INTERESSI = ["cinema", "musica", "palermo", "sicilia", "animazione", "videogiochi", "cucina", "viaggi", "sport", "fotografia", "teatro", "tecnologia"];
const SPUNTI = [["Quale film su JH TV consigli a tutti?", "consigliato"], ["A cosa stai lavorando in questi giorni?", "dietrolequinte"], ["In quale posto della tua città gireresti una scena?", "locationperfetta"], ["Quale canzone hai in testa oggi?", "musica"], ["Com'era il tuo primo video?", "imieiinizi"], ["Quale creator merita di essere scoperto?", "dascoprire"], ["Che cosa guardi stasera su JH TV?", "staserasujhtv"]];
const spunto = (i = 0) => SPUNTI[(Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) + i) % SPUNTI.length], conSpunto = ([x, g]) => t(x) + "\n\n\n#" + g;
const apri = (o) => serve(() => compositore(o));
function spuntoBox() { const s = spunto(); return h("section", { class: "spu", "aria-label": t("Lo spunto di oggi") }, h("p", {}, h("small", { text: t("Lo spunto di oggi") }), h("b", { text: t(s[0]) })), h("button", { class: "bt sm", type: "button", text: t("Rispondi"), onclick: apri({ testo: conSpunto(s) }) }), h("a", { class: "lk", href: "#tag/" + s[1], text: t("Leggi le risposte") })); }
function scriviBox() {
  return h("section", { class: "scr", "aria-label": t("Pubblica") }, h("div", { class: "scr1" }, S.io ? foto(S.io) : h("span", { class: "fo", "aria-hidden": "true" }, ic("io")), h("button", { class: "scrb", type: "button", text: t("A cosa stai lavorando?"), onclick: apri() })),
    h("div", { class: "scr2" }, h("button", { type: "button", onclick: apri({ film: true }) }, ic("tv"), t("Parla di un film")), h("button", { type: "button", onclick: apri({ kind: "short" }) }, ic("short"), t("Short")), h("button", { type: "button", onclick: apri({ kind: "storia" }) }, ic("piu"), t("Storia"))));
}
/* gli interessi restano su questo dispositivo: servono solo a ordinare «Per te» */
function interessi(fatto) {
  const G = leggi("jh_soc_gusti", {}), d = finestra("Che cosa ti interessa?", h("div", {}, h("p", { text: t("Scegli quello che vuoi: «Per te» parte da qui. Resta su questo dispositivo.") }), h("div", { class: "chips" }, ...INTERESSI.map((x) => h("button", { type: "button", "aria-pressed": String((G[x] || 0) >= 3), text: "#" + x, onclick: (e) => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); if (on) G[x] = Math.max(3, G[x] || 0); else delete G[x]; scrivi("jh_soc_gusti", G); } }))), h("div", { class: "btns" }, bt("Fatto", () => d.close(), "main"))), "stretta");
  d.addEventListener("close", () => fatto?.());
}
const invita = async () => { await condividi(t("Sono su JH Social, il social di JH TV. Vieni a trovarmi!"), "https://jhtv.eu/" + (S.io?.handle ? "@" + S.io.handle : "social.html")); const P = leggi("jh_soc_passi", {}); P.inv = 1; scrivi("jh_soc_passi", P); };
function primiPassi() {
  const box = h("section", { class: "passi", hidden: true, "aria-labelledby": "passih" }); if (!S.io || leggi("jh_soc_passi", {}).no) return box;
  const dis = (post) => {
    const V4 = [["Scegli i tuoi interessi", Object.values(leggi("jh_soc_gusti", {})).some((x) => x >= 3), () => interessi(() => dis(post))], ["Segui qualcuno", S.seguo.size > 0, () => { location.hash = "#esplora"; }], ["Presentati con un post", post, () => compositore({ testo: t("Ciao, sono {n}. Nella vita mi occupo di…", { n: S.io.name }) + "\n\n#mipresento", fatto: (r) => { dis(true); main.querySelector(".vuotop")?.remove(); main.querySelector(".col")?.prepend(postEl(r)); } })], ["Invita una persona", !!leggi("jh_soc_passi", {}).inv, async () => { await invita(); dis(post); }]], n = V4.filter((x) => x[1]).length;
    box.hidden = n === V4.length; fill(box, h("div", { class: "pah" }, h("h2", { id: "passih", text: t("I tuoi primi passi") }), h("small", { text: t("{a} di {b}", { a: n, b: V4.length }) }), bi("via", "Nascondi i primi passi", () => { scrivi("jh_soc_passi", { ...leggi("jh_soc_passi", {}), no: 1 }); box.remove(); })),
      h("ol", {}, ...V4.map(([x, ok, f]) => h("li", { class: ok ? "ok" : "" }, h("button", { type: "button", disabled: ok, onclick: f }, h("i", { "aria-hidden": "true", text: ok ? "✓" : "" }), h("span", { text: t(x) }), ok ? h("span", { class: "vh", text: t("fatto") }) : null)))));
  };
  C.elenco("u:" + S.user.uid, null, 1).then((L) => dis(L.length > 0)).catch(() => {}); return box;
}
function vCasa(su) {
  const box = h("div", { class: "col" }); fill(main, S.io ? null : invito(), barraStorie(), scriviBox(), primiPassi(), schede(su), box);
  if (su === "seguiti") {
    if (!S.io) return box.append(vuoto("Segui qualcuno", "Entra e scegli chi seguire: i suoi post arrivano qui, in ordine di tempo."));
    let tutti = null; return flusso(box, async () => { tutti ||= await C.dagliAmici(); const L = tutti.slice(0, 60); L.ultimo = null; return L; }, { vuoto: () => vuoto("Qui arrivano i post di chi segui", S.seguo.size ? "Per ora non c'è niente di nuovo." : "Trova i primi creator da seguire.", h("a", { class: "bt main", href: "#esplora", text: t("Esplora") })) });
  }
  flusso(box, (p) => C.recenti(p), { ordina: perTe, dopo: (n) => n === 1 ? spuntoBox() : n === 3 ? daJhtv() : null, vuoto: () => h("div", {}, spuntoBox(), h("p", { class: "vuotop", text: t("Qui non ha ancora scritto nessuno. Rispondi allo spunto di oggi, oppure parla di uno di questi film.") }), daJhtv(8)) });
}

/* ---------- storie e dirette ---------- */
let lives = [];
function barraStorie() {
  const ul = h("ul", { class: "sto" }), box = h("section", { class: "stos", "aria-label": t("Storie e dirette"), hidden: !storieViste().length }, ul);
  const crea = () => h("li", {}, h("button", { class: "ts crea", type: "button", onclick: serve(() => compositore({ kind: "storia" })) }, ic("piu"), h("b", { text: t("La tua storia") })));
  ul.append(crea());
  (async () => { const [L] = await Promise.all([C.storie().catch(() => []), caricaLive()]); if (!box.isConnected) return; const V2 = storieViste(), G = new Map(); L.sort((a, b) => ms(a.at) - ms(b.at)).forEach((s) => { if (!G.has(s.uid)) G.set(s.uid, []); G.get(s.uid).push(s); });
    const P = [...G.values()].map((A) => ({ A, nuova: A.some((s) => !V2.includes(s.id)), io: A[0].uid === S.user?.uid, am: S.seguo.has(A[0].uid) })).sort((a, b) => b.io - a.io || b.nuova - a.nuova || b.am - a.am || ms(b.A.at(-1).at) - ms(a.A.at(-1).at));
    box.hidden = !P.length && !lives.length; // senza storie la barra non serve: «Storia» è già nella riga per scrivere
    fill(ul, crea(), ...lives.map((x) => h("li", {}, h("a", { class: "ts live", href: "./live.html?c=" + encodeURIComponent(x.id) }, h("img", { src: F.ytThumb(x.vid), alt: "" }), h("em", { text: t("In diretta") }), h("b", { text: x.name })))),
      ...P.map(({ A, nuova, io }, i) => h("li", {}, h("button", { class: "ts bg" + A.at(-1).bg + (nuova ? " nuova" : ""), type: "button", "aria-label": t(nuova ? "Storia nuova di {n}" : "Storia di {n}", { n: A[0].name }), onclick: () => visore(P.map((x) => x.A), i) }, A.at(-1).m.startsWith("yt:") ? h("img", { src: F.ytThumb(A.at(-1).m.slice(3)), alt: "", loading: "lazy" }) : h("span", { class: "tst", text: A.at(-1).text.slice(0, 50) }), foto(A[0]), h("b", { text: io ? t("Tu") : A[0].name })))));
  })(); return box;
}
async function caricaLive() { try { const Lc = await import("./jhtv-livechat.js" + V), s = await S.fs.getDocs(S.fs.collection(S.db, "lives")); lives = s.docs.map((x) => ({ id: x.id, ...x.data() })).filter((x) => Lc.liveOn(x)); } catch (e) { lives = []; } }
function visore(G, g) {
  let k = Math.max(0, G[g].findIndex((s) => !storieViste().includes(s.id))), T = null; const corpo = h("div", { class: "vsb" }), barre = h("div", { class: "vsp", "aria-hidden": "true" }), testa = h("div", { class: "vsh" }), pie = h("div", { class: "vsf" });
  const d = h("dialog", { class: "vs", "aria-label": t("Storie") }, h("div", { class: "vsi" }, barre, testa, corpo, pie)); d.addEventListener("close", () => { clearTimeout(T); d.remove(); if (!rotta || rotta === "seguiti") $("main").querySelector(".stos")?.replaceWith(barraStorie()); });
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vai = (n) => { clearTimeout(T); k += n; if (k >= G[g].length) { g++; k = 0; } else if (k < 0) { g--; if (g >= 0) k = G[g].length - 1; } if (g < 0) { g = 0; k = 0; } if (g >= G.length) return d.close(); mostra(); };
  function mostra() {
    const s = G[g][k], mia = s.uid === S.user?.uid; scrivi("jh_soc_storie", [...new Set([s.id, ...storieViste()])].slice(0, 400)); C.storiaVista(s);
    fill(barre, ...G[g].map((x, i) => h("i", { class: i < k ? "fatta" : i === k ? "ora" + (s.m || calmo ? " ferma" : "") : "" })));
    fill(testa, h("a", { class: "chi", href: linkP(s.uid), onclick: () => d.close() }, foto(s), h("span", {}, h("b", { text: s.name }), h("small", { text: fa(ms(s.at)) }))), mia ? bi("via", "Elimina la storia", async () => { if (confirm(t("Eliminare questa storia?")) && await prova(() => C.storiaVia(s), "Storia eliminata.")) d.close(); }, "canc") : bt("Segnala", serve(() => segnalaF({ k: "storia", id: s.id, p: "storie/" + s.id, uid: s.uid, testo: s.text })), "sm"), h("button", { class: "bt sm", type: "button", text: t("Chiudi"), onclick: () => d.close() }));
    corpo.className = "vsb bg" + s.bg + (s.m ? " conm" : ""); fill(corpo, s.m ? media(s.m, { alto: true, titolo: s.text }) : null, s.text ? h("p", { class: "vst" + (s.text.length > 90 ? " l" : "") }, ...testo(s.text)) : null, s.ref ? refCard(s.ref) : null);
    const r = h("input", { maxlength: "500", placeholder: t("Rispondi a {n}…", { n: s.name }), "aria-label": t("Rispondi alla storia"), onfocus: () => clearTimeout(T) }), vis = h("span", { class: "picc" }); if (mia) C.vista(s).then((n) => { vis.textContent = conta(n, "persona l'ha vista", "persone l'hanno vista"); }).catch(() => {});
    fill(pie, bi("sx", "Precedente", () => vai(-1)), mia ? vis : h("form", { onsubmit: serveForm(async () => { const x = r.value.trim(); if (!x) return; if (await prova(async () => C.scriviMsg({ id: s.uid, name: s.name, photo: s.photo }, chat.find((y) => y.id === C.chatId(s.uid)), x), "Risposta inviata nei messaggi.")) { r.value = ""; } }) }, r), bi("dx", "Successivo", () => vai(1)));
    if (!s.m && !calmo) T = setTimeout(() => vai(1), 6000);
  }
  d.addEventListener("keydown", (e) => { if (/INPUT/.test(e.target.tagName)) return; if (e.key === "ArrowRight") vai(1); if (e.key === "ArrowLeft") vai(-1); });
  corpo.addEventListener("click", (e) => { if (e.target.closest("a,button,iframe,.med")) return; const b = corpo.getBoundingClientRect(); vai(e.clientX < b.left + b.width / 3 ? -1 : 1); });
  document.body.append(d); d.showModal(); mostra();
}
const serveForm = (f) => (e) => { e.preventDefault(); serve(f)(); };

/* ---------- nuovo post, Short o storia; correzione di un post ---------- */
function compositore({ kind = "post", ref = null, post = null, testo = "", film = false, fatto } = {}) {
  let tipo = post?.kind || kind, M = [...(post?.media || [])], R = post?.ref || ref, bg = 0; const prog = post && ms(post.at) > Date.now();
  const tx = h("textarea", { rows: "5", placeholder: t("A cosa stai lavorando?"), "aria-label": t("Testo") }), n = h("small", { class: "picc" }), msg = h("p", { class: "msg", role: "status" }), li = h("input", { inputmode: "url", placeholder: "https://…", "aria-label": t("Link da YouTube, Instagram, Facebook o TikTok") }), LM = h("ul", { class: "cmm" }), refB = h("div"), sf = h("div", { class: "bgs", role: "group", "aria-label": t("Sfondo") }), ant = h("div");
  const sp = h("input", { type: "checkbox", checked: !!post?.spons }), spn = h("input", { maxlength: "80", placeholder: t("Nome dell'azienda"), value: post?.spons || "" }), cm = h("input", { type: "checkbox", checked: post ? post.comm : true }), locale = (m) => { const d = new Date(m - new Date().getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); }, qu = h("input", { type: "datetime-local", min: locale(Date.now()), value: prog ? locale(ms(post.at)) : "" });
  tx.value = post?.text || testo; const max = () => tipo === "storia" ? 280 : 2200, go = h("button", { class: "bt main", type: "submit" });
  const spF = campo("Con chi collabori?", spn, "Chi legge deve sapere che il post è pagato: lo scriviamo in testa."), op = h("details", { class: "opz", open: !!(prog || post?.spons) }, h("summary", { text: t("Altre opzioni") }), h("label", { class: "spunta" }, sp, h("span", { text: t("È un post sponsorizzato") })), spF, h("label", { class: "spunta" }, cm, h("span", { text: t("Permetti i commenti") })), post && !prog ? null : campo("Pubblica più tardi", qu, "Fino a 60 giorni. Lascia vuoto per pubblicare adesso."));
  const aggM = () => { const r = C.daLink(li.value); if (r.err) return F.say(msg, t(r.err), "err"); if (tipo !== "post") M = [r.m]; else if (M.includes(r.m)) return F.say(msg, t("Questo contenuto c'è già."), "err"); else if (M.length >= 10) return F.say(msg, t("Puoi mettere al massimo 10 contenuti."), "err"); else M.push(r.m); li.value = ""; F.say(msg, r.alto && tipo === "post" && M.length === 1 ? t("È un video verticale: puoi pubblicarlo anche come Short.") : ""); dis(); };
  const tipi = post ? null : h("div", { class: "seg", role: "group", "aria-label": t("Tipo") }, ...[["post", "Post"], ["short", "Short"], ["storia", "Storia"]].map(([k, x]) => h("button", { type: "button", "data-k": k, text: t(x), onclick: () => { tipo = k; if (k !== "post") M = M.slice(0, 1); dis(); } })));
  function dis() {
    tipi?.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === tipo)); tx.maxLength = max(); n.textContent = tx.value.length + " / " + max(); op.hidden = tipo === "storia"; spF.hidden = !sp.checked; sf.hidden = tipo !== "storia"; if (spB) spB.hidden = !!tx.value.trim() || tipo === "short"; liB.hidden = !!post; reB.hidden = !!post;
    fill(LM, ...M.map((m, i) => h("li", {}, m.startsWith("yt:") ? h("img", { src: F.ytThumb(m.slice(3)), alt: "" }) : h("span", { text: C.SERV[m.slice(0, 2)] }), post ? null : bi("via", "Togli", () => { M.splice(i, 1); dis(); }), !post && i ? bi("sx", "Sposta prima", () => { [M[i - 1], M[i]] = [M[i], M[i - 1]]; dis(); }) : null)));
    fill(refB, R ? h("div", { class: "cref" }, refCard(R), post ? null : bi("via", "Togli il collegamento", () => { R = null; dis(); })) : null);
    fill(sf, ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => h("button", { type: "button", class: "bg" + i, "aria-pressed": String(bg === i), "aria-label": t("Sfondo {n}", { n: i + 1 }), onclick: () => { bg = i; dis(); } })));
    fill(ant, tipo === "storia" && !M.length ? h("div", { class: "vsb mini bg" + bg, "aria-hidden": "true" }, h("p", { class: "vst l", text: tx.value || t("La tua storia") })) : null);
    go.textContent = t(post ? "Salva le modifiche" : tipo === "storia" ? "Pubblica per 24 ore" : qu.value ? "Programma" : "Pubblica");
  }
  /* collega un film, un canale di JH TV */
  const cq = h("input", { type: "search", placeholder: t("Cerca un film, una serie o un canale"), "aria-label": t("Cerca su JH TV") }), cr = h("ul", { class: "crr" }); let CT = null;
  cq.addEventListener("input", async () => { CT ||= await C.catalogo(); const q = C.tagNorm(cq.value.trim()); const L = q.length < 2 ? [] : [...C.CANALI.filter((x) => C.tagNorm(x[1]).includes(q)).map((x) => ({ k: "canale", id: x[0], t: x[1] })), ...CT.filter((x) => C.tagNorm(x.t).includes(q)).map((x) => ({ k: "film", id: x.id, t: x.t.slice(0, 160) }))].slice(0, 6); fill(cr, ...L.map((r) => h("li", {}, h("button", { type: "button", text: r.t, onclick: () => { R = r; cq.value = ""; cr.replaceChildren(); dis(); } }))), q.length > 1 && !L.length ? h("li", { class: "picc", text: t("Nessun titolo con questo nome.") }) : null); });
  const liB = h("div", { class: "agg" }, campo("Foto o video", h("div", { class: "agr" }, li, h("button", { class: "bt", type: "button", text: t("Aggiungi"), onclick: aggM })), "Incolla il link da YouTube, Instagram, Facebook o TikTok. Per un carosello aggiungine più di uno.")), reB = h("details", { class: "opz", open: !!ref || film }, h("summary", { text: t("Collega a JH TV") }), cq, cr);
  const spB = post || ref || testo ? null : h("div", { class: "chips" }, ...[0, 1, 2].map((i) => spunto(i)).map((x) => h("button", { type: "button", text: t(x[0]), onclick: () => { tx.value = conSpunto(x); dis(); tx.focus(); tx.setSelectionRange(tx.value.lastIndexOf("\n\n") + 1, tx.value.lastIndexOf("\n\n") + 1); } })));
  const f = h("form", { class: "comp", novalidate: true }, tipi, tx, n, spB, sf, ant, LM, liB, refB, reB, op, h("div", { class: "btns" }, go), msg);
  li.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); aggM(); } }); li.addEventListener("paste", () => setTimeout(() => { if (!C.daLink(li.value).err) aggM(); })); for (const x of [tx, sp, qu]) x.addEventListener("input", dis);
  const d = finestra(post ? "Modifica il post" : "Pubblica su JH Social", f); dis(); (film ? cq : tx).focus(); if (testo) { const k = testo.lastIndexOf("\n#"); if (k > 0) tx.setSelectionRange(k, k); }
  /* chiudere per sbaglio non deve far perdere quello che hai scritto */
  const boz = "jh_soc_bozza"; if (!post && !ref && !testo && leggi(boz, "")) { tx.value = leggi(boz, ""); dis(); } d.addEventListener("close", () => { if (!post) scrivi(boz, ok ? "" : tx.value.slice(0, 2200)); }); let ok = false;
  f.addEventListener("submit", async (e) => { e.preventDefault(); if (li.value.trim()) { aggM(); if (li.value.trim()) return; } const text = tx.value.trim(), q = qu.value ? +new Date(qu.value) : 0;
    if (!text && !M.length && !R) return F.say(msg, t("Scrivi qualcosa o aggiungi un contenuto."), "err"); if (tipo === "short" && !M.length) return F.say(msg, t("Per uno Short serve il link di un video verticale."), "err"); if (tipo !== "storia" && sp.checked && !spn.value.trim()) { op.open = true; spn.focus(); return F.say(msg, t("Scrivi con quale azienda collabori."), "err"); } if (q && (!post || prog) && (q < Date.now() + 60000 || q > Date.now() + 59 * 864e5)) return F.say(msg, t("Scegli un orario futuro, entro 60 giorni."), "err");
    go.disabled = true; F.say(msg, t("Pubblico…")); try { let r; const spons = sp.checked ? spn.value.trim() : "";
      if (post) r = await C.correggi(post, { text, spons, comm: cm.checked, quando: prog && q ? q : 0 }); else if (tipo === "storia") await C.nuovaStoria({ text, bg, m: M[0], ref: R }); else r = await C.pubblica({ kind: tipo, text, media: M, ref: R, spons, comm: cm.checked, quando: q });
      ok = true; d.close(); toast(t(post ? "Modifiche salvate." : q ? "Programmato: lo trovi nel tuo Studio." : tipo === "storia" ? "Storia pubblicata: resta 24 ore." : "Pubblicato!")); if (fatto) fatto(r); else if (tipo === "storia" || !r || q) vai(true); else { const c = main.querySelector(".col"); if (c && (!rotta || rotta === "seguiti")) { c.querySelector(".vuoto, .vuotop")?.remove(); c.prepend(postEl(r)); } else location.hash = "#p/" + r.id; } }
    catch (x) { go.disabled = false; F.say(msg, errore(x), "err"); } });
}

/* ---------- un post con i commenti ---------- */
async function vPost(id) {
  fill(main, attesa()); const g = giro, p = await C.unPost(id); if (g !== giro) return; if (!p) return fill(main, vuoto("Post non disponibile", "Forse è stato eliminato o non è ancora uscito.", h("a", { class: "bt main", href: "#", text: t("Torna alla prima pagina") })));
  const ul = h("ul", { class: "comm" }), tx = h("textarea", { rows: "1", maxlength: "600", placeholder: t("Scrivi un commento…"), "aria-label": t("Commento") }), inv = h("button", { class: "bt main", type: "submit", text: t("Commenta") });
  const riga = (x) => { const li = h("li", { "data-u": x.uid }, h("a", { href: linkP(x.uid) }, foto(x, "p")), h("div", {}, h("p", {}, h("a", { class: "cn", href: linkP(x.uid), text: x.name }), x.uid === p.uid ? h("em", { class: "gr", text: t("Autore") }) : null, h("small", { text: fa(ms(x.at)) })), h("p", { class: "ct" }, ...testo(x.text)), h("div", { class: "ca" }, h("button", { type: "button", class: "lk", text: t("Rispondi"), onclick: () => { tx.value = "@" + x.name.replace(/\s+/g, "") + " "; tx.focus(); } }), x.uid === S.user?.uid || p.uid === S.user?.uid || S.role === "admin" ? h("button", { type: "button", class: "lk", text: t("Elimina"), onclick: async () => { if (await prova(() => C.commentoVia(p, x), "Commento eliminato.")) li.remove(); } }) : null, x.uid !== S.user?.uid ? h("button", { type: "button", class: "lk", text: t("Segnala"), onclick: serve(() => segnalaF({ k: "commento", id: x.id, p: "post/" + p.id + "/commenti/" + x.id, uid: x.uid, testo: x.text }, li)) }) : null))); return li; };
  const f = h("form", { class: "cf", onsubmit: serveForm(async () => { const x = tx.value.trim(); if (!x) return; inv.disabled = true; const r = await prova(() => C.commenta(p, x)); inv.disabled = false; if (r) { tx.value = ""; ul.querySelector(".vuotoc")?.remove(); ul.append(riga(r)); } }) }, tx, inv);
  fill(main, h("a", { class: "ind", href: "#", onclick: (e) => { if (history.length > 1) { e.preventDefault(); history.back(); } } }, ic("sx"), t("Indietro")), postEl(p, 1), p.comm ? h("section", { class: "cs" }, h("h2", { text: t("Commenti") }), ul, f) : h("p", { class: "picc", text: t("Chi ha pubblicato ha chiuso i commenti.") }));
  document.title = p.name + " · JH Social"; if (!p.comm) return; const L = await C.commenti(id).catch(() => []); if (g !== giro) return; fill(ul, ...(L.length ? L.map(riga) : [h("li", { class: "vuotoc picc", text: t("Ancora nessun commento. Scrivi il primo.") })]));
  if (S.io) { const G = leggi("jh_soc_gusti", {}); p.tags.forEach((x) => { G[x] = (G[x] || 0) + 1; }); scrivi("jh_soc_gusti", Object.fromEntries(Object.entries(G).sort((a, b) => b[1] - a[1]).slice(0, 60))); }
}

/* ---------- Shorts: uno per schermata; il video parte solo in quello che stai guardando ---------- */
async function vShorts(id) {
  fill(main, attesa()); const g = giro, L = await C.elenco("short", null, 12).catch(() => []); if (g !== giro) return; if (id && !L.some((p) => p.id === id)) { const p = await C.unPost(id); if (p) L.unshift(p); } else if (id) L.unshift(...L.splice(L.findIndex((p) => p.id === id), 1));
  if (!L.length) return fill(main, vuoto("Ancora nessuno Short", "Pubblica il primo: incolla il link di un video verticale da YouTube Shorts, TikTok o Reels.", bt("Pubblica uno Short", serve(() => compositore({ kind: "short" })), "main")));
  const ul = h("ul", { class: "shs", tabindex: "0", "aria-label": "Shorts" }); let prima = L.ultimo, ora = null, inc = false;
  const slide = (p) => { const e = postEl(p), m = e.querySelector(".med"), li = h("li", { class: "sh" }, h("div", { class: "shv" }, m), h("div", { class: "shi" }, e)); li.m = m; return li; };
  const passo = (n) => { const A = [...ul.children], k = A.indexOf(ora) + n; A[k]?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const io = new IntersectionObserver((E) => { for (const e of E) if (e.isIntersecting && e.target !== ora) { ora?.m.chiudi(); ora = e.target; const k = ora.m.dataset.m.slice(0, 2); if (k === "yt" || leggi("jh_embed", {})[k]) ora.m.apri(); if (ul.lastChild === ora && prima && !inc) { inc = true; C.elenco("short", prima, 12).then((N) => { prima = N.ultimo; agg(N); inc = false; }).catch(() => {}); } } }, { root: ul, threshold: .6 });
  const agg = (N) => { for (const p of N) { const s = slide(p); ul.append(s); io.observe(s); } }; ferma.push(() => io.disconnect());
  fill(main, h("div", { class: "shw" }, h("h1", { class: "vh", text: "Shorts" }), ul, h("div", { class: "shn" }, bi("su", "Short precedente", () => passo(-1)), bi("giu", "Short successivo", () => passo(1))))); agg(L);
  ul.addEventListener("keydown", (e) => { if (/TEXTAREA|INPUT/.test(e.target.tagName)) return; if (e.key === "ArrowDown") { e.preventDefault(); passo(1); } if (e.key === "ArrowUp") { e.preventDefault(); passo(-1); } });
}

/* ---------- esplora, hashtag ---------- */
const persona = (p) => { const b = h("button", { class: "bt sm", type: "button" }), dip = () => { const si = S.seguo.has(p.id); b.textContent = t(si ? "Segui già" : "Segui"); b.classList.toggle("main", !si); b.setAttribute("aria-pressed", si); }; dip(); b.onclick = serve(async () => { b.disabled = true; await prova(() => C.segui(p, !S.seguo.has(p.id))); b.disabled = false; dip(); }); return h("li", { class: "per", "data-u": p.id }, h("a", { class: "chi", href: linkP(p.id) }, foto(p), h("span", {}, h("b", { text: p.name }), grado(p.tipo), h("small", { text: (p.handle ? "@" + p.handle + " · " : "") + conta(p.nf, "follower", "follower") }))), p.id === S.user?.uid ? null : b); };
const riquadro = (p) => h("li", {}, h("a", { class: "riq" + (p.kind === "short" ? " alto" : ""), href: (p.kind === "short" ? "#shorts/" : "#p/") + p.id, "aria-label": t("Post di {n}", { n: p.name }) + ": " + p.text.slice(0, 60) }, p.media[0]?.startsWith("yt:") ? h("img", { src: F.ytThumb(p.media[0].slice(3)), alt: "", loading: "lazy" }) : p.ref?.k === "film" && !p.media.length ? h("img", { src: F.ytThumb(p.ref.id), alt: "", loading: "lazy" }) : h("span", { class: "riqt", text: p.text.slice(0, 90) || C.SERV[p.media[0]?.slice(0, 2)] || p.ref?.t || "" }), p.media.length > 1 ? h("em", { text: "1/" + p.media.length }) : p.kind === "short" ? h("em", {}, ic("play")) : p.media[0] && !p.media[0].startsWith("yt:") ? h("em", { text: C.SERV[p.media[0].slice(0, 2)] }) : null));
const tendenze = (L) => { const n = new Map(); for (const p of L) for (const x of new Set(p.tags)) { const y = n.get(x) || { n: 0, v: 0 }; y.n++; y.v += 1 + Math.log2(1 + p.nl + p.nc); n.set(x, y); } return [...n].sort((a, b) => b[1].v - a[1].v).slice(0, 10); };
const tagLista = (T) => h("ul", { class: "tgs" }, ...T.map(([x, y]) => h("li", {}, h("a", { href: "#tag/" + x }, h("b", { text: "#" + x }), h("small", { text: conta(y.n, "post", "post") })))));
let recentiE = null; const base = () => recentiE ||= C.recenti(null, 100).then((L) => { setTimeout(() => { recentiE = null; }, 120000); return L; }).catch(() => []);
async function vEsplora() {
  const q = h("input", { type: "search", placeholder: t("Cerca persone o #hashtag"), "aria-label": t("Cerca") }), ris = h("div"), corpo = h("div", {}, attesa()); let T;
  q.addEventListener("input", () => { clearTimeout(T); T = setTimeout(async () => { const x = q.value.trim(); corpo.hidden = x.length > 1; if (x.length < 2) return ris.replaceChildren(); if (x[0] === "#") return fill(ris, h("p", {}, h("a", { class: "bt", href: "#tag/" + C.tagNorm(x.slice(1)), text: t("Apri {t}", { t: x }) }))); const L = await C.cercaPersone(x).catch(() => []); if (q.value.trim() !== x) return; const tg = C.tagNorm(x).replace(/\W/g, ""); fill(ris, h("ul", { class: "pers" }, ...L.map(persona)), L.length ? null : h("p", { class: "picc", text: t("Nessuna persona con questo nome.") }), tg.length > 1 ? h("p", {}, h("a", { class: "bt", href: "#tag/" + tg, text: t("Cerca l'hashtag {t}", { t: "#" + tg }) })) : null); }, 300); });
  fill(main, h("h1", { class: "tit", text: t("Esplora") }), h("div", { class: "cer" }, ic("lente"), q), ris, corpo); const g = giro, [L, P] = await Promise.all([base(), C.consigliati(12).catch(() => [])]); if (g !== giro) return;
  const Te = tendenze(L), M = L.filter((p) => p.media.length || p.ref).sort((a, b) => b.nl + 2 * b.nc - a.nl - 2 * a.nc || ms(b.at) - ms(a.at));
  fill(corpo, Te.length ? h("section", {}, h("h2", { text: t("Di cosa si parla") }), tagLista(Te)) : null, h("section", {}, h("h2", { text: t("Parti da un tema") }), h("div", { class: "chips" }, ...INTERESSI.map((x) => h("a", { href: "#tag/" + x, text: "#" + x })))), P.length ? h("section", {}, h("h2", { text: t("Persone da seguire") }), h("ul", { class: "pers" }, ...P.slice(0, 6).map(persona))) : null, M.length ? h("section", {}, h("h2", { text: t("I più apprezzati") }), h("ul", { class: "griglia" }, ...M.slice(0, 30).map(riquadro))) : null, !L.length ? vuoto("Qui troverai nuovi creator", "I primi post stanno per arrivare. Vuoi iniziare tu?", bt("Scrivi un post", serve(() => compositore()), "main")) : null);
}
function vTag(x) { const box = h("div", { class: "col" }); fill(main, h("h1", { class: "tit", text: "#" + x }), box); flusso(box, (p) => C.elenco("t:" + x, p), { vuoto: () => vuoto("Nessun post con questo hashtag", "Usalo tu per primo.", bt("Scrivi un post", serve(() => compositore({ testo: "\n\n#" + x })), "main")) }); }

/* ---------- profilo ---------- */
async function vProfilo(u) {
  fill(main, attesa()); const g = giro, p = await C.profilo(u).catch(() => null); if (g !== giro) return; const mio = u === S.user?.uid;
  if (!p) return fill(main, mio ? vuoto("Non hai ancora un profilo social", "Bastano un nome e un tocco: l'account è quello di JH TV.", h("button", { class: "bt main", type: "button", text: t("Crea il tuo profilo"), onclick: async () => { if (await conProfilo()) vai(true); } })) : vuoto("Profilo non disponibile", "Forse è stato eliminato."));
  const blocc = S.blocchi.has(u), seg = h("button", { class: "bt", type: "button" }), nf = h("b"), dip = () => { const si = S.seguo.has(u); seg.textContent = t(si ? "Segui già" : "Segui"); seg.classList.toggle("main", !si); seg.setAttribute("aria-pressed", si); nf.textContent = num(p.nf); }; dip();
  seg.onclick = serve(async () => { const si = !S.seguo.has(u); seg.disabled = true; if (await prova(() => C.segui(p, si))) p.nf += si ? 1 : -1; seg.disabled = false; dip(); });
  const corpo = h("div"), url = "https://jhtv.eu/" + (p.handle ? "@" + p.handle : "social.html#u/" + u), sch = h("div", { class: "sch", role: "tablist" });
  const V3 = [["griglia", "Contenuti"], ["post", "Post"], ...(p.tipo ? [["tv", "Su JH TV"]] : []), ...(mio ? [["salvati", "Salvati"]] : [])];
  const mostra = async (k) => { sch.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", b.dataset.k === k)); giro++; const g2 = giro; corpo.replaceChildren();
    if (k === "post") return flusso(corpo, (x) => C.elenco("u:" + u, x), { vuoto: () => vuoto("Ancora nessun post", "") });
    corpo.append(attesa()); let L = [], ult = null;
    if (k === "griglia") { L = await C.elenco("u:" + u, null, 30).catch(() => []); ult = L.ultimo; } else if (k === "salvati") L = (await Promise.all([...S.salvati].slice(0, 60).map(C.unPost))).filter(Boolean);
    else { const s = await S.fs.getDocs(S.fs.query(S.fs.collection(S.db, "videos"), S.fs.where("owner", "==", u), S.fs.where("status", "==", "approved"), S.fs.where("publishAt", "<=", S.fs.Timestamp.fromMillis(Date.now() - 120000)), S.fs.orderBy("publishAt", "desc"), S.fs.limit(30))).catch(() => null), D = s ? s.docs.map((x) => ({ id: x.id, ...x.data() })) : []; if (g2 !== giro) return; return fill(corpo, D.length ? h("ul", { class: "griglia" }, ...D.map((v) => h("li", {}, h("a", { class: "riq", href: "./canale.html?v=" + encodeURIComponent(v.id) }, h("img", { src: F.ytThumb(v.yt), alt: v.title, loading: "lazy" }))))) : vuoto("Nessun video su JH TV", ""), h("p", {}, h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(u), text: t("Apri il canale su JH TV") }))); }
    if (g2 !== giro) return; const ul = h("ul", { class: "griglia" }, ...L.map(riquadro)), alt = ult ? h("button", { class: "bt", type: "button", text: t("Mostra altri"), onclick: async () => { const N = await C.elenco("u:" + u, ult, 30).catch(() => []); ult = N.ultimo; ul.append(...N.map(riquadro)); if (!ult) alt.remove(); } }) : null;
    fill(corpo, L.length ? ul : vuoto(k === "salvati" ? "Non hai salvato niente" : "Ancora nessun contenuto", k === "salvati" ? "Tocca il segnalibro sotto un post: lo ritrovi qui, e lo vedi solo tu." : ""), alt); };
  fill(sch, ...V3.map(([k, x]) => h("button", { type: "button", role: "tab", "data-k": k, text: t(x), onclick: () => mostra(k) })));
  fill(main, h("div", { class: "cop" + (p.cover ? "" : " no") }, p.cover ? h("img", { src: "https://i.ytimg.com/vi/" + p.cover + "/maxresdefault.jpg", alt: "" }) : null), h("section", { class: "prof" }, foto(p, "g"), h("div", { class: "pnm" }, h("h1", { text: p.name }), h("p", {}, p.handle ? h("span", { text: "@" + p.handle }) : null, grado(p.tipo))),
    h("p", { class: "nums" }, nf, " " + t("follower")), p.bio ? h("p", { class: "bio" }, ...testo(p.bio)) : mio ? h("p", { class: "bio" }, h("button", { class: "lk", type: "button", text: t("Aggiungi una bio: aiuta gli altri a decidere se seguirti"), onclick: () => modificaProfilo(p) })) : null,
    h("div", { class: "btns" }, ...(mio ? [bt("Modifica il profilo", () => modificaProfilo(p), "main"), h("a", { class: "bt", href: "#studio", text: t("Il tuo Studio") }), bt("Invita una persona", invita)] : blocc ? [bt("Sblocca", async () => { if (await prova(() => C.blocca(u, p.name, false), "Sbloccato.")) vai(true); }, "main")] : [seg, h("a", { class: "bt", href: "#messaggi/" + u, text: t("Messaggio") })]),
      p.sost && !blocc ? h("a", { class: "bt", href: p.sost, target: "_blank", rel: "noopener nofollow", text: t("Sostieni") }) : null, !mio && p.spon && !blocc ? bt("Proponi una collaborazione", serve(() => propostaF(p))) : null, bi("condividi", "Condividi il profilo", () => condividi(p.name + " · JH Social", url)), mio ? null : bi("altro", "Altre azioni", (e) => apriMenu(e.currentTarget, [["Segnala", serve(() => segnalaF({ k: "profilo", id: u, p: "profili/" + u, uid: u, testo: p.name + " – " + p.bio })), 1], blocc ? null : ["Blocca", serve(async () => { await bloccaF(u, p.name); vai(true); }), 1]])))), sch, corpo);
  document.title = p.name + " · JH Social"; if (blocc) return fill(corpo, vuoto("Hai bloccato questa persona", "Non vedi i suoi contenuti.")); mostra(V3.some((x) => x[0] === rotta?.split("?")[1]) ? rotta.split("?")[1] : "griglia");
}
function modificaProfilo(p) {
  const n = h("input", { maxlength: "60", value: p.name }), hn = h("input", { maxlength: "30", value: p.handle, autocapitalize: "none" }), b = h("textarea", { rows: "3", maxlength: "500" }), cv = h("input", { inputmode: "url", value: p.cover ? "https://youtu.be/" + p.cover : "", placeholder: "https://youtu.be/…" }), so = h("input", { inputmode: "url", value: p.sost || "", placeholder: "https://ko-fi.com/…" }), sp = h("input", { type: "checkbox", checked: !!p.spon }), msg = h("p", { class: "msg", role: "status" }), go = h("button", { class: "bt main", type: "submit", text: t("Salva") }); b.value = p.bio || "";
  const U = [...S.blocchi], bl = U.length ? h("details", { class: "opz" }, h("summary", { text: t("Persone bloccate ({n})", { n: U.length }) }), h("ul", { class: "crr" }, ...U.map((u) => h("li", {}, h("a", { href: linkP(u), onclick: () => d.close(), text: t("Apri il profilo per sbloccarlo") }))))) : null;
  const via = h("button", { class: "bt danger", type: "button", text: t("Elimina il profilo social"), onclick: async () => { if (!confirm(t("Eliminare il profilo JH Social? Spariscono post, storie, messaggi, like e commenti. L'account JH TV resta."))) return; via.disabled = true; F.say(msg, t("Cancello tutto: può servire un minuto…")); if (await prova(() => F.deleteSocial(S, S.user.uid), "Profilo eliminato.")) { d.close(); await C.caricaIo(); location.hash = "#"; vai(true); } else via.disabled = false; } });
  const f = h("form", { novalidate: true }, campo("Nome", n), campo("Nome utente", hn, "Diventa il tuo link: jhtv.eu/@nome"), campo("Biografia", b), campo("Copertina", cv, "Il link di un tuo video YouTube: usiamo la sua immagine."), campo("Pulsante «Sostieni»", so, "La tua pagina PayPal, Ko-fi, Buy Me a Coffee, Patreon, Tipeee o Satispay. JH TV non tocca i soldi e non prende commissioni."), h("label", { class: "spunta" }, sp, h("span", { text: t("Accetto proposte dagli sponsor dal mio profilo") })), h("div", { class: "btns" }, go), msg,
    h("details", { class: "opz" }, h("summary", { text: t("Privacy e account") }), h("p", { class: "picc", text: t("Foto e nome vengono dal tuo account o dal canale JH TV.") }), h("div", { class: "btns" }, bt("Chiedi di nuovo prima di aprire Instagram, Facebook e TikTok", () => { C.consensoVia(); toast(t("Fatto.")); }), h("a", { class: "bt", href: "./privacy.html", text: t("Informativa privacy") }), via)), bl);
  const d = finestra("Modifica il profilo", f);
  f.addEventListener("submit", async (e) => { e.preventDefault(); const hd = hn.value.trim().toLowerCase(), c = cv.value.trim(), cy = c ? F.ytId(c) : "", s = so.value.trim();
    if (!n.value.trim()) return F.say(msg, t("Scrivi il tuo nome."), "err"); if (!C.HANDLE.test(hd)) return F.say(msg, t("Il nome utente va da 3 a 30 caratteri: lettere, numeri, punti e trattini."), "err"); if (c && !cy) return F.say(msg, t("Per la copertina serve il link di un video YouTube."), "err"); if (s && !/^https:\/\/(www\.)?(paypal\.me|paypal\.com|ko-fi\.com|buymeacoffee\.com|patreon\.com|tipeee\.com|satispay\.com|web\.satispay\.com)\/.+/.test(s)) return F.say(msg, t("Il pulsante Sostieni accetta solo PayPal, Ko-fi, Buy Me a Coffee, Patreon, Tipeee e Satispay."), "err");
    go.disabled = true; const z = await C.bozzaProfilo().catch(() => ({})); try { await C.salvaProfilo({ name: n.value.trim(), handle: hd, bio: b.value.trim(), cover: cy, sost: s, spon: sp.checked, photo: z.photo || p.photo || "", tipo: z.tipo ?? p.tipo }); d.close(); toast(t("Profilo aggiornato.")); vai(true); menu(); } catch (x) { go.disabled = false; F.say(msg, errore(x), "err"); } });
}
function propostaF(p) {
  const n = h("input", { maxlength: "80" }), a = h("input", { maxlength: "80" }), m = h("input", { type: "email", maxlength: "120", value: S.user.email || "" }), b = h("input", { maxlength: "60" }), x = h("textarea", { rows: "4", maxlength: "2000" }), msg = h("p", { class: "msg", role: "status" }), go = h("button", { class: "bt main", type: "submit", text: t("Manda la proposta") });
  const f = h("form", { novalidate: true }, h("p", { text: t("{n} riceve questi dati e ti risponde per email. JH TV non fa da intermediario.", { n: p.name }) }), campo("Il tuo nome", n), campo("Azienda o attività", a), campo("Email", m), campo("Budget (facoltativo)", b), campo("Che cosa hai in mente?", x), h("div", { class: "btns" }, go), msg), d = finestra("Proponi una collaborazione", f);
  f.addEventListener("submit", async (e) => { e.preventDefault(); const y = { nome: n.value.trim(), azienda: a.value.trim(), mail: m.value.trim(), budget: b.value.trim(), msg: x.value.trim() }; if (y.nome.length < 2 || y.azienda.length < 2 || !/^[^@ ]+@[^@ ]+\.[^@ ]+$/.test(y.mail) || y.msg.length < 10) return F.say(msg, t("Completa nome, azienda, email e messaggio."), "err"); go.disabled = true; try { await C.proponi(p.id, y); d.close(); toast(t("Proposta inviata.")); } catch (z) { go.disabled = false; F.say(msg, errore(z), "err"); } });
}

/* ---------- messaggi ---------- */
const altro = (c) => { const u = c.u.find((x) => x !== S.user.uid) || c.u[0]; return { id: u, name: c.n?.[u] || t("Utente"), photo: c.f?.[u] || "" }; };
async function vMessaggi(u) {
  if (!await conProfilo()) return fill(main, vuoto("Messaggi", "Entra per scrivere ai creator e a chi ti segue.", bt("Entra", async () => { if (await conProfilo()) vai(true); }, "main")));
  const g = giro, lista = h("ul", { class: "chl" }), filo = h("section", { class: "chf" }); fill(main, h("div", { class: "ch" + (u ? " aperta" : "") }, h("div", { class: "chs" }, h("h1", { class: "tit", text: t("Messaggi") }), lista), filo));
  const dl = () => { const R = chat.filter((c) => !c.ok && c.da !== S.user.uid), N = chat.filter((c) => c.ok || c.da === S.user.uid), r = (c) => { const p = altro(c); return h("li", {}, h("a", { href: "#messaggi/" + p.id, class: (C.daLeggere(c) ? "nu" : "") + (p.id === u ? " su" : "") }, foto(p), h("span", {}, h("b", { text: p.name }), h("small", { text: c.last })), h("time", { text: fa(ms(c.at)) }))); };
    fill(lista, R.length ? h("li", { class: "chh", text: t("Richieste") }) : null, ...R.map(r), R.length && N.length ? h("li", { class: "chh", text: t("Conversazioni") }) : null, ...N.map(r), chat.length ? null : h("li", { class: "picc", text: t("Nessun messaggio. Apri un profilo e tocca «Messaggio» per scrivere.") })); };
  dl(); sulleChat.add(dl); ferma.push(() => sulleChat.delete(dl)); if (!u) return fill(filo, h("p", { class: "picc", text: t("Scegli una conversazione.") }));
  if (u === S.user.uid) { location.hash = "#messaggi"; return; }
  const id = C.chatId(u), p = await C.profilo(u).catch(() => null) || (chat.find((c) => c.id === id) ? altro(chat.find((c) => c.id === id)) : null); if (g !== giro) return; if (!p) return fill(filo, vuoto("Profilo non disponibile", "Forse è stato eliminato."));
  const ol = h("ol", { class: "ms", role: "log", tabindex: "0", "aria-label": t("Messaggi con {n}", { n: p.name }) }), pie = h("div", { class: "msf" }), tx = h("textarea", { rows: "1", maxlength: "2000", placeholder: t("Scrivi a {n}…", { n: p.name }), "aria-label": t("Messaggio") }), inv = h("button", { class: "bt main", type: "submit", text: t("Invia") }); let segue = null, st = "";
  const f = h("form", { onsubmit: (e) => { e.preventDefault(); manda(); } }, tx, inv), manda = async () => { const x = tx.value.trim(); if (!x) return; inv.disabled = true; if (await prova(() => C.scriviMsg(p, chat.find((c) => c.id === id), x))) { tx.value = ""; attacca(); } inv.disabled = false; tx.focus(); };
  tx.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer: fine)").matches) { e.preventDefault(); manda(); } });
  const dp = () => { const c = chat.find((x) => x.id === id), k = !c ? "nuova" : c.bl ? "bl" + c.bl : c.ok ? "ok" : c.da === S.user.uid ? "attesa" : "chiede"; if (k === st) return; st = k;
    fill(pie, k === "chiede" ? h("div", {}, h("p", { text: t("{n} vuole scriverti. Se accetti potete parlarvi liberamente.", { n: p.name }) }), h("div", { class: "btns" }, bt("Accetta", () => prova(() => C.accetta(id)), "main"), bt("Elimina", async () => { if (await prova(() => C.chatVia(id))) location.hash = "#messaggi"; }), bt("Blocca", () => bloccaF(u, p.name).then(() => C.bloccaChat(id, true)).catch(() => {}), "danger"))) : k === "attesa" ? h("p", { class: "picc", text: t("Messaggio inviato. Potrai scrivere ancora quando {n} accetta.", { n: p.name }) }) : k.startsWith("bl") ? h("p", { class: "picc" }, t("Questa conversazione è bloccata."), c.bl === S.user.uid ? bt("Sblocca", () => prova(() => C.bloccaChat(id, false)), "sm") : null) : [k === "nuova" ? h("p", { class: "picc", text: t("Se {n} non ti segue, riceve una richiesta: puoi mandare un solo messaggio finché non accetta.", { n: p.name }) }) : null, f]); };
  const attacca = () => { if (segue || !chat.some((c) => c.id === id)) return; segue = C.ascoltaMsg(id, (L) => { let gg = ""; fill(ol, ...L.flatMap((m) => { const q = new Date(ms(m.at) || Date.now()), x = q.toLocaleDateString(C.loc, { weekday: "long", day: "numeric", month: "long" }), s = x !== gg; gg = x; return [s ? h("li", { class: "msg-g", text: x }) : null, h("li", { class: m.uid === S.user.uid ? "io" : "" }, h("p", {}, ...testo(m.text)), h("time", { text: q.toLocaleTimeString(C.loc, { hour: "2-digit", minute: "2-digit" }) }), m.uid === S.user.uid ? null : h("button", { class: "lk", type: "button", text: t("Segnala"), onclick: () => segnalaF({ k: "messaggio", id: m.id, p: "chat/" + id + "/msg/" + m.id, uid: m.uid, testo: m.text }) }))]; }).filter(Boolean)); ol.scrollTop = ol.scrollHeight; const c = chat.find((x) => x.id === id); if (c && C.daLeggere(c)) C.letta(id); }); ferma.push(() => segue?.()); };
  fill(filo, h("header", { class: "chfh" }, h("a", { class: "bi", href: "#messaggi", "aria-label": t("Tutte le conversazioni") }, ic("sx")), h("a", { class: "chi", href: linkP(u) }, foto(p), h("b", { text: p.name })), bi("altro", "Altre azioni", (e) => apriMenu(e.currentTarget, [["Elimina la conversazione", async () => { if (confirm(t("Eliminare la conversazione? Sparisce per tutti e due.")) && await prova(() => C.chatVia(id))) location.hash = "#messaggi"; }, 1], ["Blocca", async () => { await bloccaF(u, p.name); if (S.blocchi.has(u)) C.bloccaChat(id, true).catch(() => {}); }, 1]]))), ol, pie);
  const agg = () => { dp(); attacca(); }; agg(); sulleChat.add(agg); ferma.push(() => sulleChat.delete(agg));
}
const sulleChat = new Set();

/* ---------- avvisi ---------- */
const FRASE = { like: "ha messo mi piace al tuo post", commento: "ha commentato:", segue: "ha iniziato a seguirti", proposta: "ti propone una collaborazione", mod: "Messaggio della redazione" };
async function vAvvisi() {
  if (!await conProfilo()) return fill(main, vuoto("Avvisi", "Entra per sapere chi ti segue, chi commenta e quando escono nuovi post."));
  const g = giro, V4 = primaVisti, box = h("div", {}, attesa()); await arrivati; if (g !== giro) return; vAvvisi.n = avvisi.length; fill(main, h("div", { class: "rigat" }, h("h1", { class: "tit", text: t("Avvisi") }), avvisi.length ? bt("Cancella tutti", async () => { if (await prova(() => C.avvisiVia(avvisi))) vai(true); }, "sm") : null), box);
  const nuovi = S.seguo.size ? (await C.dagliAmici(2).catch(() => [])).filter((p) => ms(p.at) > Date.now() - 6048e5).slice(0, 12).map((p) => ({ k: "post", da: p.uid, name: p.name, photo: p.photo, p: p.id, t: p.text.slice(0, 80), at: p.at })) : []; if (g !== giro) return;
  const L = [...avvisi, ...nuovi].sort((a, b) => ms(b.at) - ms(a.at)); scrivi("jh_soc_visti", Date.now()); menu();
  fill(box, L.length ? h("ul", { class: "avv" }, ...L.map((a) => h("li", { class: ms(a.at) > V4 ? "nu" : "" }, h("a", { href: a.k === "segue" ? linkP(a.da) : a.k === "proposta" ? "#studio/guadagni" : a.p ? "#p/" + a.p : "#regole" }, a.k === "mod" ? h("span", { class: "fo" }, h("img", { src: "logo-bug.png", alt: "" })) : foto(a), h("span", {}, h("p", {}, a.k === "mod" ? h("b", { text: t(FRASE.mod) }) : [h("b", { text: a.name }), " " + t(a.k === "post" ? "ha pubblicato un post" : FRASE[a.k])]), a.t ? h("small", { text: a.t }) : null), h("time", { text: fa(ms(a.at)) }))))) : vuoto("Nessun avviso", "Quando qualcuno ti segue, commenta o mette mi piace lo leggi qui."));
}

/* ---------- regole ---------- */
function vRegole() {
  const R = [["Pubblica solo ciò che puoi pubblicare", "Contenuti tuoi, o che hai il permesso di condividere. Il video resta sul servizio da cui lo colleghi."], ["Rispetta le persone", "Niente insulti, odio, molestie, minacce o dati privati di altri."], ["Proteggi i minori", "Zero tolleranza per contenuti che sessualizzano o mettono in pericolo chi ha meno di 18 anni: li segnaliamo alle autorità."], ["Niente violenza, nudità o contenuti pericolosi", "Vale anche per chi incoraggia l'autolesionismo o attività illegali."], ["La pubblicità si dichiara", "Se un'azienda ti paga o ti regala qualcosa, attiva «Post sponsorizzato». È la legge."], ["Niente spam, truffe o profili falsi", "Non fingerti un'altra persona o un'azienda."]];
  fill(main, h("article", { class: "reg" }, h("h1", { class: "tit", text: t("Regole di JH Social") }), ...R.map(([a, b]) => h("section", {}, h("h2", { text: t(a) }), h("p", { text: t(b) }))), h("section", {}, h("h2", { text: t("Come controlliamo") }), h("p", { text: t("Chiunque può segnalare un contenuto. Dopo cinque segnalazioni di persone diverse il post si nasconde da solo, finché la redazione non lo guarda. Chi ha pubblicato riceve il motivo della decisione e può contestarla.") }), h("p", {}, h("a", { class: "bt", href: "./#contatti", text: t("Contesta una decisione o segnala un problema") }))), h("section", {}, h("h2", { text: t("Età minima") }), h("p", { text: t("Per iscriverti devi avere almeno 14 anni.") }))));
}

/* ---------- colonna di destra, menu e percorso ---------- */
async function colonna() {
  if (!matchMedia("(min-width: 1100px)").matches) return; const [L, P] = await Promise.all([base(), C.consigliati(8).catch(() => [])]), T = tendenze(L).slice(0, 5), N = P.filter((p) => !S.seguo.has(p.id)).slice(0, 4);
  fill(lato, h("section", {}, h("h2", { text: t("In onda su JH TV") }), h("ul", { class: "can" }, ...C.CANALI.map(([k, n, u], i) => h("li", {}, h("a", { href: u }, h("i", { text: i + 1 }), n))))), lives.length ? h("section", {}, h("h2", { text: t("Creator in diretta") }), h("ul", { class: "can" }, ...lives.map((x) => h("li", {}, h("a", { href: "./live.html?c=" + encodeURIComponent(x.id) }, ic("dir"), x.name))))) : null, N.length ? h("section", {}, h("h2", { text: t("Persone da seguire") }), h("ul", { class: "pers" }, ...N.map(persona))) : null, T.length ? h("section", {}, h("h2", { text: t("Di cosa si parla") }), tagLista(T)) : null,
    h("p", { class: "picc pief" }, h("a", { href: "#regole", text: t("Regole") }), " · ", h("a", { href: "./privacy.html", text: "Privacy" }), " · ", h("a", { href: "./", text: "JH TV" }), " · ", lingue()));
}
const lingue = () => h("button", { class: "lk", type: "button", lang: C.lingua === "it" ? "en" : "it", text: C.lingua === "it" ? "English" : "Italiano", onclick: () => C.cambiaLingua(C.lingua === "it" ? "en" : "it") });
function menu() {
  const nm = chat.filter(C.daLeggere).length, na = avvisi.filter((a) => ms(a.at) > visti()).length, p = (rotta || "").split("/")[0], io = S.user ? "u/" + S.user.uid : "", pal = (n) => n ? h("em", { class: "pal", text: n > 9 ? "9+" : n }) : null;
  const v = (k, i, x, n, cls = "") => h("a", { href: "#" + k, class: cls, "aria-current": (k ? k === rotta || p === k.split("/")[0] && p !== "u" : !p || p === "seguiti") ? "page" : null, "aria-label": t(x) + (n ? ", " + n : "") }, ic(i), h("span", { text: t(x) }), pal(n));
  fill(nav, v("", "casa", "Home"), v("esplora", "lente", "Esplora"), h("button", { class: "nuovo", type: "button", onclick: serve(() => compositore()) }, ic("piu"), h("span", { text: t("Pubblica") })), v("shorts", "short", "Shorts"), v("messaggi", "msg", "Messaggi", nm, "largo"), v("avvisi", "campana", "Avvisi", na, "largo"), v("studio", "grafico", "Studio", 0, "largo"), S.user ? v(io, "io", "Profilo") : h("button", { type: "button", onclick: conProfilo }, ic("io"), h("span", { text: t("Entra") })));
  fill(sopra, v("avvisi", "campana", "Avvisi", na), v("messaggi", "msg", "Messaggi", nm), S.user ? v("studio", "grafico", "Studio") : null, h("a", { href: "./", class: "tvl", "aria-label": t("Torna a JH TV") }, ic("tv")), lingue());
}
let arrivati = Promise.resolve(), primaVisti = visti(), finiAscolti = []; function ascolta() { finiAscolti.forEach((f) => f()); finiAscolti = []; chat = []; avvisi = []; if (!S.io) return; let ok; arrivati = new Promise((r) => { ok = r; setTimeout(r, 6000); });
  finiAscolti = [C.ascoltaChat((L) => { chat = L.filter((c) => !S.blocchi.has(altro(c).id)); sulleChat.forEach((f) => f()); menu(); }), C.ascoltaAvvisi((L) => { avvisi = L.filter((a) => !S.blocchi.has(a.da)); ok(); menu(); if (rotta === "avvisi" && L.length !== vAvvisi.n) vai(true); })]; }
async function vai(forza) {
  const r = decodeURIComponent(location.hash.slice(1)); if (!forza && r === rotta || !pronto) return; const cambia = r !== rotta; rotta = r; giro++; ferma.forEach((f) => f()); ferma = []; chiudiTendina(); document.title = "JH Social"; const [p, a] = [r.split("/")[0], r.split("/").slice(1).join("/")]; document.body.dataset.p = p || "casa"; menu();
  if (r[0] === "@") { fill(main, attesa()); const g = giro, u = await C.perNome(r.slice(1)).catch(() => ""); if (g !== giro) return; u ? vProfilo(u) : fill(main, vuoto("Profilo non disponibile", "Nessuno usa questo nome.")); }
  else if (p === "esplora") vEsplora(); else if (p === "tag") vTag(C.tagNorm(a)); else if (p === "shorts") vShorts(a); else if (p === "p") vPost(a); else if (p === "u") vProfilo(a); else if (p === "messaggi") vMessaggi(a); else if (p === "avvisi") vAvvisi(); else if (p === "regole") vRegole();
  else if (p === "salvati" && S.user) { rotta = "u/" + S.user.uid + "?salvati"; vProfilo(S.user.uid); }
  else if (p === "studio") { if (!await conProfilo()) fill(main, vuoto("Il tuo Studio", "Entra per vedere i tuoi numeri e gestire i post.")); else { fill(main, attesa()); const X = await import("./jhsocial-studio.js" + V), box = h("div", { class: "stu" }); if (rotta !== r) return; fill(main, h("h1", { class: "tit", text: t("Il tuo Studio") }), box); X.studio(box, a, { nuovo: (o) => compositore(o), vai: () => vai(true) }); } }
  else vCasa(p === "seguiti" ? "seguiti" : "");
  if (cambia) { scrollTo(0, 0); if (forza !== "primo") main.focus({ preventScroll: true }); }
}
addEventListener("hashchange", () => vai());

if (!F.enabled) fill(main, vuoto("JH Social apre tra poco", ""));
else {
  await C.orologio();
  F.onAccount(async (s) => {
    accedi.d?.close(); S.user = s.user; S.role = s.role || "user"; if (s.m) C.usa(s.m); if (s.suspended) { document.body.dataset.p = "stop"; return fill(main, vuoto("Account sospeso", "Il tuo account è sospeso. Per chiarimenti scrivi alla redazione.", h("a", { class: "bt main", href: "./#contatti", text: t("Contatti") }))); }
    try { await C.caricaIo(); } catch (e) { S.io = null; } pronto = true; ascolta(); await vai("primo"); caricaLive().then(colonna); if (S.io) C.pulisciStorie().catch(() => {});
    const q = new URLSearchParams(location.search), f = q.get("film"); if (f && F.ytId(f)) { history.replaceState(null, "", location.pathname + location.hash); serve(() => compositore({ ref: { k: "film", id: F.ytId(f), t: (q.get("t") || "JH TV").slice(0, 160) } }))(); }
    const te = q.get("testo"); if (te) { history.replaceState(null, "", location.pathname + location.hash); serve(() => compositore({ testo: te.slice(0, 2200) }))(); }
  });
}
