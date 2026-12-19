/* JH TV · invio dei moduli del sito (Pubblicità, Proponi il tuo programma, Lavora con noi).
   Ogni richiesta finisce nel database (raccolta «contatti», la legge solo l'amministrazione nel pannello Admin)
   e manda un avviso senza dati personali al telefono dell'amministrazione. Non serve un account. */
const { enabled, fb, notifyAdmin } = await import("./jhtv-fb.js" + new URL(import.meta.url).search);

const AVVISO = { sponsor: "È arrivata una richiesta di pubblicità", programma: "È arrivata una proposta di programma", candidatura: "È arrivata una candidatura" };
const clip = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

/* Chiamata dai moduli in js/main/05-moduli.js. Lancia un errore se l'invio non riesce. */
window.jhSendLead = async (kind, d) => {
  if (!enabled || !AVVISO[kind]) throw new Error("invio non disponibile");
  const { fs, db } = await fb();
  await fs.addDoc(fs.collection(db, "contatti"), {
    kind, tipo: clip(d.tipo, 80), nome: clip(d.nome, 80), mail: clip(d.mail, 120), tel: clip(d.tel, 30), citta: clip(d.citta, 60),
    area: clip(d.area, 80), link: clip(d.link, 1000), msg: clip(d.msg, 4000), status: "nuovo", created: fs.serverTimestamp(),
  });
  notifyAdmin("JH TV - Nuovo contatto", AVVISO[kind] + ": aprila nel pannello Admin.", "contatti");
};
