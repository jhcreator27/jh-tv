/* JH NEWS · cose in comune fra il portale (news.html) e la redazione (redazione.html) */
export const CATS = [
  ["palermo", "Palermo"], ["sicilia", "Sicilia"], ["italia", "Italia"], ["europa", "Europa"], ["mondo", "Mondo"], ["politica", "Politica"],
  ["economia", "Economia"], ["cronaca", "Cronaca"], ["sport", "Sport"], ["cultura", "Cultura"], ["tecnologia", "Tecnologia"], ["spettacolo", "Spettacolo"], ["attualita", "Attualità"], ["cinema", "Cinema"], ["scienza", "Scienza"], ["salute", "Salute"], ["ambiente", "Ambiente"]];
export const CATN = Object.fromEntries(CATS);
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
export const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
export const dataLunga = (m) => { const d = new Date(m); return d.getDate() + " " + MESI[d.getMonth()] + " " + d.getFullYear() + ", ore " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
export const fa = (m) => { const s = (Date.now() - m) / 1000; if (s < 60) return "adesso"; if (s < 3600) return Math.floor(s / 60) + " min fa"; if (s < 86400) return Math.floor(s / 3600) + " h fa"; const d = new Date(m); return d.getDate() + " " + MESI[d.getMonth()].slice(0, 3) + (d.getFullYear() === new Date().getFullYear() ? "" : " " + d.getFullYear()); };
export const meseAnno = (m) => { const d = new Date(m); return MESI[d.getMonth()][0].toUpperCase() + MESI[d.getMonth()].slice(1) + " " + d.getFullYear(); };
export const minLettura = (t) => Math.max(1, Math.round(String(t || "").split(/\s+/).length / 200));
/* Testo dell'articolo: paragrafi separati da una riga vuota; «## » apre un sottotitolo; «> » una citazione. righe con «- » un elenco; righe con «|» una tabella (la prima è l'intestazione). Sempre come testo, mai HTML. */
export function corpo(h, testo) {
  return String(testo || "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) => {
    const righe = b.split("\n").map((r) => r.trim());
    if (righe.every((r) => /^[-•]\s/.test(r))) return h("ul", {}, ...righe.map((r) => h("li", { text: r.slice(2).trim() })));
    if (righe.length > 1 && righe.every((r) => r.includes("|"))) {
      const [testa, ...dati] = righe.filter((r) => !/^[\s|:-]+$/.test(r)).map((r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      return h("div", { class: "nx-tab" }, h("table", {}, h("thead", {}, h("tr", {}, ...testa.map((c) => h("th", { scope: "col", text: c })))), h("tbody", {}, ...dati.map((d) => h("tr", {}, ...d.map((c) => h("td", { text: c })))))));
    }
    return b.startsWith("## ") ? h("h2", { text: b.slice(3) }) : b.startsWith("> ") ? h("blockquote", { text: b.replace(/^>\s?/gm, "") }) : h("p", { text: b });
  });
}
/* Avviso sopra una notizia scaduta, uguale nel giornale e nella sua pagina pubblica */
export const avvisoArchivio = (a) => "Notizia in archivio: è del " + dataLunga(ms(a.pubAt) || ms(a.updated)).split(",")[0] + ". Date, orari e prezzi possono non valere più.";
/* Indirizzo pubblico della notizia: pagina con titolo e foto per Google e per i link condivisi (tools/pagine-notizie.mjs) */
export const urlNotizia = (a) => "https://jhtv.eu/notizie/" + a.id + ".html"; // con .html: l'hosting non apre gli indirizzi senza estensione
/* Fonti: una per riga, «Nome | https://indirizzo» oppure solo il nome */
export const fonti = (s) => String(s || "").split("\n").map((r) => r.trim()).filter(Boolean).map((r) => { const [t, u] = r.split("|").map((x) => x.trim()); return { t: t || u, u: /^https:\/\//.test(u || "") ? u : /^https:\/\//.test(t) ? t : "" }; });
export const thumb = (a) => a.img || (a.vid ? "https://i.ytimg.com/vi/" + a.vid + "/hqdefault.jpg" : "");
