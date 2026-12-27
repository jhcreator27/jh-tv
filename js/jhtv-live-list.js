/* JH TV · Diretta TV: i creator in diretta compaiono in cima ai canali come canali temporanei (nome, titolo, LIVE).
   Spariscono da soli quando la diretta termina o lo studio smette di confermarla. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const box = document.getElementById("crLives");
if (box && F.enabled) {
  const L = await import("./jhtv-livechat.js" + new URL(import.meta.url).search);
  let fs, db; try { ({ fs, db } = await F.fb()); } catch (e) { fs = null; } // Firebase non raggiungibile: niente canali live, il resto va
  let docs = [], prog = [];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const paint = () => {
    const on = docs.filter((x) => L.liveOn(x.d)).sort((a, b) => !!F.follows()[b.u] - !!F.follows()[a.u] || (b.d.started?.toMillis?.() || 0) - (a.d.started?.toMillis?.() || 0));
    /* le prossime 24 ore, al massimo due: il resto è in live.html */
    const pr = prog.filter((x) => L.progOn(x.d) && x.d.at.toMillis() < Date.now() + 864e5 && !on.some((y) => y.u === x.u)).sort((a, b) => a.d.at.toMillis() - b.d.at.toMillis()).slice(0, 2);
    /* chi segui, per gli Avvisi (js/main/14-avvisi.js) */
    const fo = F.follows(), avv = (x, live) => ({ k: (live ? "l" : "p") + x.u + (live ? x.d.started : x.d.at)?.toMillis?.(), live, v: live ? x.d.vid : "", t: x.d.title, s: x.d.name + (live ? " è in diretta" : " va in diretta " + L.progWhen(x.d).toLowerCase()), h: L.liveHref(x.u), l: live ? "Guarda" : "Dettagli" });
    window.JHDIR = on.filter((x) => fo[x.u]).map((x) => avv(x, true)).concat(prog.filter((x) => fo[x.u] && L.progOn(x.d) && !on.some((y) => y.u === x.u)).map((x) => avv(x, false)));
    dispatchEvent(new Event("jh-dir"));
    box.hidden = !on.length && !pr.length;
    box.innerHTML = (on.length ? `<h3 class="crlh"><i aria-hidden="true"></i>In diretta dai creator</h3><ul class="crll" role="list">${on.map(({ u, d }) =>
      `<li><a class="crl" href="${L.liveHref(u)}"><span class="crlth"><img src="https://i.ytimg.com/vi/${esc(d.vid)}/mqdefault.jpg" alt="" loading="lazy"><em>IN DIRETTA</em></span><span class="crltx"><b>${esc(d.title)}</b><small>${d.logoUrl ? `<img src="${esc(d.logoUrl)}" alt="">` : ""}${esc(d.name)} · da ${esc(L.liveSince(d))}</small></span></a></li>`).join("")}</ul>` : "") + (pr.length ? `<h3 class="crlh crlp">Dirette in arrivo</h3><ul class="crll" role="list">${pr.map(({ u, d }) => `<li><a class="crl crlx" href="${L.liveHref(u)}"><span class="crltx"><b>${esc(d.title)}</b><small>${esc(d.name)} · ${esc(L.progWhen(d).toLowerCase())}</small></span></a></li>`).join("")}</ul>` : "") + (box.hidden ? "" : `<a class="crla" href="./live.html">Tutte le dirette dei creator</a>`);
    const casa = document.getElementById("phLives"); casa.hidden = box.hidden; casa.innerHTML = box.innerHTML; // le stesse anche in Home
  };
  if (fs) fs.onSnapshot(fs.collection(db, "lives"), (snap) => { docs = snap.docs.map((x) => ({ u: x.id, d: x.data() })); paint(); }, () => { docs = []; paint(); });
  if (fs) fs.onSnapshot(fs.collection(db, "programmate"), (snap) => { prog = snap.docs.map((x) => ({ u: x.id, d: x.data() })); paint(); }, () => {});
  setInterval(paint, 30000);
  /* Community e Originals: la conversazione di JH Social, letta solo quando si apre la pagina */
  const comm = () => { if (!["#community", "#originals"].includes(location.hash) || !fs) return; fs.getDocs(fs.query(fs.collection(db, "post"), fs.where("at", "<=", fs.Timestamp.fromMillis(Date.now() - 5000)), fs.orderBy("at", "desc"), fs.limit(24))).then((s) => {
    dispatchEvent(new CustomEvent("jh-soc", { detail: s.docs.map((x) => { const p = x.data(); return { soc: x.id, d: new Date(p.at.toMillis()), nome: p.name || "Persona", tipo: "JH Social", msg: p.text || p.ref?.t || "Ha pubblicato un contenuto", nc: p.nc || 0, tags: p.tags || [] }; }) })); }).catch(() => {}); };
  comm(); addEventListener("hashchange", comm);
  /* Da JH Social: gli ultimi tre post, in Home. Orologio con due minuti di margine; se le regole non ci sono ancora, niente. */
  const soc = document.getElementById("phSoc");
  if (fs && soc) fs.getDocs(fs.query(fs.collection(db, "post"), fs.where("at", "<=", fs.Timestamp.fromMillis(Date.now() - 120000)), fs.orderBy("at", "desc"), fs.limit(3))).then((s) => { if (!s.docs.length) return; soc.hidden = false;
    soc.innerHTML = `<div class="phrh"><h3 id="phsoch">Da JH Social</h3><a class="phall" href="./social.html">Entra</a></div><ul role="list">${s.docs.map((x) => { const p = x.data(); return `<li><a href="./social.html#p/${esc(x.id)}"><b>${esc(p.name)}</b><span>${esc((p.text || p.ref?.t || "Ha pubblicato un contenuto").slice(0, 140))}</span></a></li>`; }).join("")}</ul>`; }).catch(() => {});
}
