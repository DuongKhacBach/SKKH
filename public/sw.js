const version = "lan-2026-v11";
async function syncSignals(c) {
  const manifest = await fetch("/manifest.webmanifest", { cache: "no-store" });
  if (manifest.ok) {
    await c.put("/manifest.webmanifest", manifest.clone());
    const { icons } = await manifest.json();
    await Promise.allSettled(
      [...new Set(icons.map((x) => x.src))].map(async (src) => {
        if (!(await c.match(src))) await c.add(src);
      }),
    );
  }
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
      await c.addAll(["/", "/manifest.webmanifest"]);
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
        /\.(webp|png)$/.test(u.pathname)
      ) &&
      !(
        u.hostname.endsWith(".public.blob.vercel-storage.com") &&
        /^\/cms\/(images|branding)\//.test(u.pathname)
      )) ||
    e.request.method !== "GET" ||
    u.pathname.startsWith("/admin") ||
    u.pathname.startsWith("/api/")
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(version);
      if (
        u.pathname === "/manifest.webmanifest" ||
        u.pathname === "/signals.json"
      )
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
