/* Uchi OS 2.0.1 — network-first service worker
   Always prefer the latest GitHub Pages files while online.
   Keep a cache only as an offline fallback.
*/
const UCHI_CACHE = "uchi-os-shell-v2.0.1-beta-app-options1";

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key.startsWith("uchi-os-shell-") && key !== UCHI_CACHE)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const appPath = new URL("./", self.registration.scope).pathname;
  if (!url.pathname.startsWith(appPath)) return;

  event.respondWith((async () => {
    const cache = await caches.open(UCHI_CACHE);

    try {
      const fresh = await fetch(request, { cache: "no-store" });
      if (fresh && (fresh.ok || fresh.type === "opaque")) {
        await cache.put(request, fresh.clone()).catch(() => {});
      }
      return fresh;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") {
        const fallback = await cache.match(new URL("./", self.registration.scope).href);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
