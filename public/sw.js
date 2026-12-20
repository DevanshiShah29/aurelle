// Minimal service worker to make Aurelle installable on Android/Chrome.
// It performs no caching: requests pass straight through to the network, so
// it never serves stale assets. Its only purpose is to satisfy the
// "service worker with a fetch handler" installability requirement while the
// manifest + icons drive the home-screen icon and standalone display.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(fetch(event.request))
})
