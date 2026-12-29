/* JH TV · pagina privacy: mostra e cancella quello che il sito ha salvato in questo browser. Non invia nulla. */
(function () {
  /* chiavi in localStorage raccolte per argomento; quelle non elencate finiscono in «Impostazioni» */
  const G = [
    ["La mia lista", ["jh_mylist"], "titolo", "titoli"],
    ["Cronologia e punto di visione", ["jh_od", "jh_views", "jh_talk"], "video", "video"],
    ["Mi piace", ["jh_likes"], "video", "video"],
    ["Canali e creator che segui", ["jh_follow", "jh_favch"], "canale", "canali"],
    ["Promemoria", ["jh_rems", "jh_rem"], "promemoria", "promemoria"],
    ["Notizie salvate e lette", ["jh_nw_salvate", "jh_nw_lette", "jh_nw_visita"], "notizia", "notizie"],
    ["Pronostico della Diretta Rosanero", ["jh_rn_prono"]],
    ["JH Social", ["jh_soc_storie", "jh_soc_gusti", "jh_soc_visti", "jh_soc_bozza", "jh_soc_passi", "jh_embed", "jh_lang"]],
    ["Ricerche recenti", ["jh_srch"], "ricerca", "ricerche"],
    ["Messaggi, proposte e bozze", ["jh_comm_draft", "jh_comm_my", "jh_comm_nick", "jh_wc_my", "jh_prop_draft", "jh_prop_my", "jhtv-regia-bozze-v1", /^jh_rx_/]],
    ["Impostazioni", null]];
  const box = document.getElementById("dlista"), msg = document.getElementById("dmsg"), tutto = document.getElementById("dtutto");
  const del = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
  const nostre = () => { try { return Object.keys(localStorage).filter((k) => /^(jh|jhtv)[_-]/.test(k)); } catch (e) { return []; } };
  const di = (g, k) => g[1] ? g[1].some((x) => x instanceof RegExp ? x.test(k) : x === k) : !G.some((o) => o[1] && di(o, k));
  const conta = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? Object.keys(v).length : v ? 1 : 0; } catch (e) { return 1; } };
  /* senza promemoria non deve arrivare più nessuna notifica a sito chiuso */
  const stopPush = () => navigator.serviceWorker?.getRegistration().then((r) => r?.pushManager?.getSubscription()).then((s) => s?.unsubscribe()).catch(() => {});
  function togli(K, nome) { K.forEach(del); if (K.some((k) => /^jh_rems?$/.test(k))) stopPush(); disegna(); msg.textContent = nome + ": cancellato da questo dispositivo."; msg.scrollIntoView({ block: "nearest" }); }
  function disegna() {
    const T = nostre();
    box.replaceChildren(...G.map((g) => {
      const K = T.filter((k) => di(g, k)); if (!K.length) return null;
      /* il numero viene dalla prima chiave presente (jh_od e jh_views parlano degli stessi video) */
      const n = g[2] ? (/^Canali/.test(g[0]) ? K.reduce((a, k) => a + conta(k), 0) : conta(g[1].find((k) => K.includes(k)))) : 0;
      if (g[2] && !n) return null;
      const li = document.createElement("li"), t = document.createElement("span"), b = document.createElement("b"), s = document.createElement("small"), x = document.createElement("button");
      b.textContent = g[0]; s.textContent = g[2] ? n + " " + (n === 1 ? g[2] : g[3]) : g[1] ? "Quello che hai scritto da qui" : "Tema, volume, accessibilità e altre scelte";
      x.type = "button"; x.textContent = "Cancella"; x.setAttribute("aria-label", "Cancella: " + g[0]);
      x.addEventListener("click", () => { if (confirm("Cancellare «" + g[0] + "» da questo dispositivo? Non si può annullare.")) togli(K, g[0]); });
      t.append(b, s); li.append(t, x); return li;
    }).filter(Boolean));
    tutto.hidden = !box.children.length;
    if (!box.children.length) { const li = document.createElement("li"); li.textContent = "Non c'è niente: JH TV non ha salvato dati in questo browser."; box.append(li); }
  }
  tutto.addEventListener("click", () => { if (confirm("Cancellare tutti i dati di JH TV da questo dispositivo? Perdi lista, cronologia, promemoria e impostazioni. Se hai un account, lista e cronologia salvate online tornano al prossimo accesso.")) togli(nostre(), "Tutto"); });
  addEventListener("storage", disegna); disegna();
})();
