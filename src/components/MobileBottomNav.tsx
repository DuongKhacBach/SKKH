"use client";
import {
  Home,
  Search,
  Sparkles,
  Layers,
  Download,
  BookOpen,
} from "lucide-react";
import { useAIModal } from "./AIAssistantDrawer";
export function MobileBottomNav() {
  const { tab, navigate, show, pwa } = useAIModal();
  return (
    <div
      className="bottomNav md:hidden"
      role="navigation"
      aria-label="Điều hướng di động"
    >
      {[
        Home,
        Search,
        Sparkles,
        Layers,
        pwa.installed ? BookOpen : Download,
      ].map((Icon, i) => {
        const dest = [-1, 0, 2, 1, 3][i];
        const install = i === 4 && !pwa.installed;
        return (
          <button
            key={i}
            aria-current={!install && tab === dest ? "page" : undefined}
            className={i === 2 ? "fab" : ""}
            onClick={() => {
              if (install) pwa.show(true);
              else if (i === 2) show(true);
              else navigate.current(dest);
            }}
          >
            <span>
              <Icon />
            </span>
            {
              [
                "Trang chủ",
                "Tra cứu",
                "Hỏi AI",
                "Luyện tập",
                install ? "Cài App" : "Quy ước",
              ][i]
            }
          </button>
        );
      })}
    </div>
  );
}
