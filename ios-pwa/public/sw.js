const CACHE_NAME = 'feb-unsap-exam-v1';

self.addEventListener('install', (event) => {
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

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    // Bypass caching for admin panel requests
    if (url.pathname.includes('/admin') || url.pathname.includes('admin') || url.port === '5174') {
        return; // Let browser load directly from network
    }
    event.respondWith(
        caches.match(event.request).then((response) => {
            return response || fetch(event.request);
        })
    );
});
