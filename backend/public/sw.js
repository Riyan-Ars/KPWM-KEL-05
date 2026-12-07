const CACHE_NAME = 'fireguard-pwa-v3';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Pass through all requests directly to network so HTML and hashed JS bundles never mismatch.
  // Keeping a fetch listener preserves PWA installability without stale-cache black screens.
  return;
});
