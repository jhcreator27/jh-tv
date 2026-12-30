/* JH TV · Capodanno 2027: conto alla rovescia, luci e festa di mezzanotte (ora italiana).
   Si accende da solo e si toglie da solo a FINE: dopo quella data il file non fa più nulla.
   Il lettore YouTube non viene mai coperto: la Diretta si interrompe e riprende, i film On Demand vanno avanti con il messaggio accanto.
   Anteprima: ?capodanno=prova (oppure ?capodanno=-3600, secondi rispetto alla mezzanotte). Senza ?. e ?? per le TV più vecchie. */
(function () {
  var MEZZA = Date.parse("2027-01-01T00:00:00+01:00"), FINE = MEZZA + 864e5, MSG = "Buon 2027 da JHTV!";
  var par = new URLSearchParams(location.search).get("capodanno"), prova = par === "prova" || /^-?\d+$/.test(par || "");
  var scarto = prova ? MEZZA + (par === "prova" ? -15 : +par) * 1000 - Date.now() : 0;
  var ora = function () { return Date.now() + scarto; };
  if (ora() >= FINE) return;

  var R = document.documentElement, home = document.getElementById("phome"), tvm = function () { return R.classList.contains("tvmode"); };
  var calmo = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches || R.classList.contains("still") || R.classList.contains("risp"); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var due = function (n) { return (n < 10 ? "0" : "") + n; };
  var tolti = [], io = null, timer = 0, festa = null, fatta = false, fuochiP = null;
  var metti = function (e, dove, prima) { dove.insertBefore(e, prima || null); tolti.push(e); return e; };

  var css = el("link"); css.rel = "stylesheet"; css.href = "css/jhtv-capodanno.css" + new URL(document.currentScript.src).search;
  document.head.appendChild(css); css.onload = avvia; css.onerror = function () {};

  /* ---------- fuochi e coriandoli: un solo motore, si ferma quando non si vede e si alleggerisce se il dispositivo rallenta ---------- */
  var ORO = ["#ffb066", "#ff6600", "#ffd9a8", "#ffc247", "#ffffff"];
  function Fuochi(cv, o) {
    var g = cv.getContext("2d"), P = [], C = [], W = 0, H = 0, k = 1, id = 0, ieri = 0, razzo = 0, q = 1, somma = 0, n = 0, self = this;
    this.scoppi = o.scoppi; this.coriandoli = o.coriandoli;
    var misura = function () { k = Math.min(window.devicePixelRatio || 1, tvm() ? 1 : 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; };
    var scoppio = function () {
      var x = W * (.12 + Math.random() * .76), y = H * (.12 + Math.random() * .4), c = ORO[Math.random() * ORO.length | 0], m = Math.round(o.punti * q), v = Math.min(W, H * 1.6) * (.16 + Math.random() * .14);
      for (var i = 0; i < m && P.length < o.max * q; i++) { var a = i / m * 6.283 + Math.random() * .1, f = v * (.55 + Math.random() * .45); P.push({ x: x, y: y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, t: 0, d: 1.1 + Math.random() * .8, c: Math.random() < .2 ? "#fff" : c }); }
    };
    var foglio = function (su) { return { x: Math.random() * W, y: su ? -20 - Math.random() * H : Math.random() * H, v: H * (.1 + Math.random() * .12) + 30, s: 5 + Math.random() * 6, a: Math.random() * 6, w: 1 + Math.random() * 3, c: ORO[Math.random() * ORO.length | 0] }; };
    var passo = function (t) {
      id = requestAnimationFrame(passo); var dt = (t - ieri) / 1000; if (o.lento && dt < .03) return; ieri = t; if (dt > .2) dt = .016;
      somma += dt; if (++n === 45) { if (somma / n > (o.lento ? .055 : .03) && q > .35) q *= .7; somma = n = 0; }
      if (cv.clientWidth !== W || cv.clientHeight !== H) misura();
      g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H);
      razzo -= dt; if (self.scoppi && razzo <= 0) { scoppio(); razzo = self.scoppi * (.7 + Math.random() * .7); }
      g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineWidth = o.tratto;
      for (var i = P.length; i--;) { var p = P[i]; p.t += dt; if (p.t > p.d) { P.splice(i, 1); continue; } var fr = Math.pow(.22, dt); p.vx *= fr; p.vy = p.vy * fr + H * .11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - Math.pow(p.t / p.d, 3); g.strokeStyle = p.c; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .1, p.y - p.vy * .1); g.stroke(); }
      g.globalCompositeOperation = "source-over"; var tot = Math.round(self.coriandoli * q);
      while (C.length < tot) C.push(foglio(true)); if (C.length > tot) C.length = tot;
      for (var j = 0; j < C.length; j++) { var f = C[j]; f.y += f.v * dt; f.a += f.w * dt; if (f.y > H + 20) C[j] = f = foglio(true), f.y = -20; g.globalAlpha = .95; g.fillStyle = f.c; g.setTransform(k * Math.cos(f.a), k * Math.sin(f.a), -k * Math.sin(f.a) * .4, k * Math.cos(f.a) * .4, k * (f.x + Math.sin(f.a) * 14), k * f.y); g.fillRect(-f.s / 2, -f.s, f.s, f.s * 2); }
      g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1;
    };
    this.via = function () { if (id || calmo()) return; misura(); ieri = performance.now(); id = requestAnimationFrame(passo); };
    this.stop = function () { cancelAnimationFrame(id); id = 0; };
    this.attivi = function () { return !!id; };
  }

  /* ---------- il conto alla rovescia nella pagina ---------- */
  var palermo = '<svg class="cpm" viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 120V92l70-8 60-26 46-34 40-10 52 6 34 22 66 14 40 26h64V70h10V58h8v12h22V52l8-14 8 14v18h26a26 26 0 0 1 52 0h30V46l7-14 7 14v24h34v14h70V66h38v16h52V58h30v26h66l58-16 84-6 74 14 80-22 50 6v60z"/></svg>';
  var cifre = null, eti = null, tit = null, chip = null, railc = null, voce = null;
  function condividi(b) {
    var t = MSG, u = "https://jhtv.eu/";
    if (navigator.share) { navigator.share({ title: t, text: t, url: u }).catch(function () {}); return; }
    var fatto = function (x) { var v = b.textContent; b.textContent = x; setTimeout(function () { b.textContent = v; }, 2500); };
    navigator.clipboard ? navigator.clipboard.writeText(t + " " + u).then(function () { fatto("Copiato"); }, function () { fatto("Non riesco a copiare"); }) : fatto("Condividi " + u);
  }
  function pannello() {
    var s = el("section", "cpp"); s.id = "capo"; s.setAttribute("aria-labelledby", "capoh");
    s.innerHTML = '<canvas aria-hidden="true"></canvas>' + palermo + '<div class="cpt"><h2 id="capoh"></h2><p class="cpv"><span></span><span class="cpsr"></span></p></div><div class="cpd" aria-hidden="true">' + ["g", "h", "m", "s"].map(function (k) { return '<span><b data-c="' + k + '"></b><small data-e="' + k + '"></small></span>'; }).join("") + '</div><ol class="cpo" aria-label="La notte su JH TV" hidden></ol><div class="cpb"><button type="button" class="pri" data-pa="live" data-ch="jhtv" hidden>Guarda in diretta</button><button type="button" data-cal hidden>Salva la data</button><button type="button" data-aug>Condividi gli auguri</button><a href="#jhtv">Guida TV</a></div>';
    s.querySelector("[data-aug]").onclick = function () { condividi(this); }; s.querySelector("[data-cal]").onclick = function () { window.jhCapoTv.calendario(); };
    metti(s, home, home.querySelector(R.classList.contains("nuovo") && !tvm() ? "#phwel + *" : ".phhero")); /* alla prima visita viene prima il benvenuto */ tit = s.querySelector("h2"); voce = s.querySelector(".cpv"); cifre = {}; eti = {};
    ["g", "h", "m", "s"].forEach(function (k) { cifre[k] = s.querySelector('[data-c="' + k + '"]'); eti[k] = s.querySelector('[data-e="' + k + '"]'); });
    fuochiP = new Fuochi(s.querySelector("canvas"), { scoppi: 1.05, coriandoli: 0, punti: 40, max: 200, tratto: 2, lento: true });
    var vede = false, regola = function () { vede && !document.hidden && !festa ? fuochiP.via() : fuochiP.stop(); };
    if ("IntersectionObserver" in window) { io = new IntersectionObserver(function (e) { vede = e[e.length - 1].isIntersecting; regola(); }); io.observe(s); }
    document.addEventListener("visibilitychange", regola); fuochiP.regola = regola;
  }
  /* la scaletta: si rilegge ogni dieci secondi, così segue il palinsesto appena arriva o cambia */
  var minuto = -1, scritta = "", ore = function (t) { return new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }); };
  function scaletta(t, dopo) {
    var q = Math.floor(t / 1e4), s = tit && tit.closest(".cpp"); if (!s || (q === minuto && scritta)) return; minuto = q;
    var L = []; try { L = window.jhCapoTv.notte(t); } catch (e) {}
    var o = s.querySelector(".cpo"), g = s.querySelector("[data-pa]"), c = s.querySelector("[data-cal]"), ora21 = t >= MEZZA - 108e5;
    var h = L.length + "|" + L.map(function (r) { return r.at + r.t + (r.at <= t && t < r.end); }).join(); if (h === scritta || L.length < 2) return; scritta = h;
    o.textContent = ""; L.forEach(function (r) { var on = r.at <= t && t < r.end, li = el("li", on ? "on" : r.at === MEZZA ? "mz" : ""); if (on) li.setAttribute("aria-current", "true"); li.appendChild(el("time", "", on ? "In onda fino alle " + ore(Math.round(r.end / 6e4) * 6e4) : ore(r.at))); li.appendChild(el("b", "", r.t)); li.appendChild(el("small", "", r.s)); o.appendChild(li); });
    o.hidden = false; s.classList.add("notte"); g.hidden = !ora21; c.hidden = dopo || ora21;
  }
  function avvia() {
    R.classList.add("capo");
    if (home) pannello();
    var testa = document.querySelector("header#top nav, .apphd, .nx-top");
    if (testa) { chip = el(home ? "a" : "span", "cpc"); if (home) chip.href = "#home"; chip.innerHTML = '<span></span> <b></b>'; metti(chip, testa, testa.querySelector(".avb, .sp, .nx-tvlink")); }
    [document.querySelector("header#top, .apphd"), home && home.querySelector(".phhead")].forEach(function (h) { if (h) { var l = el("div", "cpl"); l.setAttribute("aria-hidden", "true"); l.innerHTML = "<i></i><i></i>"; metti(l, h); } });
    batti();
    /* le TV hanno spesso l'orologio sbagliato: si usa l'ora del server, se è diversa di oltre due secondi */
    if (!prova && window.fetch) fetch("robots.txt?" + Date.now(), { method: "HEAD", cache: "no-store" }).then(function (r) { var d = Date.parse(r.headers.get("date")) + 500 - Date.now(); if (Math.abs(d) > 2000) { scarto = d; batti(); } }).catch(function () {});
  }

  /* ---------- il battito: una volta al secondo ---------- */
  var set = function (e, t) { if (e && e.textContent !== t) e.textContent = t; };
  function batti() {
    clearTimeout(timer); var t = ora(); if (t >= FINE) return togli();
    var s = Math.max(0, Math.ceil((MEZZA - t) / 1000)), g = s / 86400 | 0, h = s % 86400 / 3600 | 0, m = s % 3600 / 60 | 0, x = s % 60, dopo = t >= MEZZA;
    R.classList.toggle("capo27", dopo); R.classList.toggle("capovicino", !dopo && s <= 600);
    if (cifre) {
      set(tit, dopo ? MSG : s <= 600 ? "Ci siamo quasi: arriva il 2027" : "Il 2027 arriva tra");
      if (dopo) { set(voce.firstChild, "Grazie di aver festeggiato con noi."); set(voce.lastChild, ""); fuochiP.coriandoli = innerWidth < 760 || tvm() ? 22 : 40; }
      else { cifre.g.parentNode.hidden = !g; set(cifre.g, String(g)); set(cifre.h, due(h)); set(cifre.m, due(m)); set(cifre.s, due(x)); set(eti.g, g === 1 ? "giorno" : "giorni"); set(eti.h, h === 1 ? "ora" : "ore"); set(eti.m, m === 1 ? "minuto" : "minuti"); set(eti.s, x === 1 ? "secondo" : "secondi");
        set(voce.firstChild, "Mezzanotte del 31 dicembre, ora italiana."); set(voce.lastChild, " Mancano " + (g ? g + (g === 1 ? " giorno" : " giorni") + " e " : "") + h + (h === 1 ? " ora." : " ore.")); }
    }
    scaletta(t, dopo);
    var rail = tvm() && document.getElementById("tvrail");
    if (rail && !railc) { railc = el("div", "cpc cpr"); railc.innerHTML = "<span></span> <b></b>"; metti(railc, rail); }
    [chip, railc].forEach(function (c) { if (c) { set(c.firstChild, dopo ? "Buon" : "2027 tra"); set(c.lastChild, dopo ? "2027!" : (g ? g + " g " : "") + due(h) + ":" + due(m) + (g ? "" : ":" + due(x))); } });
    /* gli ultimi dieci secondi e la mezzanotte; chi arriva o torna sulla pagina entro dieci minuti vede comunque la festa */
    if (!fatta && !document.hidden && t >= MEZZA - 10000 && t < MEZZA + 6e5) scocca(dopo);
    if (festa) festa.secondo(s);
    timer = setTimeout(batti, 1000 - ora() % 1000 + 5);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && css.sheet && !finita) batti(); });

  /* ---------- la mezzanotte ---------- */
  function inVideo() {
    return [].slice.call(document.querySelectorAll('iframe[src*="youtube"], video')).map(function (e) { return { e: e, r: e.getBoundingClientRect() }; })
      .filter(function (x) { return x.r.width > 160 && x.r.height > 90 && x.r.bottom > 0 && x.r.top < innerHeight && x.r.right > 0 && x.r.left < innerWidth && (x.e.tagName === "IFRAME" || !x.e.paused); });
  }
  var vista = function () { try { return !prova && localStorage.getItem("jh_capo27"); } catch (e) { return false; } };
  function scocca(dopo) {
    if (vista()) { fatta = true; return; }
    var tv = window.jhCapoTv && window.jhCapoTv.ferma();
    if (inVideo().length) { if (dopo) accanto(); return; } // un film On Demand: non si interrompe
    fatta = true; apri(tv);
  }
  function segna() { fatta = true; try { if (!prova) localStorage.setItem("jh_capo27", "1"); } catch (e) {} }

  /* messaggio accanto al video, mai sopra: se non c'è posto (schermo intero) aspetta */
  var striscia = null;
  function accanto() {
    if (!striscia) {
      striscia = el("div", "cps"); striscia.setAttribute("role", "status"); striscia.hidden = true; striscia.appendChild(el("b", "", MSG));
      var b = el("button", "", "Festeggia"), c = el("button", "cpx", "×"); b.type = c.type = "button"; c.setAttribute("aria-label", "Chiudi"); striscia.appendChild(b); striscia.appendChild(c); metti(striscia, document.body);
      b.onclick = function () { var V = inVideo(); comando(V, "pauseVideo"); via(); apri(false, V); }; c.onclick = via;
      addEventListener("scroll", posto, { passive: true }); addEventListener("resize", posto);
    }
    posto();
  }
  function posto() {
    if (!striscia) return; var V = inVideo().map(function (x) { return x.r; }), a = 72, bar = document.querySelector(".tabbar"), sotto = innerHeight - (bar && bar.offsetHeight && innerWidth < 761 ? bar.offsetHeight + 24 : 16) - a, su = 74;
    var libero = function (y) { return !document.fullscreenElement && V.every(function (r) { return r.bottom <= y - 6 || r.top >= y + a + 6; }); }, y = libero(sotto) ? sotto : libero(su) ? su : -1;
    striscia.hidden = y < 0; striscia.style.top = y + "px"; if (y >= 0) segnaPoi();
  }
  var conta = 0; function segnaPoi() { if (!conta) conta = setTimeout(function () { segna(); }, 4000); }
  function via() { segna(); removeEventListener("scroll", posto); removeEventListener("resize", posto); if (striscia) striscia.remove(); striscia = null; }
  function comando(V, f) { V.forEach(function (x) { try { x.e.tagName === "VIDEO" ? x.e[f === "playVideo" ? "play" : "pause"]() : x.e.contentWindow.postMessage(JSON.stringify({ event: "command", func: f, args: "" }), "*"); } catch (e) {} }); }

  function apri(tv, fermati) {
    var d = el("dialog", "cpf"), num, chiudi, prima = document.activeElement; d.setAttribute("aria-label", MSG);
    d.innerHTML = '<canvas aria-hidden="true"></canvas>' + palermo + '<div class="cpn" aria-live="assertive"></div><div class="cpg" hidden><img src="img/buddy/saluto.webp" width="248" height="300" alt=""><h2>' + MSG.replace("2027", "<b>2027</b>") + '</h2><div class="cpb"><button type="button" class="pri">Continua a guardare</button><button type="button">Condividi gli auguri</button></div></div><button type="button" class="cpx" aria-label="Chiudi">×</button>';
    document.body.appendChild(d); num = d.querySelector(".cpn"); var B = d.querySelectorAll("button"), fin = 0;
    var F = new Fuochi(d.querySelector("canvas"), { scoppi: 0, coriandoli: 0, punti: innerWidth < 760 || tvm() ? 48 : 72, max: innerWidth < 760 || tvm() ? 420 : 850, tratto: 2.8 });
    chiudi = function () { if (!festa) return; clearTimeout(fin); segna(); F.stop(); festa = null; removeEventListener("keydown", tasti, true); if (d.open && d.close) d.close(); d.remove(); if (fuochiP) fuochiP.regola(); if (tv) window.jhCapoTv.riprendi(); if (fermati) comando(fermati, "playVideo"); try { prima && prima.focus({ preventScroll: true }); } catch (e) {} };
    /* telecomando: Indietro chiude, le frecce scelgono; nessun tasto arriva alla pagina sotto */
    var tasti = function (e) {
      var k = e.key, c = e.keyCode, vis = [].filter.call(B, function (b) { return b.offsetParent; }), i = vis.indexOf(document.activeElement);
      if (["Escape", "Back", "GoBack", "BrowserBack", "XF86Back"].indexOf(k) >= 0 || c === 461 || c === 10009 || c === 27) { e.preventDefault(); chiudi(); }
      else if (/^Arrow/.test(k)) { e.preventDefault(); vis[(i + (/Right|Down/.test(k) ? 1 : vis.length - 1)) % vis.length].focus(); }
      else if (c === 29443 && i >= 0) vis[i].click();
      e.stopImmediatePropagation();
    };
    addEventListener("keydown", tasti, true); d.addEventListener("cancel", function (e) { e.preventDefault(); chiudi(); });
    B[0].onclick = B[2].onclick = chiudi; B[1].onclick = function () { condividi(this); };
    var auguri = false;
    festa = { chiudi: chiudi, secondo: function (s) {
      if (s > 0) { set(num, String(s)); num.classList.remove("on"); void num.offsetWidth; num.classList.add("on"); return; }
      if (auguri) return; auguri = true; segna(); num.hidden = true; d.querySelector(".cpg").hidden = false; d.classList.add("via"); F.scoppi = .36; F.coriandoli = innerWidth < 760 || tvm() ? 60 : 130; F.via(); B[0].focus({ preventScroll: true }); fin = setTimeout(chiudi, 30000);
    } };
    if (d.showModal) d.showModal(); else d.setAttribute("open", ""); F.via(); if (fuochiP) fuochiP.stop();
  }

  /* ---------- fine: tutto torna com'era ---------- */
  var finita = false;
  function togli() { finita = true; clearTimeout(timer); if (festa) festa.chiudi(); if (io) io.disconnect(); if (fuochiP) fuochiP.stop(); if (striscia) via(); tolti.forEach(function (e) { e.remove(); }); css.remove(); R.classList.remove("capo", "capo27", "capovicino"); }
})();
