"use client";
import { useState, useEffect } from "react";
type Prompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
export function usePWAInstall() {
  const [event, defer] = useState<Prompt | null>(null);
  const [installed, mark] = useState(false);
  const [ios, setIOS] = useState(false);
  const [visible, show] = useState(false);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const display = matchMedia("(display-mode: standalone)");
    const standalone = () =>
      display.matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone;
    const done = () => {
      mark(true);
      show(false);
      defer(null);
    };
    const sync = () => {
      if (standalone()) done();
    };
    const available = (e: Event) => {
      e.preventDefault();
      if (!standalone()) {
        mark(false);
        fail(false);
        defer(e as Prompt);
      }
    };
    window.addEventListener("beforeinstallprompt", available);
    window.addEventListener("appinstalled", done);
    display.addEventListener("change", sync);
    queueMicrotask(() => {
      sync();
      setIOS(
        /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
          (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
      );
    });
    return () => {
      window.removeEventListener("beforeinstallprompt", available);
      window.removeEventListener("appinstalled", done);
      display.removeEventListener("change", sync);
    };
  }, []);
  async function install() {
    if (!event || installed) return;
    defer(null);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === "accepted") mark(true);
      show(false);
    } catch {
      fail(true);
    }
  }
  return { installed, ios, visible, show, install, failed, available: !!event };
}
