// Lightweight PWA service worker for standalone installability.
// Intentionally avoids caching dynamic HTML/API routes so updates load immediately.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
