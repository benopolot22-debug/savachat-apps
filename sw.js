/* SAVAchat service worker */
const SAVA_CACHE = 'savachat-shell-v2';
const SAVA_APP_FILES = ['./', './index.html', './manifest.json', './icon.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SAVA_CACHE)
      .then(cache => cache.addAll(SAVA_APP_FILES).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('savachat-') && key !== SAVA_CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        const copy = response.clone();
        caches.open(SAVA_CACHE).then(cache => cache.put('./index.html', copy));
        return response;
      }).catch(() => caches.match('./index.html').then(cached => cached || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request).then(response => {
        if (response && response.ok) {
          caches.open(SAVA_CACHE).then(cache => cache.put(request, response.clone()));
        }
        return response;
      });
      return cached || network.catch(() => cached);
    })
  );
});

self.addEventListener('push', event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { body: event.data ? event.data.text() : 'You have a new notification.' };
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || 'SAVAchat', {
      body: payload.body || payload.message || 'You have a new message.',
      icon: payload.icon || '/icon.png',
      badge: payload.badge || '/icon.png',
      tag: payload.tag || 'savachat-' + Date.now(),
      renotify: true,
      data: { url: payload.url || '/index.html' },
      vibrate: [180, 80, 180]
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const target = new URL(
    (event.notification.data && event.notification.data.url) || '/index.html',
    self.location.origin
  ).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of windows) {
      if ('focus' in client) {
        await client.focus();
        if ('navigate' in client) await client.navigate(target);
        return;
      }
    }

    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
