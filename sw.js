// JH TV – service worker
const V = "jhtv-b5a4f27dec";
const SHELL = ["./", "./index.html", "./logo.png", "./icon.png", "./icon512.png", "./icon-maskable-512.png", "./manifest.webmanifest", "./css/jhtv.css", "./css/jhtv-live.css", "./js/jhtv-colonne.js", "./js/jhtv-main.js", "./js/jhtv-extras.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  // video, range, YouTube, fogli Google: sempre dalla rete
  if (r.headers.has("range") || /\.mp4$/i.test(u.pathname)) return;
  // L’anteprima e le API v2 hanno un proprio ciclo di vita, mai in cache nella PWA legacy.
  const scope = new URL(self.registration.scope).pathname;
  if (u.origin === location.origin && (u.pathname === scope + "v2" || u.pathname.startsWith(scope + "v2/"))) return;
  if (u.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(cacheFirst(r));
    return;
  }
  if (r.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith(".html")) { e.respondWith(networkFirst(r)); return; }
  if (/\.(png|jpg|jpeg|svg|webp|webmanifest)$/i.test(u.pathname)) e.respondWith(staleWhileRevalidate(r));
});
async function networkFirst(r) {
  const c = await caches.open(V);
  try { const res = await fetch(r); if (res.ok) await c.put(r, res.clone()); return res; }
  catch (err) { const u = new URL(r.url); const scope = new URL(self.registration.scope).pathname; const home = u.pathname === scope || u.pathname === scope + "index.html"; return (await c.match(r)) || (home && ((await c.match("./index.html")) || (await c.match("./")))) || new Response("JH TV è offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
}
async function staleWhileRevalidate(r) {
  const c = await caches.open(V); const hit = await c.match(r);
  const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
async function cacheFirst(r) {
  const c = await caches.open(V); const hit = await c.match(r); if (hit) return hit;
  try { const res = await fetch(r); if (res.ok || res.type === "opaque") c.put(r, res.clone()); return res; } catch (err) { return hit || Response.error(); }
}


// Promemoria con notifiche web (inviati da tools/push/invia.mjs)
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "JH TV", { body: d.body || "Sta per iniziare un programma", icon: "icon.png", badge: "logo-bug.png", tag: d.tag || "jh-rem", data: { url: d.url || "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { const w = ws.find(c => c.url.startsWith(self.registration.scope)); return w ? w.navigate(url).then(c => (c || w).focus()) : self.clients.openWindow(url); }));
});
