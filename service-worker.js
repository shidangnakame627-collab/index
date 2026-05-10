const CACHE_NAME = "rikujou-cache-v1";

const urlsToCache = [
    "./",
    "rikujou_record_book.html",
    "rikujou_record_book.css",
    "rikujou_record_book.js",
    "manifest.json"
];

self.addEventListener("install", event => {

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(urlsToCache))
    );
});

self.addEventListener("fetch", event => {

    event.respondWith(
        caches.match(event.request)
            .then(response => {
                return response || fetch(event.request);
            })
    );
});
