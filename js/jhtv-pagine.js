/* JH TV · pagine dei film (guarda/) e delle notizie (notizie/): si guarda, si salva, si ascolta e si cerca senza caricare tutta l'app.
   Stessi dati dell'app sul dispositivo: jh_od (punto di visione), jh_mylist (La mia lista), jh_views (visualizzazioni). */
(function () {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const get = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch (e) { return v; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const say = (t) => { const e = $("#pgsay"); if (e) e.textContent = t; };

  /* ---------- video: player ufficiale di YouTube al posto della copertina ---------- */
  const box = $("[data-video]"), vid = box && box.dataset.video;
  let pl = null;
  /* invito «guardiamolo insieme»: la partenza a orario la fa l'app */
  const ins = vid && /^\?insieme=\d{10}$/.exec(location.search); if (ins) { location.replace("/" + ins[0] + "#guarda/" + vid); return; }
  const salva = () => { if (!pl || !pl.getCurrentTime) return; const t = pl.getCurrentTime(), d = pl.getDuration(), p = get("jh_od", {});
    if (t < 5) return; if (d && t / d > .95) p[vid] = { t: Math.floor(d), d: Math.floor(d), at: Date.now() }; // finito: resta «Visto»
    else p[vid] = { t: Math.floor(t), d: Math.floor(d || 0), at: Date.now() }; set("jh_od", p); };
  function vista() { const s = get("jh_views", {}); if (pl.getPlayerState() !== 1 || pl.getCurrentTime() < 10 || Date.now() - s[vid] < 432e5) return;
    s[vid] = Date.now(); set("jh_views", s); fetch("https://abacus.jasoncameron.dev/hit/jhtv-eu/v-" + vid, { cache: "no-store" }).catch(() => {}); }
  if (vid) {
    const pr = get("jh_od", {})[vid] || {}, da = pr.d && pr.t > pr.d - 120 ? 0 : pr.t || 0, bt = box.querySelector(".pg-play b"), foto = box.querySelector("img");
    if (da > 60) bt.textContent = "Riprendi da " + (da >= 3600 ? Math.floor(da / 3600) + " h " : "") + Math.floor(da % 3600 / 60) + " min";
    /* copertina grande, se YouTube ce l'ha */
    const g = new Image(); g.onload = () => { if (g.naturalWidth > 480) foto.src = g.src; }; g.src = "https://i.ytimg.com/vi/" + vid + "/maxresdefault.jpg";
    box.addEventListener("click", (e) => {
      const a = e.target.closest(".pg-play"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
      const f = document.createElement("iframe");
      f.id = "pgyt"; f.title = document.querySelector("h1").textContent; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin";
      f.src = "https://www.youtube-nocookie.com/embed/" + vid + "?autoplay=1&playsinline=1&rel=0&hl=it&cc_lang_pref=it&enablejsapi=1&origin=" + encodeURIComponent(location.origin) + (da > 60 ? "&start=" + (da - 3) : "");
      box.replaceChildren(f); f.focus();
      /* il video parte subito; l'interfaccia di YouTube serve solo a ricordare il punto e a capire se non si può vedere qui */
      window.onYouTubeIframeAPIReady = () => { new YT.Player("pgyt", { host: "https://www.youtube-nocookie.com", events: {
        onReady: (x) => { pl = x.target; setInterval(() => { try { salva(); vista(); } catch (err) {} }, 5000); },
        onStateChange: (x) => { if (x.data === 0) { salva(); const s = $("#anche"); if (s) { say("Finito. Scegli cosa guardare adesso."); s.scrollIntoView({ behavior: "smooth" }); } } },
        onError: () => { const l = document.createElement("a"); l.href = "https://www.youtube.com/watch?v=" + vid; l.rel = "noopener"; l.className = "b"; l.textContent = "Guardalo su YouTube"; const s = $("#pgsay"); s.replaceChildren("Questo video non si può vedere qui in questo momento. ", l); } } }); };
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.append(s);
    });
    addEventListener("pagehide", () => { try { salva(); } catch (e) {} });
    const l = $("[data-lista]"), dentro = () => get("jh_mylist", []).includes(vid), mostra = () => { const x = dentro(); l.setAttribute("aria-pressed", x); l.textContent = x ? "✓ Nella mia lista" : "＋ La mia lista"; };
    mostra(); l.hidden = false;
    l.addEventListener("click", () => { const L = get("jh_mylist", []), i = L.indexOf(vid); if (i >= 0) L.splice(i, 1); else L.unshift(vid); set("jh_mylist", L.slice(0, 60)); mostra(); say(i >= 0 ? "Tolto dalla tua lista." : "Lo ritrovi nella tua lista, nel Profilo di JH TV."); });
  }

  /* ---------- condividi ---------- */
  $$("[data-condividi]").forEach((b) => { b.hidden = false; b.addEventListener("click", async () => {
    const url = $("link[rel=canonical]").href, title = $("h1").textContent;
    if (navigator.share) { try { await navigator.share({ title, url }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(url); say("Link copiato."); } catch (e) { say(url); } }); });

  /* ---------- ascolta la notizia ---------- */
  const o = $("[data-ascolta]"), voce = window.speechSynthesis;
  if (o && voce && window.SpeechSynthesisUtterance) {
    o.hidden = false; const fine = () => { o.textContent = "Ascolta"; o.setAttribute("aria-pressed", "false"); };
    o.addEventListener("click", () => {
      if (o.getAttribute("aria-pressed") === "true") { voce.cancel(); return fine(); }
      voce.cancel(); o.textContent = "Ferma"; o.setAttribute("aria-pressed", "true");
      const P = $$(".nx-art h1, .nx-lede, .nx-body > :not(.nx-tab):not(ul), .nx-body li, .nx-body tr").map((e) => e.cells ? [...e.cells].map((c) => c.textContent).join(", ") : e.textContent).filter((t) => t.trim());
      P.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = "it-IT"; if (i === P.length - 1) u.onend = fine; u.onerror = fine; voce.speak(u); });
    });
    addEventListener("pagehide", () => voce.cancel());
  }

  /* ---------- catalogo: cerca e categorie (#commedia, ?q=parole) ---------- */
  const q = $("#pgq");
  if (q) {
    const N = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), S = $$(".pg-cat"), C = $$(".pg-chips a");
    const T = S.map((s) => [...s.querySelectorAll("li")].map((li) => [li, N(li.textContent + " " + (li.dataset.k || ""))]));
    const filtra = () => {
      const w = N(q.value).split(/\s+/).filter(Boolean), c = decodeURIComponent(location.hash.slice(1)), solo = !w.length && S.some((s) => s.id === "c-" + c) ? c : ""; tetto = w.length || solo ? 1e4 : matchMedia("(max-width: 760px)").matches ? 6 : 10; let n = 0;
      /* senza filtri: solo i primi di ogni categoria, gli altri con «Vedi tutti» */
      S.forEach((s, i) => { let k = 0; T[i].forEach(([li, t]) => { const ok = (!solo || s.id === "c-" + solo) && w.every((x) => t.includes(x)); if (ok) k++; li.hidden = !ok || k > tetto; }); s.hidden = !k; s.querySelector(".pg-tutti").hidden = k <= tetto; n += k; });
      C.forEach((a) => { if (a.hash.slice(1) === solo) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      say(w.length ? (n ? n + (n === 1 ? " titolo trovato" : " titoli trovati") : "Nessun titolo per «" + q.value.trim() + "». Prova con un’altra parola.") : "");
    };
    q.form.hidden = false; q.value = new URLSearchParams(location.search).get("q") || "";
    q.addEventListener("input", filtra); q.form.addEventListener("submit", (e) => { e.preventDefault(); filtra(); q.blur(); });
    C.concat($$(".pg-tutti")).forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); q.value = ""; history.replaceState(null, "", a.hash || location.pathname); filtra(); const c = $(".pg-chips [aria-current]"); if (c) { c.scrollIntoView({ block: "nearest", inline: "center" }); if (a !== c) c.focus({ preventScroll: true }); } if (scrollY > $(".pg-testa").offsetHeight) scrollTo(0, $(".pg-testa").offsetHeight); }));
    addEventListener("hashchange", filtra); filtra();
  }
})();
