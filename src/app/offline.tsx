import { useState, useEffect } from "react";
import { Download } from "lucide-react";
type InstallEvent = Event & { prompt: () => Promise<void> };
export function useOffline() {
  const [status, setStatus] = useState("loading");
  const [install, setInstall] = useState<InstallEvent | null>(null);
  useEffect(() => {
    let ready = false,
      disposed = false;
    const update = () =>
      setStatus(!navigator.onLine ? "offline" : ready ? "ready" : "loading");
    const installed = () => setInstall(null);
    const available = (event: Event) => {
      event.preventDefault();
      if (!matchMedia("(display-mode: standalone)").matches)
        setInstall(event as InstallEvent);
    };
    queueMicrotask(update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    window.addEventListener("beforeinstallprompt", available);
    window.addEventListener("appinstalled", installed);
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => {
      if (!disposed && e.data === "cached") {
        ready = true;
        update();
      }
    };
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          if (disposed) return;
          const urls = performance
            .getEntriesByType("resource")
            .map((r) => r.name)
            .filter((url) =>
              url.startsWith(location.origin + "/_next/static/"),
            );
          reg.active?.postMessage(urls, [channel.port2]);
        })
        .catch(() => {});
    }
    return () => {
      disposed = true;
      channel.port1.close();
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("beforeinstallprompt", available);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  return (
    <div className="availability">
      {status !== "loading" && (
        <span role="status" className={status}>
          {status === "offline"
            ? "Đang hoạt động ngoại tuyến (Tra cứu & Flashcard)"
            : "Sẵn sàng dùng ngoại tuyến"}
        </span>
      )}
      {install && (
        <button
          onClick={() => {
            setInstall(null);
            void install.prompt().catch(() => {});
          }}
        >
          <Download />
          Cài về màn hình chính
        </button>
      )}
    </div>
  );
}
