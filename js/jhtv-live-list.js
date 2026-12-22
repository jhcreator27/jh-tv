/* JH TV · Diretta TV: i creator in diretta compaiono in cima ai canali come canali temporanei (nome, titolo, LIVE).
   Spariscono da soli quando la diretta termina o lo studio smette di confermarla. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const box = document.getElementById("crLives");
if (box && F.enabled) {
  const L = await import("./jhtv-livechat.js" + new URL(import.meta.url).search);
  let fs, db; try { ({ fs, db } = await F.fb()); } catch (e) { fs = null; } // Firebase non raggiungibile: niente canali live, il resto va
  let docs = [];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const paint = () => {
    const on = docs.filter((x) => L.liveOn(x.d)).sort((a, b) => (b.d.started?.toMillis?.() || 0) - (a.d.started?.toMillis?.() || 0));
    box.hidden = !on.length;
    box.innerHTML = on.length ? `<h3 class="crlh"><i aria-hidden="true"></i>In diretta dai creator</h3><ul class="crll" role="list">${on.map(({ u, d }) =>
      `<li><a class="crl" href="${L.liveHref(u)}"><span class="crlth"><img src="https://i.ytimg.com/vi/${esc(d.vid)}/mqdefault.jpg" alt="" loading="lazy"><em>● LIVE</em></span><span class="crltx"><b>${esc(d.title)}</b><small>${d.logoUrl ? `<img src="${esc(d.logoUrl)}" alt="">` : ""}${esc(d.name)} · da ${esc(L.liveSince(d))}</small></span></a></li>`).join("")}</ul>` : "";
  };
  if (fs) fs.onSnapshot(fs.collection(db, "lives"), (snap) => { docs = snap.docs.map((x) => ({ u: x.id, d: x.data() })); paint(); }, () => { docs = []; paint(); });
  setInterval(paint, 30000);
}
