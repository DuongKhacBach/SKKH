import { brandText } from "../types/siteConfig";
import type { MetadataRoute } from "next";
import { site } from "../lib/site";
export const dynamic = "force-dynamic";
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const name = brandText((await site()).footer);
  const { logoUrl, icon192, maskable } = (await site()).branding;
  return {
    name: name + " — PCCC & CNCH",
    short_name: name,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#033485",
    theme_color: "#033485",
    lang: "vi",
    icons: [
      { src: icon192 || logoUrl, sizes: "192x192", purpose: "any" },
      { src: logoUrl, sizes: "512x512", purpose: "any" },
      { src: maskable || logoUrl, sizes: "512x512", purpose: "maskable" },
    ],
  };
}
