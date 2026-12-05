/* Us — service worker: offline app shell + push notifications */
const VERSION = "us-2026-12-05c";
const SHELL = [
    "./",
    "index.html",
    "style.css",
    "app.js",
    "config.js",
    "manifest.json",
    "icons/icon-192.png",
    "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
    e.waitUntil(
        caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (e) => {
    e.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Stale-while-revalidate for our own files and the Firebase SDK modules.
// Everything else (Firestore/Auth/Storage network calls, user media) goes straight to the network.
self.addEventListener("fetch", (e) => {
    const req = e.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;
    const sdk = url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/");
    if (!sameOrigin && !sdk) return;

    e.respondWith(
        caches.open(VERSION).then(async (cache) => {
            const cached = await cache.match(req, { ignoreSearch: false });
            const network = fetch(req)
                .then((res) => {
                    if (res && res.ok) cache.put(req, res.clone());
                    return res;
                })
                .catch(() => cached);
            if (cached) return cached;
            const res = await network;
            if (res) return res;
            if (req.mode === "navigate") return cache.match("index.html");
            return Response.error();
        })
    );
});

// ---- Push (Firebase Cloud Messaging, data-only messages) ----
self.addEventListener("push", (e) => {
    let payload = {};
    try {
        payload = e.data ? e.data.json() : {};
    } catch (_) {}
    const d = payload.data || payload.notification || payload || {};
    const title = d.title || "Us 💜";
    e.waitUntil(
        self.registration.showNotification(title, {
            body: d.body || "You have something new",
            icon: "icons/icon-192.png",
            badge: "icons/icon-192.png",
            tag: d.tag || "us",
            data: { url: d.url || "./" },
        })
    );
});

self.addEventListener("notificationclick", (e) => {
    e.notification.close();
    const target = (e.notification.data && e.notification.data.url) || "./";
    e.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
            for (const c of list) {
                if ("focus" in c) return c.focus();
            }
            return self.clients.openWindow(target);
        })
    );
});