// Pages come from the network first, with the last good copy as a fallback.
// Sounds, photos and built files never change under the same name, so they are
// kept after the first visit and work offline.
const CACHE = "music-lab-v5";
const KEEP = /^\/(samples|photos|textures|_next\/static)\//;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

async function store(request, response) {
  if (response.ok && response.status === 200) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("range")) return;
  if (KEEP.test(url.pathname)) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((r) => store(request, r))));
    return;
  }
  event.respondWith(
    fetch(request)
      .then((r) => store(request, r))
      .catch(() => caches.match(request).then((hit) => hit || Response.error()))
  );
});
