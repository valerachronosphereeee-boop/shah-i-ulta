// Игра открывается и без интернета. Страница берётся из сети, тяжёлые файлы по версии из кэша.
const V = '261223093503', C = 'siu-' + V, CORE = ['./', 'index.html', 'style.css?v=' + V, 'game.js?v=' + V, 'engine.js?v=' + V];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('siu-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put('index.html', k)); } return r; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.open(C).then(async c => { const h = await c.match(e.request); if (h) return h; const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; }));
});
