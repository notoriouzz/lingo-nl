// Offline spelen. ?v=<commit> komt mee uit app.js, dus elke deploy krijgt een eigen, complete cache.
const V = new URL(self.location).search;
const PREFIX = 'lingo-nl-'; // github.io wordt gedeeld met andere projecten: alleen eigen caches opruimen
const CACHE = PREFIX + V, FONTS = PREFIX + 'fonts';
const ASSETS = ['icons/logo.svg', 'css/style.css', 'js/app.js', 'js/logic.js', 'js/audio.js', 'words/5.json', 'words/6.json', 'words/7.json'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // 'reload': niet de index.html van vóór deze deploy uit de browsercache pakken
  await cache.addAll([new Request('./', { cache: 'reload' }), ...ASSETS.map((a) => (a.startsWith('icons/') ? a : a + V))]);
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE && k !== FONTS) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(async () => (await caches.match('./')) ?? Response.error()));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(fromFonts(request));
  } else if (url.origin === self.location.origin) {
    e.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
  }
});

async function fromFonts(request) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') await cache.put(request, res.clone());
  return res;
}
