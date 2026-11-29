/**
 * Service Worker MetaTube — кэш приложения для offline-работы.
 *
 * App-shell: страницы и статика кэшируются (cache-first),
 * /api/ остаётся в сети (поиск и потоки требуют соединения).
 */
const CACHE_VERSION = 'metatube-v1';
const SHELL_URLS = ['./', './index.html', './manifest.webmanifest', './favicon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Потоки и API всегда через сеть
  if (url.pathname.startsWith('/api/')) return;

  if (event.request.method !== 'GET') return;

  // Navigation: network-first, fallback на index.html из кэша (SPA)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy));
          return resp;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  // Статика: cache-first, потом сеть (и кэшируем)
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ||
        fetch(event.request).then((resp) => {
          const copy = resp.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
          return resp;
        }),
    ),
  );
});
