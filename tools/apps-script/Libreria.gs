/* JH TV · Regia → Libreria
 * Google Apps Script collegato al foglio «JH TV Regia».
 * La Regia apre questo script con i dati del modulo; lo script mostra un riepilogo
 * e scrive nella Libreria solo dopo «Conferma» (niente scritture da un semplice link).
 * Pubblicazione: Distribuisci → Nuova distribuzione → App web,
 *   Esegui come: Me · Chi ha accesso: Solo io.
 * Le righe non vengono mai cancellate: «Rimuovi» imposta Attivo = NO.
 */
var SHEET_ID = "1k0RfKEsp_eAr22Et5erWKmaRquF-YmmuaOEw4fY2IEc";
/* Intestazioni accettate per ogni colonna: il nome breve oppure quello lungo usato nel foglio (es. «Video YouTube (link)»). */
var COLS = { title: ["Titolo"], sub: ["Sottotitolo e canale"], link: ["link", "Video YouTube (link)"], dur: ["Durata"], fascia: ["Fascia"], tipo: ["Tipo"], attivo: ["Attivo"], note: ["Note"], gen: ["Categorie"], dir: ["Diritti"], cr: ["Creator"], pub: ["Data pubblicazione", "Data di pubblicazione"] };
var FASCE = ["Film", "Documentari e report", "Film fantasy", "Fede", "Ragazzi e giovani", "Nerd"];
var TIPI = ["Normale", "Adulti", "Natale", "Originals"];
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

/* Fascia predefinita dalla categoria principale (come nel catalogo esistente). */
function fasciaOf(cat) {
  if (cat === "Film cristiani") return "Fede";
  if (/^(Documentari|Storia|Guerra e politica)$/.test(cat)) return "Documentari e report";
  if (/^(Animazione|Kids)$/.test(cat)) return "Ragazzi e giovani";
  if (/^(Fantasy|Fantascienza|Sci-Fi & Fantasy)$/.test(cat)) return "Film fantasy";
  return "Film";
}
function pick(list, v, what) {
  for (var i = 0; i < list.length; i++) if (norm(list[i]) === norm(v)) return list[i];
  throw new Error(what + " non valida: " + v);
}
function opt(p, k, max, what) {
  var v = String(p[k] || "").trim();
  if (v.length > max) throw new Error(what + " troppo lungo.");
  return v;
}

/* Valida tutto ciò che arriva dalla Regia o dagli inserimenti in chat: è un confine di fiducia.
   Stesso controllo per entrambi, così regole e doppioni restano identici. */
function clean(p) {
  p = p || {};
  var a = String(p.action || "");
  if (ACTIONS.indexOf(a) < 0) throw new Error("Azione non valida.");
  var key = vidOf(p.key);
  if (a !== "add" && !key) throw new Error("Manca il video da modificare.");
  if (a === "disable" || a === "enable") return { action: a, key: key };
  var title = String(p.title || "").trim(), channel = String(p.channel || "").trim();
  // Una o più categorie separate da virgola: la prima è la principale.
  var cats = String(p.category || "").split(",").map(function (c) { return c.trim(); }).filter(Boolean);
  if (!cats.length || cats.length > 5) throw new Error("Categoria non valida.");
  cats = cats.map(function (c) { return pick(CATS, c, "Categoria"); });
  var seconds = Number(p.seconds), start = String(p.start || "").trim(), vid = vidOf(p.url || p.vid); // «Conferma» rimanda i dati già controllati, con il video in p.vid
  if (!title || title.length > 180) throw new Error("Titolo mancante o troppo lungo.");
  if (!channel || channel.length > 120) throw new Error("Canale YouTube mancante o troppo lungo.");
  if (!(seconds >= 1 && seconds < 86400 && Math.floor(seconds) === seconds)) throw new Error("Durata non valida.");
  if (start && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)) throw new Error("Ora di inizio non valida.");
  if (!vid) throw new Error("Serve il link di un video YouTube: senza link il film non può andare in onda.");
  // creator: video di un creator di JH STUDIO portato in TV dalla redazione (ha già autorizzato JH TV)
  var fascia = p.fascia ? pick(FASCE, p.fascia, "Fascia") : "", tipo = p.tipo ? pick(TIPI, p.tipo, "Tipo") : "";
  return { action: a, key: key, title: title, channel: channel, category: cats.join(", "), fascia: fascia, tipo: tipo,
    label: opt(p, "label", 60, "Descrizione breve"), note: opt(p, "note", 500, "Nota"), studio: opt(p, "studio", 80, "Creator / casa di produzione"),
    seconds: seconds, start: start, vid: vid, own: String(p.own) === "1" || p.own === true, creator: String(p.creator) === "1" || p.creator === true };
}

