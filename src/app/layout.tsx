import { brandText } from "../types/siteConfig";
import type { Metadata } from "next";
import { site, origin } from "../lib/site";
import { BrandProvider } from "../components/BrandLogo";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./style.css";
export const viewport = { themeColor: "#0B1120", viewportFit: "cover" };
const sans = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  subsets: ["vietnamese", "latin"],
  variable: "--sans",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--mono" });
export async function generateMetadata(): Promise<Metadata> {
  const name = brandText((await site()).footer);
  const { logoUrl, logoAlt, apple } = (await site()).branding;
  const title = name + " | PCCC & CNCH";
  return {
    title,
    metadataBase: new URL(origin),
    applicationName: name,
    appleWebApp: {
      capable: true,
      title: name,
      statusBarStyle: "black-translucent",
    },
    icons: { icon: logoUrl, shortcut: logoUrl, apple: apple || logoUrl },
    openGraph: { title, url: origin, images: [{ url: logoUrl, alt: logoAlt }] },
    twitter: { card: "summary", title, images: [logoUrl] },
    manifest: "/manifest.webmanifest",
  };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={sans.variable + " " + mono.variable}>
      <body>
        <BrandProvider
          name={brandText((await site()).footer)}
          value={(await site()).branding}
        >
          {children}
        </BrandProvider>
      </body>
    </html>
  );
}
