// Testo della notifica di un promemoria (separato per poterlo provare: tests/push.test.mjs)
export const CANALI = { jhtv: ["JH TV", "./?ch=jhtv#top"], azione: ["JH Azione", "./?ch=azione#top"], news: ["JH NEWS", "./?ch=news#top"], avventura: ["JH Avventura", "./?ch=avventura#top"], animazione: ["JH Animazione", "./?ch=animazione#top"], commedia: ["JH Commedia", "./?ch=commedia#top"] };
export const ANTICIPO = 6 * 60000, SCADUTO = 15 * 60000; // l'azione gira ogni 5 minuti (GitHub può ritardare)
// null = non ancora; "scaduto" = troppo tardi, si cancella senza inviare
export function messaggio(p, now) {
  const d = p.at - now;
  if (d > ANTICIPO) return null;
  if (d < -SCADUTO) return "scaduto";
  const [nome, url] = CANALI[p.ch] || CANALI.jhtv;
  const quando = d > 60000 ? "Tra " + Math.round(d / 60000) + " min" : d > -60000 ? "Sta iniziando" : "È iniziato da " + Math.round(-d / 60000) + " min";
  return { title: "🔔 " + p.title, body: quando + " su " + nome + ". Tocca per guardare.", url, tag: "jh-rem-" + p.at };
}
