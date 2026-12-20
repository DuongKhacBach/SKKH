"use client";
import type { DivingSignal } from "../types/signal";
import { AIProvider, AIAssistantDrawer } from "./AIAssistantDrawer";
import { MobileBottomNav } from "./MobileBottomNav";
import { InstallAppPrompt } from "./InstallAppPrompt";
export function Shell({
  children,
  data,
}: {
  children: React.ReactNode;
  data: DivingSignal[];
}) {
  return (
    <AIProvider>
      <div className="webPane">{children}</div>
      <MobileBottomNav />
      <AIAssistantDrawer data={data} />
      <InstallAppPrompt />
    </AIProvider>
  );
}
