// JH TV – service worker
const V = "jhtv-14721d939c";
const SHELL = ["./", "./index.html", "./logo.png", "./icon.png", "./icon512.png", "./icon-maskable-512.png", "./manifest.webmanifest", "./css/jhtv.css", "./js/jhtv-main.js", "./js/jhtv-extras.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  // video, range, YouTube, fogli Google: sempre dalla rete
  if (r.headers.has("range") || /\.mp4$/i.test(u.pathname)) return;
  if (u.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(cacheFirst(r));
    return;
  }
  if (r.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith(".html")) { e.respondWith(networkFirst(r)); return; }
  if (/\.(png|jpg|jpeg|svg|webp|webmanifest)$/i.test(u.pathname)) e.respondWith(staleWhileRevalidate(r));
});
async function networkFirst(r) {
  const c = await caches.open(V);
  try { const res = await fetch(r); if (res.ok) c.put("./index.html", res.clone()); return res; }
  catch (err) { return (await c.match("./index.html")) || (await c.match("./")) || new Response("JH TV è offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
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
