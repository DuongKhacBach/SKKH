import type { MetadataRoute } from "next";
import { site } from "../lib/site";
export const dynamic = "force-dynamic";
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { logoUrl, icon192 } = (await site()).branding;
  return {
    name: "Tín Hiệu Lặn — PCCC & CNCH",
    short_name: "Tín Hiệu Lặn",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B1120",
    theme_color: "#0B1120",
    lang: "vi",
    icons: [
      { src: icon192 || logoUrl, sizes: "192x192", purpose: "any" },
      { src: logoUrl, sizes: "512x512", purpose: "any" },
      { src: logoUrl, sizes: "512x512", purpose: "maskable" },
    ],
  };
}
