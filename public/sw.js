const version = "lan-2026-v5";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(version);
      const r = await fetch("/signals.json", { cache: "reload" });
      const signals = await r.clone().json();
      await c.put("/signals.json", r);
      await c.addAll([
        "/",
        "/manifest.json",

        "/icon192.png",
        "/icon512.png",
        ...new Set(signals.map((s) => s.imageUrl)),
      ]);
      await c.add("/images/hero-divers.webp").catch(() => {});
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) =>
  e.waitUntil(caches.open(version).then((c) => c.addAll([...new Set(e.data)]))),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    e.request.method !== "GET" ||
    u.pathname.startsWith("/api/")
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(version);
      if (e.request.mode === "navigate") {
        try {
          const res = await fetch(e.request);
          if (res.ok) await c.put("/", res.clone());
          return res;
        } catch {
          return c.match("/");
        }
      }
      return (await c.match(e.request)) || fetch(e.request);
    })(),
  );
});
