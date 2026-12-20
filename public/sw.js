// Service Worker mínimo para habilitar instalación PWA en iOS, macOS y navegadores
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
