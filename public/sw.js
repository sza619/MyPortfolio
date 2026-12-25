// Lets the installed site open without a connection. Pages come from the network first, so an update is never held back.
const CACHE = 'site-1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const fromNetwork = async (req, key) => {
  const cache = await caches.open(CACHE);
  try {
    const r = await fetch(req);
    if (r.status === 200) await cache.put(key, r.clone());
    return r;
  } catch (err) {
    const saved = await cache.match(key);
    if (saved) return saved;
    throw err;
  }
};

self.addEventListener('fetch', (e) => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate' && url.pathname === '/') e.respondWith(fromNetwork(req, '/'));
  // these file names change whenever their contents do, so a saved copy is always right
  else if (url.pathname.startsWith('/_next/static/')) e.respondWith(caches.match(req).then((r) => r || fromNetwork(req, req)));
});

// The page sends the files it is using: save the missing ones and drop those left from older versions.
self.addEventListener('message', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), want = new Set(e.data);
  const have = new Set((await cache.keys()).map((r) => r.url));
  await Promise.all([...want].filter((u) => !have.has(u)).map((u) => cache.add(u).catch(() => {})));
  await Promise.all([...have].filter((u) => !want.has(u) && u.includes('/_next/static/')).map((u) => cache.delete(u)));
})()));
