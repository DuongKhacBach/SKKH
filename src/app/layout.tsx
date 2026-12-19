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
  manifest: "/manifest.json",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={sans.variable + " " + mono.variable}>
      <body>{children}</body>
    </html>
  );
}