function headerMap(h) {
  var m = {};
  for (var k in COLS) {
    var i = -1;
    for (var j = 0; j < h.length && i < 0; j++) {
      var x = norm(h[j]);
      // uguale, oppure con una spiegazione dopo il nome: «Categorie (una o più, …)»
      for (var a = 0; a < COLS[k].length; a++) { var n = norm(COLS[k][a]); if (x === n || x.indexOf(n + " ") === 0) { i = j; break; } }
    }
    if (i < 0) throw new Error("Colonna mancante nella Libreria: " + COLS[k][0]);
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
  row[M.sub] = (item.label ? item.label + " · " : "") + "da " + item.channel;
  row[M.link] = "https://www.youtube.com/watch?v=" + item.vid;
  row[M.dur] = hms(item.seconds);
  row[M.gen] = item.category;
  row[M.fascia] = item.fascia || row[M.fascia] || fasciaOf(item.category.split(",")[0]);
  if (item.tipo) row[M.tipo] = item.tipo;
  row[M.cr] = item.studio || (item.own ? "JH STUDIOS" : item.channel);
  row[M.dir] = item.own ? "Proprio" : item.creator ? "Autorizzazione del creator" : "Da verificare";
  var note = [item.note, item.creator ? "Creator di JH STUDIO · scelto dalla redazione per la TV" : "", item.start ? "Inizio " + item.start : ""].filter(Boolean);
  if (note.length) row[M.note] = note.join(" · ");
  if (today) { row[M.tipo] = row[M.tipo] || "Normale"; row[M.attivo] = "SÌ"; row[M.pub] = today; }
  return row;
}

/* Richieste diritti: il titolo si aggiunge alla riga del canale ancora «Da inviare»;
   se il canale non c'è (o la sua richiesta è già partita) nasce una riga nuova. Colonne: A Canale, B Contenuti, E Stato. */
function rightsPlan(rq, channel, title) {
  var ch = norm(channel);
  for (var i = 1; i < rq.length; i++) {
    var r = rq[i] || [], a = norm(r[0]);
    if (!(a === ch || a.indexOf(ch + " ") === 0) || norm(r[4]) !== "da inviare") continue;
    var have = String(r[1] || "");
    if (have.split(",").some(function (t) { return norm(t) === norm(title); })) return null;
    return { row: i + 1, contents: have ? have + ", " + title : title };
  }
  return { append: [channel, title, "", "", "Da inviare"] };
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
    r[M.attivo] = item.action === "disable" ? "NO" : "SÌ";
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
function today_() { return Utilities.formatDate(new Date(), "Europe/Rome", "dd/MM/yyyy"); }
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
    var rq = P.rights && ss.getSheetByName("Richieste diritti");
    if (rq) {
      var R = rightsPlan(rq.getDataRange().getDisplayValues(), P.rights[0], P.rights[1]);
      if (R && R.append) rq.appendRow(R.append);
      else if (R) rq.getRange(R.row, 2).setValue(R.contents);
    }
    SpreadsheetApp.flush();
    return P.msg;
  } finally { lock.releaseLock(); }
}

if (typeof module !== "undefined") module.exports = { vidOf: vidOf, norm: norm, hms: hms, clean: clean, headerMap: headerMap, findDup: findDup, plan: plan, rightsPlan: rightsPlan, fasciaOf: fasciaOf };
