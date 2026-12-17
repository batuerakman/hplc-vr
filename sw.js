// Increment the version whenever the page or any bundled asset changes.
const prefix = 'hplc-vr-';
const version = prefix + 'v1';
const root = self.registration.scope;
const page = root + 'index.html';
const files = [
  page,
  ...['three.min.js', 'OrbitControls.js', 'RoundedBoxGeometry.js',
      'RoomEnvironment.js', 'archivo.woff2', 'archivo-ext.woff2']
    .map(name => root + 'vendor/' + name)
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(files.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data !== 'check-cache') return;
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    const saved = new Set((await cache.keys()).map(request => request.url));
    event.ports[0].postMessage(files.every(url => saved.has(url)));
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const key = url.href === root || url.href === root.slice(0, -1) ? page : url.href;
  if (!files.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const cached = await cache.match(key);
    if (cached) return cached;
    const response = await fetch(key);
    if (response.ok) await cache.put(key, response.clone());
    return response;
  })());
});
