"use client";
import { usePathname } from "next/navigation";
import { AIProvider, AIAssistantDrawer } from "./AIAssistantDrawer";
import { MobileBottomNav } from "./MobileBottomNav";
import { InstallAppPrompt } from "./InstallAppPrompt";
export function Shell({ children }: { children: React.ReactNode }) {
  if (usePathname() === "/admin")
    return <div className="shell min-h-screen">{children}</div>;
  return (
    <AIProvider>
      <div className="webPane">{children}</div>
      <MobileBottomNav />
      <AIAssistantDrawer />
      <InstallAppPrompt />
    </AIProvider>
  );
}
