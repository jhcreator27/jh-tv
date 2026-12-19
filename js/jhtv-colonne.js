/* JH TV · colonne dei fogli della Regia lette per NOME d'intestazione (riga 1), non per posizione.
   Stessa regola dello script Apps Script (tools/apps-script/Libreria.gs): l'intestazione è uguale al nome
   oppure comincia con il nome seguito da una spiegazione, es. «Data (gg/mm/aaaa, OGGI o giorno)» → «Data».
   Maiuscole, accenti e punteggiatura non contano. Se un'intestazione manca si usa la posizione storica e lo si segnala in console.
   Usato dal sito (js/main/) e dalla Regia (regia.html). */
function jhNorm(s) {
  return String(s == null ? "" : s).replace(/^\uFEFF/, "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
/* spec: un elemento per colonna, nell'ordine storico. Ogni elemento è un nome, un elenco di nomi accettati,
   oppure null (colonna senza intestazione: resta alla sua posizione). Restituisce l'indice reale di ogni colonna. */
function jhColIdx(header, spec, sheet) {
  const H = (header || []).map(jhNorm), used = new Set(), miss = [];
  const idx = spec.map((names, pos) => {
    if (names == null) return pos;
    const N = [].concat(names).map(jhNorm);
    const j = H.findIndex((h, k) => !used.has(k) && N.some(n => h === n || h.indexOf(n + " ") === 0));
    if (j >= 0) { used.add(j); return j; }
    if (pos < H.length) miss.push([].concat(names)[0]); // colonna facoltativa oltre la fine (es. Cast, Anno): nessun avviso
    return pos;
  });
  if (miss.length && H.length > 1) console.warn("Foglio «" + (sheet || "?") + "»: intestazione mancante " + miss.map(m => "«" + m + "»").join(", ") + ", uso la posizione storica");
  return idx;
}
/* Righe riordinate nelle posizioni storiche: il codice che legge r[0], r[1]… resta uguale e non dipende più dall'ordine nel foglio. */
function jhByName(rows, spec, sheet) {
  if (!rows || !rows.length) return rows || [];
  const I = jhColIdx(rows[0], spec, sheet);
  return [rows[0]].concat(rows.slice(1).map(r => I.map(i => r[i])));
}
/* Intestazioni dei fogli, nell'ordine storico delle colonne. */
const JH_COLS = {
  palinsesto: ["Giorno", "Ora", "Programma", ["Ospite o sottotitolo", "Sottotitolo"], ["Video YouTube (link)", "link"], "Note", "Durata"],
  dirette: ["Attiva", "Data", "Ora inizio", "Durata prevista", "Titolo", "Sottotitolo", ["Link della diretta YouTube", "link"], "Canale", "On Demand"],
  community: ["Data", "Nome", "Tipo", "Messaggio", "Risposta", "In evidenza"],
  richieste: ["Canale", "Contenuti in JH TV", "Contatto", "Data invio", "Stato", "Note", null, "Modello email"],
  libreria: ["Titolo", "Sottotitolo e canale", ["Video YouTube (link)", "link"], "Durata", "Fascia", "Tipo", "Attivo", "Note", "Categorie", "Diritti",
    ["In evidenza", "K"], "Creator", ["Data pubblicazione", "Data di pubblicazione"], "Trama", "Cast", "Anno"]
};
if (typeof module !== "undefined") module.exports = { jhNorm, jhColIdx, jhByName, JH_COLS };
