/* JH TV · Regia → Libreria
 * Google Apps Script collegato al foglio «JH TV Regia».
 * La Regia apre questo script con i dati del modulo; lo script mostra un riepilogo
 * e scrive nella Libreria solo dopo «Conferma» (niente scritture da un semplice link).
 * Pubblicazione: Distribuisci → Nuova distribuzione → App web,
 *   Esegui come: Me · Chi ha accesso: Solo io.
 * Le righe non vengono mai cancellate: «Rimuovi» imposta Attivo = NO.
 */
var SHEET_ID = "1k0RfKEsp_eAr22Et5erWKmaRquF-YmmuaOEw4fY2IEc";
var COLS = { title: "Titolo", sub: "Sottotitolo e canale", link: "link", dur: "Durata", fascia: "Fascia", tipo: "Tipo", attivo: "Attivo", note: "Note", gen: "Categorie", dir: "Diritti", cr: "Creator", pub: "Data pubblicazione" };
var CATS = ["Film cristiani","Cortometraggi","Sport","Live e dirette","Azione","Azione e avventura","Avventura","Animazione","Commedia","Crime","Documentari","Drammatico","Famiglia","Fantasy","Storia","Horror","Kids","Korean Drama","Musica","Mistero","Reality","Romantico","Sci-Fi & Fantasy","Fantascienza","Soap Opera","Thriller","Film TV","Guerra","Guerra e politica","Western"];
var ACTIONS = ["add", "update", "disable", "enable"];

