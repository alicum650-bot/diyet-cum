const CACHE = "diyetim-premium-v10";
const FILES = ["./", "index.html", "style.css", "app.js", "foods.js", "workouts.js", "menus.js", "exinfo.js", "myprogram.js", "manifest.json", "icon.svg", "sync.js", "config.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("diyetim-premium-") && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).pathname.startsWith("/api/")) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && new URL(e.request.url).origin === self.location.origin) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request)));
});
