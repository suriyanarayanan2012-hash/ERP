const CACHE_NAME = 'sahara-erp-pwa-v32';
const CORE_SHELL_ASSETS = [
    '/login.html',
    '/index.html',
    '/assets/img/favicon/android-chrome-192x192.png?v=20261225_1',
    '/assets/img/favicon/android-chrome-512x512.png?v=20261225_1',
    '/assets/img/favicon/apple-touch-icon.png?v=20261225_1',
    '/assets/img/favicon/favicon.ico?v=20261225_1',
    '/tables/vehicle-tables.html',
    '/tables/customer-tables.html',
    '/tables/lead-tables.html',
    '/tables/sale-tables.html',
    '/css/volt.css',
    '/css/erp-custom.css',
    '/css/core/base.css?v=20261223_21',
    '/css/core/shell.css?v=20261223_21',
    '/css/core/print-vault.css?v=20261223_21',
    '/css/core/rtl.css?v=20261223_21',
    '/css/core/mobile.css?v=20261223_21',
    '/assets/css/modules/sale-split-view.css',
    '/assets/js/erp-i18n.js',
    '/assets/js/erp-api.js',
    '/assets/js/erp-auth.js',
    '/assets/js/erp-core.js',
    '/assets/js/components/erp-shell-loader.js?v=20261225_1'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => Promise.all(
            CORE_SHELL_ASSETS.map((url) => cache.add(url).catch(() => {}))
        ))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(
            keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        ))
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith('/api/')) return;
    if (url.pathname.endsWith('/version.json') || url.pathname === '/version.json' || url.pathname.endsWith('/sw.js')) return;

    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.status === 200) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy).catch(() => {}));
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});

self.addEventListener('push', (event) => {
    let payload = {};
    try {
        payload = event.data ? event.data.json() : {};
    } catch (e) {
        payload = { title: 'Sahara Motors ERP', body: event.data ? event.data.text() : 'New notification available.' };
    }
    const title = payload.title || 'Sahara Motors ERP';
    const options = {
        body: payload.body || 'You have a new ERP update.',
        icon: '/assets/img/favicon/android-chrome-192x192.png?v=20261225_1',
        badge: '/assets/img/favicon/favicon-32x32.png',
        tag: payload.tag || ('sahara-push-' + Date.now()),
        renotify: true,
        data: { url: payload.url || '/notification.html' }
    };
    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const rawUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : '/notification.html';
    const targetUrl = new URL(rawUrl, self.location.origin).href;

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
            for (let i = 0; i < windowClients.length; i++) {
                const client = windowClients[i];
                if (client.url && client.url.startsWith(self.location.origin)) {
                    if (typeof client.navigate === 'function' && client.url !== targetUrl) {
                        return client.navigate(targetUrl).then((c) => (c && typeof c.focus === 'function') ? c.focus() : null);
                    }
                    if (typeof client.focus === 'function') {
                        return client.focus();
                    }
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});
