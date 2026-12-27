/* JH NEWS · «Sfoglia»: le notizie una alla volta a tutto schermo, con la locandina intera. Con la voce diventa un notiziario.
   Si apre da news.html#sfoglia oppure #sfoglia/voce. */
const sint = window.speechSynthesis;
const calma = matchMedia("(prefers-reduced-motion: reduce)");
export function sfoglia({ h, L, voce, thumb, link, fa, pub, chiudi }) {
  let i = 0, fermo = calma.matches, timer = 0, parla = !!voce && !!sint && !!window.SpeechSynthesisUtterance, giro = 0, vivo = true;
  const d = h("dialog", { class: "nx-st", "aria-label": "Sfoglia le notizie" });
  const bar = h("div", { class: "nx-stp", "aria-hidden": "true" }, ...L.map(() => h("i", {}, h("b")))), palco = h("div", { class: "nx-stc" }), conta = h("span", { class: "nx-stq" });
  const ico = (p) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/></svg>', btn = (cls, et, svg, f) => { const b = h("button", { type: "button", class: cls, "aria-label": et, onclick: f }); b.innerHTML = svg; return b; };
  const bP = btn("", "", "", () => { fermo = !fermo; if (fermo) { clearTimeout(timer); if (sint) sint.cancel(); } stato(); if (!fermo) mostra(i); });
  const bV = btn("", "", "", () => { parla = !parla; fermo = false; mostra(i); });
  function stato() {
    bP.innerHTML = fermo ? ico("M8 5l11 7-11 7z") : ico("M8 5v14M16 5v14"); bP.setAttribute("aria-label", fermo ? "Riprendi" : "Pausa");
    bV.innerHTML = ico(parla ? "M4 9v6h4l5 4V5L8 9zM17 8.5a5 5 0 0 1 0 7" : "M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4"); bV.setAttribute("aria-label", parla ? "Spegni la voce" : "Leggi ad alta voce"); bV.setAttribute("aria-pressed", parla); bV.hidden = !sint;
    d.classList.toggle("fermo", fermo);
  }
  const vai = (n) => { if (n < 0) n = 0; mostra(n); };
  function mostra(n) {
    clearTimeout(timer); if (sint) sint.cancel(); i = n; const io = ++giro; stato(); conta.textContent = i < L.length ? i + 1 + " di " + L.length : "";
    [...bar.children].forEach((x, k) => { x.className = k < i ? "ok" : ""; });
    if (i >= L.length) {
      palco.replaceChildren(h("div", { class: "nx-stfine" }, h("h2", { tabindex: "-1", text: "Sei aggiornato" }), h("p", { text: L.length === 1 ? "Era l'unica notizia." : "Hai visto le " + L.length + " notizie più recenti." }),
        h("div", {}, h("button", { type: "button", class: "nx-btn", text: "Torna al giornale", onclick: () => d.close() }), h("a", { class: "nx-btn due", href: "#diretta", text: "Guarda la diretta" }), h("button", { type: "button", class: "nx-stri", text: "Ricomincia", onclick: () => mostra(0) }))));
      return;
    }
    const a = L[i], u = thumb(a), testo = [a.titolo, a.sommario].filter(Boolean).join(". "), dura = Math.max(7000, testo.split(/\s+/).length * (parla ? 480 : 260));
    palco.replaceChildren(h("article", { class: "nx-stn" + (u ? "" : " solo") }, u ? h("img", { src: u, alt: "" }) : null,
      h("div", { "aria-live": "polite" }, h("small", { text: (a.occhiello || "") + (a.occhiello ? " · " : "") + fa(pub(a)) }), h("h2", { text: a.titolo }), a.sommario ? h("p", { text: a.sommario }) : null), h("a", { class: "nx-btn", href: link(a), text: "Leggi la notizia" })));
    const nx = L[i + 1] && thumb(L[i + 1]); if (nx) new Image().src = nx;
    if (fermo) return;
    const b = bar.children[i]; b.style.setProperty("--t", dura + "ms"); void b.offsetWidth; b.className = "ora";
    const avanti = () => { if (vivo && io === giro && !fermo) vai(i + 1); };
    if (parla) { const s = new SpeechSynthesisUtterance(testo); s.lang = "it-IT"; s.onend = () => { if (io === giro) { clearTimeout(timer); timer = setTimeout(avanti, 700); } }; sint.speak(s); timer = setTimeout(avanti, dura + 6000); } // se la voce non risponde si va avanti lo stesso
    else timer = setTimeout(avanti, dura);
  }
  d.append(h("div", { class: "nx-stw" }, bar, h("header", {}, conta, bV, bP, btn("", "Chiudi", ico("M6 6l12 12M18 6L6 18"), () => d.close())), palco,
    btn("nx-stv prec", "Notizia precedente", ico("M15 5l-7 7 7 7"), () => vai(i - 1)), btn("nx-stv succ", "Notizia successiva", ico("M9 5l7 7-7 7"), () => vai(Math.min(L.length, i + 1)))));
  d.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") vai(Math.min(L.length, i + 1)); else if (e.key === "ArrowLeft") vai(i - 1); else return; e.preventDefault(); });
  let x0 = null, y0 = 0; d.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; });
  d.addEventListener("pointerup", (e) => { if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) vai(dx < 0 ? Math.min(L.length, i + 1) : i - 1); else if (dy > 110) d.close(); });
  const nascosta = () => { if (document.hidden && !fermo) bP.click(); };
  document.addEventListener("visibilitychange", nascosta);
  d.addEventListener("close", () => { vivo = false; clearTimeout(timer); if (sint) sint.cancel(); document.removeEventListener("visibilitychange", nascosta); d.remove(); chiudi(); });
  d.addEventListener("click", (e) => { const a = e.target.closest("a"); if (a) { d.dataset.va = "1"; } });
  document.body.append(d); d.showModal(); mostra(0); return d;
}
