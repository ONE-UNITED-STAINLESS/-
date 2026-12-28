const CACHE_NAME = 'checkin-pwa-v11';

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            console.log('Clearing old PWA Cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  const reqUrl = new URL(event.request.url);
  const isApi = reqUrl.pathname.includes('/api') || reqUrl.pathname.includes('/checkin-api');
  if (isApi) return;

  const isHtmlOrNav = event.request.mode === 'navigate' ||
    reqUrl.pathname === '/' ||
    reqUrl.pathname.endsWith('.html') ||
    reqUrl.pathname.endsWith('sw.js');

  // Always bypass HTTP disk cache for HTML/navigation so updates show immediately
  const fetchPromise = isHtmlOrNav
    ? fetch(event.request.url, { cache: 'no-store' })
    : fetch(event.request);

  event.respondWith(
    fetchPromise
      .then(response => {
        if (response && response.status === 200 && !reqUrl.pathname.endsWith('sw.js')) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// ======================================================
// 🔔 Web Push Notification Event Handlers
// ======================================================
self.addEventListener('push', event => {
  let data = { title: 'ONE UNITED Check-in', body: 'มีการแจ้งเตือนใหม่ในระบบ', url: './' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body || 'มีการแจ้งเตือนใหม่ในระบบ',
    icon: './one123.png',
    badge: './one123.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || './' }
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'ONE UNITED Check-in', options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = event.notification.data ? event.notification.data.url : './';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return client.openWindow(targetUrl);
      }
    })
  );
});
