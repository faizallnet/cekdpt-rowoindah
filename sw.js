/**
 * Service Worker Ringan (Network-First) — Portal Warga Desa Rowoindah (rowoindah.my.id)
 * - Mengaktifkan fitur Install Aplikasi (WebAPK) di Android/Chrome
 * - Selalu mengambil versi terbaru dari server (auto-update langsung, tidak mengunci versi lama)
 * - Pre-cache catur.html agar warga tetap bisa main Catur Pos Kamling walau HP sedang offline
 * - Tidak pernah mencegat atau meng-cache API Apps Script, cuaca, maupun request POST Jarwo
 */
const CACHE_NAME = 'rowoindah-portal-v2';
const OFFLINE_ASSETS = ['/', '/index.html', '/catur.html', '/logo.png', '/manifest.json'];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(OFFLINE_ASSETS).catch(function () {});
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  // Hanya tangani GET ke domain portal sendiri; biarkan POST & semua API eksternal lewat langsung
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-First: selalu ambil versi terbaru dari server, pakai cache HANYA jika HP sedang offline
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(function (networkResp) {
        if (networkResp && networkResp.status === 200 && networkResp.type === 'basic') {
          const copy = networkResp.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy).catch(function () {});
          });
        }
        return networkResp;
      })
      .catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('/index.html');
        });
      })
  );
});
