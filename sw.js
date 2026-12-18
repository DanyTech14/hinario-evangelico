/* Service worker — offline-first precache for the Hinário Evangélico PWA.
   Bump VERSION whenever any precached asset changes so clients pick up the update. */
const VERSION = 'hinario-v14';
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/fonts.css',
  'css/styles.css',
  'js/core.js',
  'js/app.js',
  'js/home.js',
  'js/hymn.js',
  'js/temas.js',
  'js/liturgia.js',
  'js/analytics.js',
  'data/hinos.json',
  'data/liturgia.json',
  'fonts/cormorant-normal-latin.woff2',
  'fonts/cormorant-normal-latin-ext.woff2',
  'fonts/cormorant-italic-latin.woff2',
  'fonts/cormorant-italic-latin-ext.woff2',
  'fonts/karla-normal-latin.woff2',
  'fonts/karla-normal-latin-ext.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/favicon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => {
        // the very first install has no active worker to wait for; skipWaiting keeps it simple either way
        if (!self.registration.active) return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/painel')) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch((err) => {
          if (req.mode === 'navigate') return caches.match('index.html').then((r) => r || caches.match('./'));
          throw err;
        });
    })
  );
});
