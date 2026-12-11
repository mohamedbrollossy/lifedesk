'use strict';
var CACHE = 'lifedesk-1796964530';
var FILES = ['index.html', 'style.css', 'core.js', 'views.js', 'views2.js', 'views3.js', 'sync.js', 'forms.js', 'cats.js', 'boot.js', 'inter-var.woff2'];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
    var url = new URL(e.request.url);
    if (url.origin !== location.origin || e.request.method !== 'GET') return;
    if (e.request.mode === 'navigate') {
        /* always try the live copy first so a new version arrives, fall back to the saved one */
        e.respondWith(fetch(e.request).then(function (res) {
            if (res && res.ok) caches.open(CACHE).then(function (c) { c.put('index.html', res.clone()); });
            return res;
        }).catch(function () {
            return caches.match('index.html');
        }));
        return;
    }
    /* fresh copy when the network answers, the saved one when it does not */
    e.respondWith(fetch(e.request).then(function (res) {
        if (res && res.ok) caches.open(CACHE).then(function (c) { c.put(e.request, res.clone()); });
        return res;
    }).catch(function () {
        return caches.match(e.request, { ignoreSearch: true });
    }));
});
