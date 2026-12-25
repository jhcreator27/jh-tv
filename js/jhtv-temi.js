/* JH TV · temi speciali a tempo per gli utenti registrati. Va caricato in <head>, prima del disegno: niente lampi di colore.
   Disegni, nomi e motivi sono originali di JH TV: nessun logo, nome, personaggio o immagine dei film e delle serie.
   Colori e motivi stanno in css/jhtv-temi.css. Le date si cambiano dal foglio «Impostazioni»: «Temi magia fino al», «Temi eroi fino al» (gg/mm/aaaa, giorno compreso). */
window.jhTemi = (function () {
  var G = { magia: { nome: "Collezione Magia", fine: "2027-02-08", temi: [["rosso", "Rosso e oro"], ["verde", "Verde e argento"], ["blu", "Blu e bronzo"], ["giallo", "Giallo e nero"]] },
    eroi: { nome: "Collezione Eroi", fine: "2027-02-28", temi: [["titanio", "Titanio"], ["meteora", "Meteora"], ["cosmo", "Cosmo"]] } };
  var R = document.documentElement, entrato = null;
  var leggi = function (k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, scrivi = function (k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  /* fine della giornata indicata, ora italiana d'inverno o d'estate secondo il dispositivo: basta il giorno */
  var ms = function (d) { var x = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(d) || ((d = /^(\d\d?)[\/.](\d\d?)[\/.](\d{4})$/.exec(d)) && [0, d[3], d[2], d[1]]); return x ? +new Date(+x[1], x[2] - 1, +x[3] + 1) : 0; };
  var fine = function (g) { return ms(leggi("jh_temi_" + g)) || ms(G[g].fine); };
  var gruppo = function (t) { for (var g in G) if (G[g].temi.some(function (x) { return x[0] === t; })) return g; return ""; };
  var vale = function (t) { var g = gruppo(t); return !!g && fine(g) > Date.now(); };
  function applica() {
    var t = leggi("jh_tema"), on = vale(t); if (t && !on) scrivi("jh_tema", "");
    if ((R.dataset.tema || "") === (on ? t : "")) return false;
    if (on) { R.dataset.tema = t; R.dataset.collezione = gruppo(t); R.classList.remove("light"); } else { delete R.dataset.tema; delete R.dataset.collezione; }
    dispatchEvent(new Event("jh-tema")); return true;
  }
  applica(); setInterval(applica, 60000);
  return { G: G, fine: fine, vale: vale, attuale: function () { return R.dataset.tema || ""; }, entrato: function () { return !!entrato; },
    disponibili: function () { return Object.keys(G).filter(function (g) { return fine(g) > Date.now(); }); },
    scegli: function (t) { if (t && (!entrato || !vale(t))) return false; scrivi("jh_tema", t);
      if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches && !R.classList.contains("still")) document.startViewTransition(applica); else applica(); return true; },
    /* l'account conferma chi sei: senza accesso i temi si spengono */
    utente: function (si) { if (entrato === !!si) return; entrato = !!si; if (!si) { scrivi("jh_tema", ""); applica(); } dispatchEvent(new Event("jh-tema")); },
    data: function (g, v) { if (!G[g]) return; if (v && !ms(v)) return; if (leggi("jh_temi_" + g) !== v) { scrivi("jh_temi_" + g, v); applica(); } } };
})();
