// Ters Yerçekimi çevrimdışı önbelleği. Yalnızca oyunun kendi klasörünü (ve Rubik fontunu) kapsar.
// Sayfa: önce ağ, olmazsa önbellek. Diğer dosyalar: önbellekten hemen ver, arkada tazele.
const CACHE = 'ty-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ty-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const font = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com';
  if (!font && !request.url.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match(self.registration.scope))),
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(request).then((hit) => {
      const fresh = fetch(request)
        .then((response) => {
          if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
          return response;
        })
        .catch(() => hit);
      return hit || fresh;
    })),
  );
});
