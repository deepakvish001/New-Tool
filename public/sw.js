// Offline support: hashed assets cache-first, pages network-first with cache fallback.
const VERSION = 'tuloza-v2';
const ASSETS = `${VERSION}-assets`;
const PAGES = `${VERSION}-pages`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(['/', '/search-index.json']).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => /^(tn|tuloza)-/.test(k) && !k.startsWith(VERSION)).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/_astro/') || url.pathname.match(/\.(woff2?|png|svg|ico|wasm)$/)) {
    e.respondWith(
      caches.open(ASSETS).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }
  e.respondWith(
    caches.open(PAGES).then(async (c) => {
      try {
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch {
        const hit = (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
        if (hit) return hit;
        if (req.mode === 'navigate') return (await c.match('/')) || Response.error();
        return Response.error();
      }
    }),
  );
});
