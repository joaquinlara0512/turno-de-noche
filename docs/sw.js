/* Red primero para el juego y los casos; caché primero para dibujos y letras. Permite jugar sin conexión. */
const CACHE = 'turno-v3';
const BASE = ['./', 'estilo.css', 'app.js', 'motor.js', 'gemini.js', 'manifest.webmanifest', 'casos/indice.json', 'casos/guardia.json', 'img/icono-frontis-192.png',
  'fuentes/baloo.woff2', 'fuentes/barlow500.woff2', 'fuentes/barlow600.woff2', 'fuentes/barlow700.woff2',
  ...['hero', 'exi', 'esc', 'apr', 'exa', 'urg', 'piz', 'enf', 'mexi', 'mapr', 'mexa', 'box'].map((x) => `img/${x}.jpg`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('turno-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const guarda = (req, res) => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then((k) => k.put(req, c)); } return res; };
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(img|fuentes)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => guarda(e.request, x))));
  else e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((x) => guarda(e.request, x)).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
