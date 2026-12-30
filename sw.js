// Service Worker de GESOTEC.
// - /api/* : siempre red, nunca se cachea (datos frescos, auth, JWT).
// - HTML/CSS/JS : network-first con fallback a caché (funciona si el
//   server está despierto; si está dormido u offline, sirve el shell).
// - /images/ : cache-first (los assets no cambian entre versiones).
// IMPORTANTE: bump CACHE_VERSION en cada deploy que cambie archivos
// estáticos, si no el navegador puede servir versiones viejas.

const CACHE_VERSION = 'gesotec-v11';

const PRECACHE = [
    '/',
    '/index.html',
    '/css/login.css',
    '/css/layout.css',
    '/css/responsive.css',
    '/js/authFetch.js',
    '/js/responsive.js',
    '/js/cambiarPassword.js',
    '/images/icon_gesotec.png',
    '/images/icon-192.png',
    '/images/icon-512.png',
    '/manifest.webmanifest'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_VERSION)
            .then((cache) => cache.addAll(PRECACHE))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const { request } = e;
    const url = new URL(request.url);

    // Solo GET de nuestro origen
    if (request.method !== 'GET' || url.origin !== location.origin) return;

    // La API nunca pasa por caché
    if (url.pathname.startsWith('/api')) return;

    // Imágenes: cache-first
    if (url.pathname.startsWith('/images/')) {
        e.respondWith(
            caches.match(request).then((cached) => cached || fetch(request).then((res) => {
                if (res.ok) {
                    const clone = res.clone();
                    caches.open(CACHE_VERSION).then((c) => c.put(request, clone));
                }
                return res;
            }))
        );
        return;
    }

    // HTML/CSS/JS: network-first, caché como respaldo
    e.respondWith(
        fetch(request)
            .then((res) => {
                if (res.ok) {
                    const clone = res.clone();
                    caches.open(CACHE_VERSION).then((c) => c.put(request, clone));
                }
                return res;
            })
            .catch(() => caches.match(request).then((cached) => cached || caches.match('/index.html')))
    );
});
