// Service Worker за офлайн функционалност
const CACHE_NAME = 'hospital-monitoring-v1';
const urlsToCache = [
    './',
    './index.html',
    './login.html',
    './dashboard.html',
    './styles.css',
    './login.css',
    './auth.js',
    './login.js',
    './app.js',
    './manifest.json'
];

// Инсталиране
self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function(cache) {
                return cache.addAll(urlsToCache);
            })
    );
});

// Активиране
self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(cacheNames) {
            return Promise.all(
                cacheNames.map(function(cacheName) {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});

// Fetch - използване на кеш
self.addEventListener('fetch', function(event) {
    event.respondWith(
        caches.match(event.request)
            .then(function(response) {
                // Връщане на кеширан отговор или fetch от мрежата
                return response || fetch(event.request);
            })
    );
});

