const CACHE_NAME = 'feb-unsap-exam-v2';

self.addEventListener('install', (event) => {
    self.skipWaiting(); // Force activate immediately
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll([
                '/',
                '/index.html',
                '/manifest.json'
            ]);
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim()) // Take control of all pages immediately
    );
});

self.addEventListener('fetch', (event) => {
    // Hanya proses method GET
    if (event.request.method !== 'GET') {
        return;
    }

    const url = new URL(event.request.url);
    
    // Hanya proses request ke domain yang sama (hindari intercept Firebase API)
    if (url.origin !== self.location.origin) {
        return;
    }

    // Bypass caching for admin panel requests
    if (url.pathname.includes('/admin') || url.pathname.includes('admin') || url.port === '5174') {
        return; // Let browser load directly from network
    }
    
    // Use Network First strategy
    event.respondWith(
        fetch(event.request).then((response) => {
            // Update cache dynamically
            if (response && response.status === 200) {
                const responseToCache = response.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseToCache);
                });
            }
            return response;
        }).catch(() => {
            return caches.match(event.request);
        })
    );
});
