// Offline support: hashed assets cache-first, pages network-first with cache fallback.
const VERSION = 'tuloza-v5';
const ASSETS = `${VERSION}-assets`;
const PAGES = `${VERSION}-pages`;

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([caches.open(PAGES).then((c) => c.addAll(['/', '/search-index.json'])), keepHome()]).catch(() => {}));
  self.skipWaiting();
});
// The home page stands in for pages that were never opened, so its styles, fonts and scripts are kept from the start.
async function keepHome() {
  const cache = await caches.open(ASSETS);
  const done = new Set();
  const keep = async (path) => {
    if (done.has(path) || /\/(heic2any|jszip)/.test(path)) return; // large, and only for files
    done.add(path);
    const res = await fetch(path);
    if (!res.ok) return;
    await cache.put(path, res.clone());
    if (path.endsWith('.js')) await Promise.all([...(await res.text()).matchAll(/["'`]\.\/([\w.-]+\.js)["'`]/g)].map((m) => keep('/_astro/' + m[1])));
  };
  const html = await (await fetch('/')).text();
  await Promise.all((html.match(/\/_astro\/[\w.-]+\.(?:js|css|woff2)/g) || []).map(keep));
}
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => /^(tn|tuloza)-/.test(k) && !k.startsWith(VERSION)).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method === 'POST' && new URL(req.url).pathname === '/share/') {
    e.respondWith(receiveShare(req));
    return;
  }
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
        if (req.mode === 'navigate') return (url.pathname.startsWith('/hi/') && (await c.match('/hi/'))) || (await c.match('/')) || Response.error();
        return Response.error();
      }
    }),
  );
});

// Files shared from another app are kept on the device (IndexedDB) and picked up by the home page.
async function receiveShare(req) {
  try {
    const data = await req.formData();
    const shared = data.getAll('files').filter((f) => f instanceof File && f.size);
    const text = ['title', 'text', 'url'].map((k) => data.get(k)).filter(Boolean).join('\n');
    if (!shared.length && text) shared.push(new File([text], 'shared-text.txt', { type: 'text/plain' }));
    // Plain bytes, the form in which src/lib/storage.ts reads them.
    const files = await Promise.all(shared.map(async (f) => ({ name: f.name, type: f.type, lastModified: f.lastModified, data: await f.arrayBuffer() })));
    await new Promise((res, rej) => {
      const open = indexedDB.open('tn-handoff', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('files');
      open.onerror = () => rej(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction('files', 'readwrite');
        tx.objectStore('files').put({ files, at: Date.now() }, 'shared');
        tx.oncomplete = () => { open.result.close(); res(); };
        tx.onerror = () => rej(tx.error);
      };
    });
    return Response.redirect('/?shared=1', 303);
  } catch {
    return Response.redirect('/', 303);
  }
}
