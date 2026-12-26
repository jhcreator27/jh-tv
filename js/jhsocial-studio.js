/* JH Social · Studio: numeri, post programmati, proposte degli sponsor e guadagni. In social.html (#studio) e in JH STUDIO (scheda «Social»). */
const V = new URL(import.meta.url).search;
const C = await import("./jhsocial-comune.js" + V);
const { F, S, t, num, conta, ms, quando, errore } = C, { h, fill } = F;
const riga = (p, extra) => h("li", { class: "srg" }, p.media[0]?.startsWith("yt:") ? h("img", { src: F.ytThumb(p.media[0].slice(3)), alt: "", loading: "lazy" }) : h("span", { class: "sri", text: C.SERV[p.media[0]?.slice(0, 2)] || (p.ref ? "JH TV" : "Aa") }), h("div", {}, h("a", { href: "./social.html#p/" + p.id, text: p.text.slice(0, 90) || t(p.kind === "short" ? "Short" : "Post") }), h("small", { text: (ms(p.at) > Date.now() ? t("Esce {q}", { q: quando(ms(p.at)) }) : p.at === null ? t("Nascosto: in controllo") : quando(ms(p.at)) + " · " + conta(p.nl, "like", "like") + " · " + conta(p.nc, "commento", "commenti")) + (p.spons ? " · " + t("Sponsorizzato") : "") }), p.mod ? h("small", { class: "ko", text: p.mod }) : null), extra);
/* «x» = che cosa sa fare la pagina che lo ospita: nuovo(opzioni) apre il compositore */
export async function studio(box, scheda, x = {}) {
  const msg = h("p", { class: "msg", role: "status" }), corpo = h("div", {}, h("p", { class: "attesa", text: t("Caricamento…") }));
  const barra = h("div", { class: "seg", role: "group", "aria-label": t("Sezioni dello Studio") }, ...[["numeri", "Numeri"], ["programmati", "Programmati"], ["guadagni", "Guadagni"]].map(([k, y]) => h("button", { type: "button", "data-k": k, text: t(y), onclick: () => mostra(k) })));
  fill(box, h("div", { class: "rigat" }, barra, x.nuovo ? h("button", { class: "bt main", type: "button", text: t("Nuovo post"), onclick: () => x.nuovo() }) : h("a", { class: "bt main", href: "./social.html", text: t("Apri JH Social") })), corpo, msg);
  let L = null; const carica = async () => L ||= await C.elenco("u:" + S.user.uid, null, 200, true);
  async function mostra(k) {
    barra.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
    try { await ({ numeri, programmati, guadagni })[k](); } catch (e) { console.warn("Studio", e.code || e.message); fill(corpo, h("p", { class: "msg err", text: errore(e) })); }
  }
  async function numeri() {
    const A = (await carica()).filter((p) => p.at && ms(p.at) <= Date.now()), da = (g) => A.filter((p) => ms(p.at) > Date.now() - g * 864e5), M = da(30), som = (B, k) => B.reduce((a, p) => a + (p[k] || 0), 0), P = await C.profilo(S.user.uid);
    /* giorno e ora con la resa migliore: solo se i post bastano per dirlo */
    const F2 = new Map(); for (const p of A) { const q = new Date(ms(p.at)).getHours(), f = q < 6 ? "di notte" : q < 12 ? "di mattina" : q < 18 ? "di pomeriggio" : "di sera", y = F2.get(f) || [0, 0]; y[0] += p.nl + 2 * p.nc; y[1]++; F2.set(f, y); }
    const best = [...F2].filter((y) => y[1][1] >= 3).map(([f, y]) => [f, y[0] / y[1]]).sort((a, b) => b[1] - a[1]), k = (n, y) => h("div", { class: "kp" }, h("b", { text: num(n) }), h("small", { text: t(y) }));
    fill(corpo, h("div", { class: "kps" }, k(P?.nf || 0, "follower"), k(M.length, "post in 30 giorni"), k(som(M, "nl"), "like in 30 giorni"), k(som(M, "nc"), "commenti in 30 giorni")), h("p", { class: "picc", text: t("Le visualizzazioni dei video le conti sul servizio da cui li hai collegati: restano tue.") }), best.length > 1 && best[0][1] > 0 ? h("p", { class: "cons", text: t("I tuoi post rendono di più {f}.", { f: t(best[0][0]) }) }) : null,
      A.length ? h("section", {}, h("h2", { text: t("I più riusciti") }), h("ul", { class: "srs" }, ...[...A].sort((a, b) => b.nl + 2 * b.nc - a.nl - 2 * a.nc).slice(0, 5).map((p) => riga(p)))) : h("p", { text: t("Pubblica il primo post: qui vedrai come va.") }));
  }
  async function programmati() {
    const A = (await carica()).filter((p) => ms(p.at) > Date.now()).sort((a, b) => ms(a.at) - ms(b.at));
    fill(corpo, A.length ? h("ul", { class: "srs" }, ...A.map((p) => riga(p, h("div", { class: "btns" }, x.nuovo ? h("button", { class: "bt sm", type: "button", text: t("Modifica"), onclick: () => x.nuovo({ post: p, fatto: () => { L = null; mostra("programmati"); } }) }) : null, h("button", { class: "bt sm", type: "button", text: t("Elimina"), onclick: async () => { if (!confirm(t("Eliminare il post programmato?"))) return; try { await C.cancellaPost(p); L = null; mostra("programmati"); } catch (e) { F.say(msg, errore(e), "err"); } } }))))) : h("p", { text: t("Nessun post programmato. Quando ne scrivi uno, apri «Altre opzioni» e scegli giorno e ora.") }));
  }
  async function guadagni() {
    const [Q, P] = await Promise.all([C.proposte(), C.profilo(S.user.uid)]), A = (await carica()).filter((p) => p.spons);
    const st = (y, ok, d) => h("li", { class: ok ? "si" : "" }, h("b", { text: t(y) }), h("small", { text: t(d) }));
    fill(corpo, h("ul", { class: "gua" }, st("Pulsante «Sostieni»", P?.sost, P?.sost ? "Attivo sul tuo profilo." : "Aggiungi la tua pagina PayPal, Ko-fi o simile dal profilo."), st("Proposte dagli sponsor", P?.spon, P?.spon ? "Attive: le aziende possono scriverti." : "Attivale dal profilo per ricevere offerte."), st("Post sponsorizzati", A.length, "Dichiarali sempre dalle opzioni del post.")), h("p", {}, h("a", { class: "bt", href: "./social.html#u/" + S.user.uid, text: t("Apri il tuo profilo") })),
      h("section", {}, h("h2", { text: t("Proposte ricevute") }), Q.length ? h("ul", { class: "srs" }, ...Q.map((q) => h("li", { class: "srg prop" + (q.stato === "nuova" ? " nu" : "") }, h("div", {}, h("b", { text: q.azienda }), h("small", { text: q.nome + " · " + quando(ms(q.at)) + (q.budget ? " · " + t("Budget: {b}", { b: q.budget }) : "") }), h("p", { text: q.msg })), h("div", { class: "btns" }, h("a", { class: "bt sm main", href: "mailto:" + q.mail + "?subject=" + encodeURIComponent("JH Social · " + q.azienda), text: t("Rispondi per email"), onclick: () => { if (q.stato === "nuova") C.propostaStato(q.id, "vista").catch(() => {}); } }), h("button", { class: "bt sm", type: "button", text: t("Elimina"), onclick: async () => { if (!confirm(t("Eliminare questa proposta?"))) return; try { await C.propostaVia(q.id); guadagni(); } catch (e) { F.say(msg, errore(e), "err"); } } }))))) : h("p", { text: t("Ancora nessuna proposta.") })));
  }
  await mostra(["numeri", "programmati", "guadagni"].includes(scheda) ? scheda : "numeri");
}
/* dentro JH STUDIO l'accesso c'è già: si usa quello */
export async function schedaSocial(area, s) {
  fill(area, h("p", { class: "msg", text: "Caricamento…" })); S.user = s.user; S.role = s.role; C.usa(s.m);
  try { await C.orologio(); await C.caricaIo(); } catch (e) { return fill(area, h("p", { class: "msg", text: "JH Social non è ancora attivo: apre appena sono pubblicate le nuove regole del database." })); }
  if (!S.io) return fill(area, h("h2", { text: "JH Social" }), h("p", { text: "Il social dei creator di JH TV usa questo stesso account e i dati del tuo canale. Ti basta entrare una volta." }), h("div", { class: "btns" }, h("a", { class: "bt main", href: "./social.html#u/" + s.user.uid, text: "Entra in JH Social" })));
  const b = h("div", { class: "stu" }); fill(area, b); await studio(b, "");
}
