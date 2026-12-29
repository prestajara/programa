const CACHE_NAME = 'prestajara-pwa-v8';
const urlsToCache = [
  '/programa/index.html',
  '/programa/manifest.json',
  '/programa/logo.png',
  '/programa/logo.png?v=2'
];

// Instalación: Guarda los archivos base frescos y evita cachear respuestas fallidas
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.all(
        urlsToCache.map(url =>
          fetch(new Request(url, { cache: 'reload' }))
            .then(response => {
              if (response && response.ok) {
                return cache.put(url, response);
              }
            })
            .catch(() => {})
        )
      );
    })
  );
});

// Activación: Limpia cachés viejos y toma control inmediato
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Sirve los archivos locales y respeta la velocidad
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // 1. Si la petición NO es de nuestro GitHub (ej. es de Google Apps Script), pasa libre a máxima velocidad
  if (!url.origin.includes(self.location.origin)) {
    return;
  }

  // 2. Si la petición incluye "?reload=", es el botón de rescate del celular. NO USES CACHÉ, fuerza la red.
  if (url.searchParams.has('reload')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // 3. Comportamiento normal PWA (sin cachear respuestas fallidas)
  event.respondWith(
    caches.match(event.request).then(response => {
      if (response) {
        return response;
      }
      return fetch(event.request);
    })
  );
});
