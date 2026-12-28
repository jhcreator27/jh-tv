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

/* ===== Playlist YouTube «JH TV» → Libreria =====
 * Menu del foglio: JH TV → «Collega la playlist al palinsesto». Aggiunge i video che mancano e poi ricontrolla ogni ora.
 * Serve il servizio «YouTube Data API v3» (editor di Apps Script → Servizi → +).
 * Stesse regole degli altri inserimenti (clean, plan). Vanno in onda da soli solo i video che YouTube segna come
 * concessi in licenza dal titolare, o prodotti da JH: gli altri entrano con Attivo = NO e il motivo nelle Note. */
var NOSTRI = /^(jh ?tv|jh play|jh studios|jh network|julian haramis)$/;
var NUM_FALLBACK = { 1: "Film TV", 10: "Musica", 17: "Sport", 23: "Commedia", 30: "Film TV" };

function secIso(d) { var m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d || ""); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; }
/* «IL TITOLO | Film Completo in Italiano HD | Azione» → «Il titolo» */
function titoloPulito(t) {
  var RUM = /\b(film (completo|intero)|full movie|completo|in italiano|italiano|ita|hd|full hd|4k|1080p|gratis|streaming)\b/gi;
  var s = String(t || "").replace(/#\S+/g, " ").replace(/[\[(][^\])]*\b(film completo|full movie|hd|4k|ita(liano)?)\b[^\])]*[\])]/gi, " ");
  var p = s.split(/\s*[|｜•]\s*/).map(function (x) { return x.trim(); }).filter(function (x) { return norm(x.replace(RUM, "").replace(/\bfilm\b/gi, "")); });
  s = (p[0] || s).replace(/\s*[-–—:,]?\s*\b(film (completo|intero)|full movie)\b.*$/i, "").replace(/\s+/g, " ").replace(/^[\s\-–—:·=+@']+|[\s\-–—:·]+$/g, ""); // niente «=» o «+» in testa: il foglio li leggerebbe come formule
  if (s.length > 6 && s === s.toUpperCase()) s = s.charAt(0) + s.slice(1).toLowerCase();
  return (s || String(t || "").trim()).slice(0, 180);
}
/* Categoria ricavata da titolo ed etichette del video: è una proposta, si corregge nel foglio. */
function categoriaDi(v) {
  var x = " " + norm(v.title + " " + (v.tags || []).join(" ")) + " ";
  var R = [["Film cristiani", /\b(gesu|bibbia|biblic\w*|vangelo|cristian\w*|san(to|ta)? (paolo|pietro|francesco|agostino|giovanni|rita)|padre pio|apostol\w*|profeta|preghiera)\b/], ["Documentari", /\b(documentari\w*|documentary|inchiesta|reportage|mafia|ndrangheta|camorra|intervista|podcast)\b/], ["Horror", /\b(horror|zombie|demon\w*|possession\w*)\b/], ["Animazione", /\b(cartoni?|animazione|animation|cartoon)\b/], ["Kids", /\b(bambini|kids|per ragazzi)\b/], ["Western", /\bwestern\b/], ["Guerra", /\b(film di guerra|guerra|war movie)\b/], ["Fantasy", /\b(fantasy|drago|draghi|magia|dragon)\b/], ["Fantascienza", /\b(fantascienza|sci fi|alien\w*)\b/], ["Thriller", /\bthriller\b/], ["Crime", /\b(crime|poliziesco|giallo|killer)\b/], ["Azione", /\b(azione|action|ninja|arti marziali)\b/], ["Avventura", /\b(avventura|adventure)\b/], ["Romantico", /\b(romantic\w*|amore|innamorat\w*|love)\b/], ["Commedia", /\b(commedia|comedy|comico|divertente)\b/], ["Drammatico", /\b(dramma\w*|drama)\b/], ["Sport", /\b(calcio|sport|wrestling|volley)\b/]];
  for (var i = 0; i < R.length; i++) if (R[i][1].test(x)) return R[i][0];
  if (v.kids) return "Kids";
  return NUM_FALLBACK[v.cat] || (v.seconds >= 3000 ? "Film TV" : v.cat ? "Documentari" : "Cortometraggi");
}
/* Perché un video non può andare in onda da solo (vuoto = può). */
function fermo(v, own) {
  if (v.privacy === "private") return "video privato";
  if (!v.embeddable) return "YouTube non permette di mostrarlo fuori dal suo sito";
  if (v.age) return "vietato ai minori su YouTube: non si vede fuori dal suo sito";
  if (v.bloccatoIT) return "non visibile in Italia";
  if (!own && !v.licensed) return "YouTube non indica un titolare dei diritti: controlla che il canale possa pubblicarlo, poi metti SÌ";
  return "";
}
/* Calcolo puro (provato in tests/libreria-script.test.js): dalle righe e dai video della playlist alle scritture da fare. */
function daPlaylist(rows, rq, videos, today) {
  var M = headerMap(rows[0]), base = rows.length, W = rows[0].length, all = rows.slice(), R = rq.map(function (r) { return r.slice(); }), out = { append: [], set: [], rq: [], attivi: 0, fermi: 0, gia: 0, saltati: [] };
  videos.forEach(function (v) {
    if (rowOf(all, M, v.id) >= 0) { out.gia++; return; }
    if (!v.seconds) { out.saltati.push(v.title); return; }
    var ch = norm(v.channel), own = NOSTRI.test(ch), cat = categoriaDi(v), t = titoloPulito(v.title), perche = fermo(v, own);
    // righe già scritte ma senza link: stesso canale e stessa durata (o stesso titolo)
    for (var i = 1; i < base; i++) {
      var r = all[i], d = String(r[M.dur] || "").split(":").reduce(function (a, x) { return a * 60 + (+x || 0); }, 0), a = norm(r[M.title]);
      if (vidOf(r[M.link]) || !a || (" " + norm(r[M.sub]) + " ").indexOf(" " + ch + " ") < 0) continue;
      if (Math.abs(d - v.seconds) > 2 && norm(v.title).indexOf(a) < 0) continue;
      all[i] = r = r.slice(); r[M.link] = "https://www.youtube.com/watch?v=" + v.id; r[M.dur] = hms(v.seconds);
      if (perche) { r[M.attivo] = "NO"; r[M.note] = "FERMO: " + perche + "."; out.fermi++; } else out.attivi++;
      out.set.push({ row: i + 1, values: r }); return;
    }
    var P;
    try {
      P = plan(all, clean({ action: "add", title: t, channel: v.channel.replace(/^[=+@']+/, "").slice(0, 120), category: cat, seconds: v.seconds, url: v.id, own: own,
        tipo: /\b(natale|natalizi\w*|christmas)\b/.test(norm(v.title)) ? "Natale" : cat === "Horror" || /\bvm ?1[48]\b/.test(norm(v.title)) ? "Adulti" : "",
        note: (perche ? "FERMO: " + perche + ". " : "") + "Dalla playlist JH TV; categoria proposta in automatico, controllala." }), today);
    } catch (e) { if (/Già in Libreria/.test(e.message)) out.gia++; else out.saltati.push(v.title + " (" + e.message + ")"); return; }
    if (perche) { P.append[M.attivo] = "NO"; out.fermi++; } else out.attivi++;
    out.append.push(P.append); all.push(P.append);
    var q = P.rights && rightsPlan(R, P.rights[0], P.rights[1]);
    if (q && q.append) { while (q.append.length < W && q.append.length < 5) q.append.push(""); R.push(q.append); }
    else if (q) R[q.row - 1][1] = q.contents;
  });
  R.forEach(function (r, i) { if (!rq[i]) out.rq.push({ row: i + 1, values: r }); else if (rq[i][1] !== r[1]) out.rq.push({ row: i + 1, b: r[1] }); });
  return out;
}

function onOpen() { SpreadsheetApp.getUi().createMenu("JH TV").addItem("Collega la playlist al palinsesto", "collegaPlaylist").addToUi(); }
function collegaPlaylist() {
  var m;
  try {
    m = sincronizzaPlaylist();
    if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === "sincronizzaPlaylist"; })) ScriptApp.newTrigger("sincronizzaPlaylist").timeBased().everyHours(1).create();
    m += "\n\nDa ora la playlist viene controllata ogni ora.";
  } catch (e) { m = "Non riuscito: " + e.message; }
  Logger.log(m);
  try { SpreadsheetApp.getUi().alert("JH TV · Playlist", m, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) {}
}
function videoPlaylist_(list, noti) {
  if (typeof YouTube === "undefined") throw new Error("manca il servizio YouTube Data API v3: nell'editor apri Servizi → + → YouTube Data API v3 → Aggiungi.");
  var ids = [], tok = "", tot = 0;
  do {
    var p = YouTube.PlaylistItems.list("contentDetails", { playlistId: list, maxResults: 50, pageToken: tok });
    p.items.forEach(function (x) { var v = x.contentDetails.videoId; tot++; if (!noti[v]) { noti[v] = 1; ids.push(v); } });
    tok = p.nextPageToken;
  } while (tok);
  var out = [];
  for (var i = 0; i < ids.length; i += 50) YouTube.Videos.list("snippet,contentDetails,status", { id: ids.slice(i, i + 50).join(","), maxResults: 50 }).items.forEach(function (x) {
    var c = x.contentDetails, s = x.status, g = c.regionRestriction || {};
    out.push({ id: x.id, title: x.snippet.title, channel: x.snippet.channelTitle, tags: x.snippet.tags || [], cat: +x.snippet.categoryId, seconds: x.snippet.liveBroadcastContent === "none" ? secIso(c.duration) : 0,
      licensed: !!c.licensedContent, embeddable: s.embeddable !== false, privacy: s.privacyStatus, kids: !!s.madeForKids, age: (c.contentRating || {}).ytRating === "ytAgeRestricted",
      bloccatoIT: !!(g.blocked && g.blocked.indexOf("IT") >= 0 || g.allowed && g.allowed.indexOf("IT") < 0) });
  });
  return { video: out, totale: tot, spariti: ids.length - out.length };
}
function sincronizzaPlaylist() {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), sh = ss.getSheetByName("Libreria"), rs = ss.getSheetByName("Richieste diritti"), rows = sh.getDataRange().getDisplayValues();
    var imp = ss.getSheetByName("Impostazioni").getDataRange().getDisplayValues().filter(function (r) { return /^playlist/i.test(r[0]); })[0], list = /[?&]list=([\w-]+)/.exec(imp ? imp[1] : "");
    if (!list) throw new Error("manca il link della playlist nella scheda Impostazioni.");
    var M = headerMap(rows[0]), noti = {}; rows.slice(1).forEach(function (r) { var v = vidOf(r[M.link]); if (v) noti[v] = 1; });
    var L = videoPlaylist_(list[1], noti), rq = rs ? rs.getDataRange().getDisplayValues() : [[]], P = daPlaylist(rows, rq, L.video, today_());
    P.set.forEach(function (x) { sh.getRange(x.row, 1, 1, x.values.length).setValues([x.values]); });
    if (P.append.length) {
      var n = sh.getLastRow() + 1, manca = n + P.append.length - 1 - sh.getMaxRows(); if (manca > 0) sh.insertRowsAfter(sh.getMaxRows(), manca);
      sh.getRange(n, 1, P.append.length, P.append[0].length).setValues(P.append);
    }
    if (rs) P.rq.forEach(function (x) { if (x.values) rs.appendRow(x.values); else rs.getRange(x.row, 2).setValue(x.b); });
    SpreadsheetApp.flush();
    return "Video nella playlist: " + L.totale + ".\nAggiunti al palinsesto: " + P.attivi + ".\nAggiunti ma fermi, da controllare (Attivo = NO): " + P.fermi + "." + (L.spariti ? "\nCancellati o privati su YouTube: " + L.spariti + "." : "") + (P.saltati.length ? "\nSaltati: " + P.saltati.slice(0, 10).join(", ") + "." : "");
  } finally { lock.releaseLock(); }
}

if (typeof module !== "undefined") module.exports = { vidOf: vidOf, norm: norm, hms: hms, clean: clean, headerMap: headerMap, findDup: findDup, plan: plan, rightsPlan: rightsPlan, fasciaOf: fasciaOf, daPlaylist: daPlaylist, titoloPulito: titoloPulito, categoriaDi: categoriaDi, secIso: secIso };
