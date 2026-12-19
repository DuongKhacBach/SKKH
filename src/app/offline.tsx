import { useState, useEffect } from "react";
import { Download } from "lucide-react";
import { useAIModal } from "../components/AIAssistantDrawer";
export function useOffline() {
  const [status, setStatus] = useState("loading");
  const { pwa } = useAIModal();
  useEffect(() => {
    let ready = false,
      disposed = false;
    const update = () =>
      setStatus(!navigator.onLine ? "offline" : ready ? "ready" : "loading");
    queueMicrotask(update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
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
      {!pwa.installed && (
        <button onClick={() => pwa.show(true)}>
          <Download />
          Cài đặt App
        </button>
      )}
    </div>
  );
}
