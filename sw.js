/* Cache only the published application. No documents, API replies or other projects. */
const CACHE_VERSION = 'cf58e0d2cc77f243';
const PREFIX = 'clearcue:' + self.registration.scope + ':';
const CACHE = PREFIX + CACHE_VERSION;
const ASSETS = [
  'index.html', 'manifest.webmanifest',
  'public/logo.svg', 'public/flight.svg',
  'public/icons/icon-192.png', 'public/icons/icon-512.png',
  'public/icons/maskable-512.png', 'public/icons/apple-touch-icon.png',
  'public/style.css', 'public/compare.css', 'public/install.css',
  'public/reading.css', 'public/camera.css',
  'public/app.js', 'public/theme.js', 'public/offline.js',
  'public/reading.js', 'public/camera.js', 'public/install.js', 'public/scanner.js',
  'public/vendor/pdf.min.mjs', 'public/vendor/pdf.worker.min.mjs',
  'public/vendor/tesseract.min.js', 'public/vendor/worker.min.js',
  'public/vendor/tesseract-core-lstm.wasm.js', 'public/vendor/eng.traineddata.gz'
];
const urls = new Set(ASSETS.map(asset => new URL(asset, self.registration.scope).href));
const home = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  // An incomplete download must never replace the working version.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const requests = Array.from(urls, url => new Request(url, {cache: 'reload', credentials: 'omit'}));
    await cache.addAll(requests);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') url.search = '';
  const asset = url.href === self.registration.scope ? home : url.href;
  if (!urls.has(asset)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(asset);
    if (saved) return saved;
    const response = await fetch(asset, {credentials: 'omit'});
    if (response.ok) {
      try { await cache.put(asset, response.clone()); } catch { /* May be out of storage. */ }
    }
    return response;
  })());
});
