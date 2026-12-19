import { AIProvider, AIAssistantDrawer } from "../components/AIAssistantDrawer";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { InstallAppPrompt } from "../components/InstallAppPrompt";
export const viewport = { themeColor: "#0B1120", viewportFit: "cover" };
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./style.css";
const sans = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  subsets: ["vietnamese", "latin"],
  variable: "--sans",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--mono" });
export const metadata = {
  title: "Tín hiệu lặn | PCCC & CNCH",
  applicationName: "Tín Hiệu Lặn",
  appleWebApp: {
    capable: true,
    title: "Tín Hiệu Lặn",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png?v=white", sizes: "180x180" }],
    icon: [
      { url: "/icons/icon-192x192.png?v=white", sizes: "192x192" },
      { url: "/icons/icon-512x512.png?v=white", sizes: "512x512" },
    ],
  },
  manifest: "/manifest.json",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={sans.variable + " " + mono.variable}>
      <body>
        <AIProvider>
          <div className="webPane">{children}</div>
          <MobileBottomNav />
          <AIAssistantDrawer />
          <InstallAppPrompt />
        </AIProvider>
      </body>
    </html>
  );
}
