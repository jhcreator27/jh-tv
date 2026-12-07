/**
 * JH NEWS · Control Room — script da incollare nel foglio "JH TV Regia"
 * (Estensioni › Apps Script). Riceve i comandi dalla pagina studio.html
 * e scrive nelle schede Notizie, Grafiche, Breaking e Dirette.
 *
 * Installazione (una volta sola):
 * 1. Nel foglio: Estensioni › Apps Script. Cancella tutto e incolla questo file. Salva.
 * 2. Ricarica il foglio: compare il menu «JH NEWS». Scegli «Imposta chiave Control Room»
 *    e scrivi una parola segreta (la userai per entrare nella Control Room).
 * 3. In Apps Script: Esegui il deployment › Nuovo deployment › tipo «App web»,
 *    Esegui come: Me · Chi può accedere: Chiunque. Autorizza e copia l'URL dell'app web.
 * 4. Apri https://jhcreator27.github.io/jh-tv/studio.html, incolla URL e chiave.
 */
const SHEETS = {
  notizie: ["Attiva","Data","Rubrica","Titolo","Sommario","Testo","Firma","Scade il","Fonte","Link fonte","Verifica","Verificata da","Verificata il","Nel ticker","Archiviata il"],
  grafiche: ["Attiva","Tipo","Titolo","Testo","Extra","Fonte","Durata (sec)","Inviata (ms)","Verificata"],
  log: ["Quando","Azione","Tipo","Titolo","Dettagli"]
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu("JH NEWS")
    .addItem("Imposta chiave Control Room", "impostaChiave")
    .addItem("Prepara le schede", "prepara")
    .addToUi();
}

function impostaChiave() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt("Chiave della Control Room", "Scrivi una parola segreta (almeno 8 caratteri). Servirà per entrare in studio.html.", ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const k = r.getResponseText().trim();
  if (k.length < 8) { ui.alert("La chiave deve avere almeno 8 caratteri."); return; }
  PropertiesService.getScriptProperties().setProperty("JH_KEY", k);
  prepara();
  ui.alert("Chiave salvata. Ora pubblica lo script come App web (Esegui il deployment › Nuovo deployment).");
}

function sh_(name, head) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); }
  if (head) {
    const cur = s.getRange(1, 1, 1, head.length).getValues()[0];
    head.forEach((h, i) => { if (!cur[i]) s.getRange(1, i + 1).setValue(h); });
    s.setFrozenRows(1);
  }
  return s;
}

function prepara() {
  sh_("Notizie", SHEETS.notizie);
  sh_("Grafiche", SHEETS.grafiche);
  sh_("Log grafiche", SHEETS.log);
}

