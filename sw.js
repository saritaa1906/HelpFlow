
const CACHE = 'helpflow-static-v8';

const STATIC_ASSETS = [
  './',
  './index.html',
  './offline.html',
  './styles.css?v=5',
  './manifest.webmanifest',
  './icons/helpflow-icon.svg',
  './icons/helpflow-maskable.svg',
  './config.js',
  './api.js',
  './data.js',
  './services.js',
  './app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) =>
              key.startsWith('helpflow-') &&
              key !== CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match('./index.html')
          .then((appShell) =>
            appShell || caches.match('./offline.html')
          )
      )
    );

    return;
  }

  const isStatic = STATIC_ASSETS.some(
    (asset) =>
      url.pathname ===
      `/${asset.replace('./', '').split('?')[0]}`
  );

  if (!isStatic) return;

  event.respondWith(
    fetch(request)
      .then(async (response) => {

        if (response.ok) {
          const cache = await caches.open(CACHE);

          await cache.put(request, response.clone());
        }

        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);

        return cached || Response.error();
      })
  );
});