function vidOf(u) {
  u = String(u || "").trim();
  if (/^[\w-]{11}$/.test(u)) return u;
  if (/\/playlist\?/.test(u)) return "";
  var m = u.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/);
  return m ? m[1] : "";
}
function norm(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function hms(s) { return Math.floor(s / 3600) + ":" + ("0" + Math.floor(s % 3600 / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }

/* Valida tutto ciò che arriva dalla Regia: è un confine di fiducia. */
function clean(p) {
  p = p || {};
  var a = String(p.action || "");
  if (ACTIONS.indexOf(a) < 0) throw new Error("Azione non valida.");
  var key = vidOf(p.key);
  if (a !== "add" && !key) throw new Error("Manca il video da modificare.");
  if (a === "disable" || a === "enable") return { action: a, key: key };
  var title = String(p.title || "").trim(), channel = String(p.channel || "").trim(), category = String(p.category || "").trim();
  var seconds = Number(p.seconds), start = String(p.start || "").trim(), vid = vidOf(p.url || p.vid); // «Conferma» rimanda i dati già controllati, con il video in p.vid
  if (!title || title.length > 180) throw new Error("Titolo mancante o troppo lungo.");
  if (!channel || channel.length > 120) throw new Error("Canale YouTube mancante o troppo lungo.");
  if (CATS.indexOf(category) < 0) throw new Error("Categoria non valida.");
  if (!(seconds >= 1 && seconds < 86400 && Math.floor(seconds) === seconds)) throw new Error("Durata non valida.");
  if (start && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)) throw new Error("Ora di inizio non valida.");
  if (!vid) throw new Error("Serve il link di un video YouTube: senza link il film non può andare in onda.");
  // creator: video di un creator di JH STUDIO portato in TV dalla redazione (ha già autorizzato JH TV)
  return { action: a, key: key, title: title, channel: channel, category: category, seconds: seconds, start: start, vid: vid, own: String(p.own) === "1" || p.own === true, creator: String(p.creator) === "1" || p.creator === true };
}

function headerMap(h) {
  var m = {};
  for (var k in COLS) {
    var i = -1;
    for (var j = 0; j < h.length; j++) if (norm(h[j]) === norm(COLS[k])) { i = j; break; }
    if (i < 0) throw new Error("Colonna mancante nella Libreria: " + COLS[k]);
    m[k] = i;
  }
  return m;
}
function rowOf(rows, M, vid) {
  for (var i = 1; i < rows.length; i++) if (vidOf(rows[i][M.link]) === vid) return i;
  return -1;
}
/* Duplicato = stesso video YouTube, oppure stesso titolo dallo stesso canale. */
function findDup(rows, M, item, skip) {
  for (var i = 1; i < rows.length; i++) {
    if (i === skip) continue;
    var r = rows[i];
    if (vidOf(r[M.link]) === item.vid) return { row: i + 1, why: "stesso video YouTube" };
    var ch = norm(item.channel);
    if (norm(r[M.title]) === norm(item.title) && ch && (norm(r[M.cr]) === ch || (" " + norm(r[M.sub]) + " ").indexOf(" " + ch + " ") >= 0))
      return { row: i + 1, why: "stesso titolo dallo stesso canale" };
  }
  return null;
}
function fill(row, M, item, today) {
  row[M.title] = item.title;
  row[M.sub] = "da " + item.channel;
  row[M.link] = "https://www.youtube.com/watch?v=" + item.vid;
  row[M.dur] = hms(item.seconds);
  row[M.gen] = item.category;
  row[M.cr] = item.own ? "JH STUDIOS" : item.channel;
  row[M.dir] = item.own ? "Proprio" : item.creator ? "Autorizzazione del creator" : "Da verificare";
  if (item.creator) row[M.note] = "Creator di JH STUDIO · scelto dalla redazione per la TV";
  if (item.start) row[M.note] = "Inizio " + item.start;
  if (today) { row[M.tipo] = row[M.tipo] || "Normale"; row[M.attivo] = "SI"; row[M.pub] = today; }
  return row;
}

/* Applica l'azione alle righe (in memoria). Restituisce le scritture da fare. */
function plan(rows, item, today) {
  var M = headerMap(rows[0]), w = rows[0].length;
  if (item.action === "add") {
    var d = findDup(rows, M, item, -1);
    if (d) throw new Error("Già in Libreria (riga " + d.row + ", " + d.why + "). Nessun duplicato aggiunto.");
    var nr = fill(new Array(w).fill(""), M, item, today);
    return { append: nr, rights: item.own || item.creator ? null : [item.channel, item.title], msg: "«" + item.title + "» aggiunto al catalogo" + (item.creator ? ": andrà in onda dal palinsesto di domani." : ".") };
  }
  var i = rowOf(rows, M, item.key);
  if (i < 0) throw new Error("Il video non è più in Libreria.");
  var r = rows[i].slice();
  if (item.action === "disable" || item.action === "enable") {
    r[M.attivo] = item.action === "disable" ? "NO" : "SI";
    return { set: { row: i + 1, values: r }, msg: "«" + r[M.title] + "» " + (item.action === "disable" ? "rimosso da palinsesto e On Demand." : "di nuovo attivo.") };
  }
  var d2 = findDup(rows, M, item, i);
  if (d2) throw new Error("Esiste già un altro contenuto uguale (riga " + d2.row + ", " + d2.why + ").");
  return { set: { row: i + 1, values: fill(r, M, item, "") }, msg: "«" + item.title + "» aggiornato in tutta la piattaforma." };
}

function owner_() {
  var a = Session.getActiveUser().getEmail(), e = Session.getEffectiveUser().getEmail();
  if (!a || a !== e) throw new Error("Solo il proprietario della Regia può modificare la Libreria.");
}
function today_() { return Utilities.formatDate(new Date(), "Europe/Rome", "d/M/yyyy"); }
function esc_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.view !== "libreria") return HtmlService.createHtmlOutput("JH TV Regia");
  var item, err = "";
  try { owner_(); item = clean(p); } catch (x) { err = x.message; }
  var lines = [];
  if (item) {
    var L = { add: "Aggiungi al catalogo", update: "Aggiorna nel catalogo", disable: "Rimuovi da palinsesto e On Demand", enable: "Riattiva" }[item.action];
    lines.push("<h1>" + esc_(L) + "</h1>");
    if (item.title) lines.push("<p><b>" + esc_(item.title) + "</b><br>da " + esc_(item.channel) + " · " + esc_(item.category) + " · " + hms(item.seconds) + (item.own ? " · Produzione propria" : item.creator ? " · Creator di JH STUDIO (autorizzato)" : " · Diritti da verificare") + "</p>");
    else lines.push("<p>Video " + esc_(item.key) + "</p>");
  }
  var html = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px system-ui;background:#0b0b0b;color:#fff;padding:24px;max-width:560px;margin:auto}button{font:700 16px system-ui;padding:12px 22px;border:0;border-radius:10px;background:#ff6600;color:#fff;cursor:pointer}#m{margin-top:16px}</style>'
    + (err ? "<h1>Impossibile procedere</h1><p>" + esc_(err) + "</p>"
      : lines.join("") + '<button id="b">Conferma</button><p id="m" role="status"></p><script>var I=' + JSON.stringify(item).replace(/</g, "\\u003c")
        + ';document.getElementById("b").onclick=function(){var b=this;b.disabled=true;document.getElementById("m").textContent="Salvataggio…";google.script.run.withSuccessHandler(function(t){document.getElementById("m").textContent=t+" Puoi chiudere questa finestra."}).withFailureHandler(function(x){b.disabled=false;document.getElementById("m").textContent=x.message}).applica(I)}</script>');
  return HtmlService.createHtmlOutput(html).setTitle("JH TV · Libreria");
}

function applica(raw) {
  owner_();
  var item = clean(raw);
  var lock = LockService.getDocumentLock(); lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), sh = ss.getSheetByName("Libreria");
    var rows = sh.getDataRange().getDisplayValues();
    var P = plan(rows, item, today_());
    if (P.append) sh.appendRow(P.append);
    if (P.set) sh.getRange(P.set.row, 1, 1, P.set.values.length).setValues([P.set.values]);
    if (P.rights) { var rq = ss.getSheetByName("Richieste diritti"); if (rq) rq.appendRow([P.rights[0], P.rights[1], "", "", "Da inviare"]); }
    SpreadsheetApp.flush();
    return P.msg;
  } finally { lock.releaseLock(); }
}

if (typeof module !== "undefined") module.exports = { vidOf: vidOf, norm: norm, clean: clean, headerMap: headerMap, findDup: findDup, plan: plan };
