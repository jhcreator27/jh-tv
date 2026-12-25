/* JH TV · invio dei moduli del sito (Contatti, Pubblicità, Proponi il tuo programma, Lavora con noi).
   Ogni richiesta finisce nel database (raccolta «contatti», la legge solo l'amministrazione nel pannello Admin)
   e manda un avviso senza dati personali al telefono dell'amministrazione. Non serve un account. */
const { enabled, fb, notifyAdmin } = await import("./jhtv-fb.js" + new URL(import.meta.url).search);

const AVVISO = { sponsor: "È arrivata una richiesta di pubblicità", programma: "È arrivata una proposta di programma", candidatura: "È arrivata una candidatura", contatto: "È arrivato un messaggio dalla pagina Contatti" };
/* I messaggi della pagina Contatti usano un tipo già ammesso dalle regole del database; li riconosce il testo «Contatti · …» in «tipo» */
const TIPO = { contatto: "programma" };
const clip = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

/* Chiamata dai moduli in js/main/05-moduli.js. Lancia un errore se l'invio non riesce. */
window.jhSendLead = async (kind, d) => {
  if (!enabled || !AVVISO[kind]) throw new Error("invio non disponibile");
  const { fs, db } = await fb();
  await fs.addDoc(fs.collection(db, "contatti"), {
    kind: TIPO[kind] || kind, tipo: clip(d.tipo, 80), nome: clip(d.nome, 80), mail: clip(d.mail, 120), tel: clip(d.tel, 30), citta: clip(d.citta, 60),
    area: clip(d.area, 80), link: clip(d.link, 1000), msg: clip(d.msg, 4000), status: "nuovo", created: fs.serverTimestamp(),
  });
  notifyAdmin("JH TV - Nuovo contatto", (/rimoz|togliere/i.test(d.tipo) ? "Richiesta di rimozione di un video: rispondi entro 48 ore" : AVVISO[kind]) + ". Aprila nel pannello Admin.", "contatti");
};
/* «Il tuo video può andare in onda?»: il lettore si carica solo quando serve (js/main non usa import() per le Smart TV vecchie) */
window.jhReadVideo = async (box, id) => (await import("./jhtv-yt.js" + new URL(import.meta.url).search)).readVideo(box, id);
