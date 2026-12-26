const CACHE = "diyetim-premium-v34";
const FILES = ["./", "index.html", "style.css", "app.js", "foods.js", "workouts.js", "menus.js", "exinfo.js", "myprogram.js", "manifest.json", "icon.svg", "sync.js", "report.js", "pdf.js", "body.js", "train.js", "config.js", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
// Hareket görselleri ayrı, kalıcı önbellekte tutulur (sürüm yükselince yeniden inmez)
const IMG_CACHE = "diyetim-img-v1";
const IMGS = ["alternate-incline-dumbbell-curl-0.webp", "alternate-incline-dumbbell-curl-1.webp", "cable-crossover-0.webp", "cable-crossover-1.webp", "cable-hammer-curls-rope-attachment-0.webp", "cable-hammer-curls-rope-attachment-1.webp", "concentration-curls-0.webp", "concentration-curls-1.webp", "crunches-0.webp", "crunches-1.webp", "dumbbell-flyes-0.webp", "dumbbell-flyes-1.webp", "dumbbell-one-arm-triceps-extension-0.webp", "dumbbell-one-arm-triceps-extension-1.webp", "dumbbell-shoulder-press-0.webp", "dumbbell-shoulder-press-1.webp", "front-dumbbell-raise-0.webp", "front-dumbbell-raise-1.webp", "incline-dumbbell-flyes-0.webp", "incline-dumbbell-flyes-1.webp", "leg-extensions-0.webp", "leg-extensions-1.webp", "leg-press-0.webp", "leg-press-1.webp", "leverage-chest-press-0.webp", "leverage-chest-press-1.webp", "leverage-decline-chest-press-0.webp", "leverage-decline-chest-press-1.webp", "leverage-incline-chest-press-0.webp", "leverage-incline-chest-press-1.webp", "lying-leg-curls-0.webp", "lying-leg-curls-1.webp", "machine-shoulder-military-press-0.webp", "machine-shoulder-military-press-1.webp", "mountain-climbers-0.webp", "mountain-climbers-1.webp", "one-arm-dumbbell-row-0.webp", "one-arm-dumbbell-row-1.webp", "plank-0.webp", "plank-1.webp", "reverse-grip-triceps-pushdown-0.webp", "reverse-grip-triceps-pushdown-1.webp", "reverse-machine-flyes-0.webp", "reverse-machine-flyes-1.webp", "seated-cable-rows-0.webp", "seated-cable-rows-1.webp", "side-lateral-raise-0.webp", "side-lateral-raise-1.webp", "standing-biceps-cable-curl-0.webp", "standing-biceps-cable-curl-1.webp", "standing-calf-raises-0.webp", "standing-calf-raises-1.webp", "straight-arm-pulldown-0.webp", "straight-arm-pulldown-1.webp", "triceps-pushdown-0.webp", "triceps-pushdown-1.webp", "triceps-pushdown-rope-attachment-0.webp", "triceps-pushdown-rope-attachment-1.webp", "underhand-cable-pulldowns-0.webp", "underhand-cable-pulldowns-1.webp", "wide-grip-lat-pulldown-0.webp", "wide-grip-lat-pulldown-1.webp"].map(f => "img/ex/" + f);
const precacheImgs = () => caches.open(IMG_CACHE).then(c => Promise.all(IMGS.map(u => c.match(u).then(h => h || c.add(u)).catch(() => {}))));
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(precacheImgs()));
self.addEventListener("message", e => { if (e.data === "precache-imgs") e.waitUntil(precacheImgs()); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("diyetim-premium-") && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).pathname.startsWith("/api/")) return;
  const u = new URL(e.request.url);
  // Hareket görselleri değişmez: önce önbellek, yoksa ağdan al ve sakla
  if (u.origin === self.location.origin && u.pathname.includes("/img/")) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(IMG_CACHE).then(c => c.put(e.request, copy)); } return r; })));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok && new URL(e.request.url).origin === self.location.origin) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request)));
});