function now_() { return Utilities.formatDate(new Date(), "Europe/Rome", "dd/MM/yyyy HH:mm"); }
function log_(azione, tipo, titolo, det) { sh_("Log grafiche", SHEETS.log).appendRow([now_(), azione, tipo || "", titolo || "", det || ""]); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function txt_(range, values) { range.setNumberFormat("@").setValues(values); }

function doGet() { return out_({ ok: true, app: "JH NEWS Control Room" }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const q = JSON.parse(e.postData.contents || "{}");
    const key = PropertiesService.getScriptProperties().getProperty("JH_KEY");
    if (!key || q.key !== key) return out_({ ok: false, err: "Chiave non valida" });
    const f = ACTIONS[q.action];
    if (!f) return out_({ ok: false, err: "Azione sconosciuta" });
    return out_(Object.assign({ ok: true }, f(q) || {}));
  } catch (err) {
    return out_({ ok: false, err: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

const ACTIONS = {
  ping: () => ({ msg: "Collegata" }),

  list: () => {
    const s = sh_("Notizie", SHEETS.notizie);
    const n = s.getLastRow() - 1;
    const rows = n > 0 ? s.getRange(2, 1, n, SHEETS.notizie.length).getDisplayValues() : [];
    const g = sh_("Grafiche", SHEETS.grafiche).getRange(2, 1, 1, SHEETS.grafiche.length).getDisplayValues()[0];
    return { rows: rows.map((r, i) => ({ row: i + 2, v: r })).filter(x => x.v[3]), onair: g };
  },

  saveNews: (q) => {
    const s = sh_("Notizie", SHEETS.notizie);
    const n = q.n || {};
    let row = +q.row || 0;
    const ver = /^verificat/i.test(n.stato || "");
    const vals = [[ver ? "SÌ" : "NO", n.data || now_(), n.rub || "Notizie", n.title || "", n.sum || "", n.body || "", n.firma || "Redazione JH NEWS", n.scade || "", n.src || "", n.link || "", n.stato || "Da verificare", n.verBy || "", n.verAt || "", n.ticker === false ? "NO" : "SÌ"]];
    if (!row) { row = s.getLastRow() + 1; }
    txt_(s.getRange(row, 1, 1, vals[0].length), vals);
    log_(q.row ? "Modifica notizia" : "Nuova notizia", "notizia", n.title, n.stato);
    return { row };
  },

  verify: (q) => {
    const s = sh_("Notizie", SHEETS.notizie);
    const row = +q.row; if (row < 2) throw new Error("Riga non valida");
    const stato = q.stato || "Da verificare";
    txt_(s.getRange(row, 11, 1, 3), [[stato, q.by || "", now_()]]);
    s.getRange(row, 1).setValue(/^verificat/i.test(stato) ? "SÌ" : "NO");
    log_("Verifica", "notizia", s.getRange(row, 4).getValue(), stato + (q.note ? " · " + q.note : ""));
    return { row };
  },

  ticker: (q) => {
    const s = sh_("Notizie", SHEETS.notizie);
    s.getRange(+q.row, 14).setValue(q.on ? "SÌ" : "NO");
    log_("Ticker", "notizia", s.getRange(+q.row, 4).getValue(), q.on ? "nel ticker" : "fuori dal ticker");
  },

  archive: (q) => {
    const s = sh_("Notizie", SHEETS.notizie);
    const row = +q.row; if (row < 2) throw new Error("Riga non valida");
    s.getRange(row, 1).setValue("NO");
    s.getRange(row, 14).setValue("NO");
    txt_(s.getRange(row, 15, 1, 1), [[now_()]]);
    log_("Archivia", "notizia", s.getRange(row, 4).getValue(), "");
  },

  take: (q) => {
    const g = q.g || {};
    const s = sh_("Grafiche", SHEETS.grafiche);
    const ts = Date.now();
    txt_(s.getRange(2, 1, 1, 9), [["SÌ", g.type || "notizia", g.title || "", g.text || "", g.extra || "", g.src || "", String(g.dur || 12), String(ts), g.ver ? "SÌ" : ""]]);
    log_("In onda", g.type, g.title, (g.dur || 12) + " s");
    return { ts };
  },

  clear: (q) => {
    sh_("Grafiche", SHEETS.grafiche).getRange(2, 1).setValue("NO");
    if (q.breaking) { const b = SpreadsheetApp.getActive().getSheetByName("Breaking"); if (b) b.getRange(2, 1).setValue("NO"); }
    log_("Clear all", "", "", q.breaking ? "grafiche + ultim'ora" : "grafiche");
  },

  breaking: (q) => {
    const b = sh_("Breaking");
    const exp = q.ore ? Utilities.formatDate(new Date(Date.now() + q.ore * 3600000), "Europe/Rome", "dd/MM/yyyy HH:mm") : "";
    txt_(b.getRange(2, 1, 1, 6), [["SÌ", q.title || "", q.text || "", q.tipo || "ULTIM'ORA", q.link || "", exp]]);
    log_("Ultim'ora", "breaking", q.title, exp ? "scade " + exp : "");
  },

  live: (q) => {
    if (!q.link) return {};
    const d = sh_("Dirette", ["Attiva","Data (gg/mm/aaaa, OGGI o giorno)","Ora inizio (hh:mm)","Durata prevista (h:mm)","Titolo","Sottotitolo","Link della diretta YouTube","Canale"]);
    const now = new Date();
    const mins = Math.max(5, +q.min || 30);
    const dur = Math.floor(mins / 60) + ":" + String(mins % 60).padStart(2, "0");
    const row = d.getLastRow() + 1;
    txt_(d.getRange(row, 1, 1, 8), [["SÌ", Utilities.formatDate(now, "Europe/Rome", "dd/MM/yyyy"), Utilities.formatDate(now, "Europe/Rome", "HH:mm"), dur, q.title || "Collegamento", "In collegamento da " + (q.place || ""), q.link, "JH NEWS"]]);
    log_("Collegamento", "collegamento", q.title, q.place + " · " + dur);
    return { row };
  }
};
