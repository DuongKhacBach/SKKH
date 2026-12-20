const version = "lan-2026-v10";
async function syncSignals(c) {
  const r = await fetch("/signals.json", { cache: "no-store" });
  if (!r.ok) throw Error("signals unavailable");
  const signals = await r.clone().json();
  const images = [...new Set(signals.map((s) => s.imageUrl))];
  const missing = (
    await Promise.all(
      images.map(async (url) => ((await c.match(url)) ? null : url)),
    )
  ).filter(Boolean);
  if (missing.length) await c.addAll(missing);
  await c.put("/signals.json", r);
}
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(version);
      await syncSignals(c);
      await c.addAll([
        "/",
        "/manifest.json",

        "/icons/icon-192x192.png?v=white",
        "/icons/icon-512x512.png?v=white",
        "/icons/apple-touch-icon.png?v=white",
        "/icons/maskable-icon-512x512.png?v=white",
        "/icon.svg",
      ]);
      await c.add("/images/hero-divers.webp").catch(() => {});
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await syncSignals(cache);
      const urls = [...new Set(e.data)].filter((url) =>
        url.startsWith(self.location.origin + "/_next/static/"),
      );
      if (!urls.length) return;
      const missing = (
        await Promise.all(
          urls.map(async (url) => ((await cache.match(url)) ? null : url)),
        )
      ).filter(Boolean);
      if (missing.length) await cache.addAll(missing);
      e.ports[0]?.postMessage("cached");
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    (u.origin !== location.origin &&
      !(
        u.hostname === "raw.githubusercontent.com" &&
        u.pathname.startsWith("/DuongKhacBach/SKKH/") &&
        u.pathname.endsWith(".webp")
      ) &&
      !(
        u.hostname.endsWith(".public.blob.vercel-storage.com") &&
        u.pathname.startsWith("/cms/images/")
      )) ||
    e.request.method !== "GET" ||
    u.pathname.startsWith("/admin") ||
    u.pathname.startsWith("/api/")
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(version);
      if (u.pathname === "/signals.json")
        return fetch(e.request).catch(() => c.match("/signals.json"));
      if (e.request.mode === "navigate") {
        try {
          const res = await fetch(e.request);
          if (res.ok && u.pathname === "/") await c.put("/", res.clone());
          return res;
        } catch {
          return c.match("/");
        }
      }
      return (await c.match(e.request)) || fetch(e.request);
    })(),
  );
});
