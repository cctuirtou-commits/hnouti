const CACHE = "hanouti-v1";

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.add(new Request("./", {cache: "reload"})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const path = new URL(e.request.url).pathname;
  if (e.request.mode !== "navigate") return;
  if (!path.endsWith("/") && !path.endsWith("/index.html")) return;

  const fresh = fetch(e.request).then(async r => {
    if (r.ok) {
      const copy = r.clone();
      const c = await caches.open(CACHE);
      await c.put("./", copy);
    }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));

  e.respondWith((async () => {
    const saved = await caches.match("./");
    if (!saved) return fresh;
    const wait = new Promise(ok => setTimeout(() => ok(saved), 3000));
    try {
      const r = await Promise.race([fresh, wait]);
      return r.ok ? r : saved;
    } catch (err) {
      return saved;
    }
  })());
});
