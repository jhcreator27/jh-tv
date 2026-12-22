/* JH TV · registro degli errori JavaScript dai dispositivi veri (pannello Admin → Errori).
   Niente dati personali: messaggio ripulito da email/numeri/link, file e riga, pagina, browser e sistema generici.
   Solo errori dei nostri file; al massimo 5 per visita, uguali una volta sola. Firebase si carica solo al primo errore. */
(function () {
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1" || navigator.webdriver) return; // niente prove automatiche
  var sent = 0, seen = {}, Q = ((document.currentScript && document.currentScript.src) || "").split("?")[1] || "";
  var clean = function (s) { return String(s || "").replace(/https?:\/\/\S+/g, function (u) { return u.split(/[?#]/)[0].replace(/^https?:\/\/[^/]+\//, ""); })
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/\d{6,}/g, "[n]").replace(/\s+/g, " ").trim().slice(0, 300); };
  var ua = function () { var u = navigator.userAgent, b = /Edg\/(\d+)/.exec(u) ? "Edge " + RegExp.$1 : /SamsungBrowser\/(\d+)/.exec(u) ? "Samsung " + RegExp.$1 : /Firefox\/(\d+)/.exec(u) ? "Firefox " + RegExp.$1 : /Chrome\/(\d+)/.exec(u) ? "Chrome " + RegExp.$1 : /Version\/(\d+).*Safari/.exec(u) ? "Safari " + RegExp.$1 : "Altro";
    var o = /Android/.test(u) ? "Android" : /iPhone|iPad|iPod/.test(u) ? "iOS" : /Windows/.test(u) ? "Windows" : /Mac OS/.test(u) ? "Mac" : /Tizen|Web0S|SMART-TV|SmartTV|Android TV|GoogleTV/i.test(u) ? "Smart TV" : /Linux/.test(u) ? "Linux" : "Altro";
    return (b + " · " + (/Tizen|Web0S|SMART-TV|SmartTV/i.test(u) ? "Smart TV" : o)).slice(0, 60); };
  var ours = function (src) { return !src || src.indexOf(location.origin + "/") === 0; };
  var report = function (msg, src, line, col) {
    if (sent >= 5 || !msg || /^Script error\.?$/.test(msg) || !ours(src)) return;
    var k = msg + "|" + src + "|" + line; if (seen[k]) return; seen[k] = 1; sent++;
    var d = { msg: clean(msg), src: clean(src).slice(0, 120), line: line | 0, col: col | 0, page: String((location.hash || "#").slice(1).split("/")[0] || location.pathname.split("/").pop() || "home").slice(0, 40), ua: ua(), ver: (String(document.querySelector('script[src*="jhtv-"]') && document.querySelector('script[src*="jhtv-"]').src).match(/v=(\w+)/) || [, ""])[1].slice(0, 20) };
    var go = function () { import(new URL("js/jhtv-fb.js" + (Q ? "?" + Q : ""), location.href).href).then(function (F) { return F.fb(); }).then(function (m) {
      if (!m) return; d.at = m.fs.serverTimestamp(); return m.fs.addDoc(m.fs.collection(m.db, "errori"), d);
    }).catch(function () {}); };
    if (document.readyState === "complete") go(); else addEventListener("load", go); // la configurazione Firebase arriva in fondo alla pagina
  };
  addEventListener("error", function (e) { if (e.error || e.message) report(e.message || String(e.error), e.filename, e.lineno, e.colno); });
  addEventListener("unhandledrejection", function (e) { var r = e.reason; var st = r && r.stack ? String(r.stack) : "";
    var m = /(https?:\/\/[^\s)]+):(\d+):(\d+)/.exec(st); report("Promise: " + (r && r.message ? r.message : String(r)), m ? m[1] : "", m ? +m[2] : 0, m ? +m[3] : 0); });
})();
