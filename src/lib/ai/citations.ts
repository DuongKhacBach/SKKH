import type { GenerateContentResponse } from "@google/genai";
import { sources } from "../../data/publicSafety";

// For a failed search, verify the known article itself, never a user-supplied
// URL. A matching page title confirms availability, not freshness.
export async function verifyReference(reference: string, signal: AbortSignal) {
  const articles = [
    [sources.dcs[1], /treating decompression sickness/i],
    [sources.home[1], /pccc trong gia đình/i],
  ] as const;
  const entry = articles.find(([url]) => reference.includes(url));
  if (!entry) return false;
  const [url, title] = entry;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(2000)]),
      redirect: "error",
      cache: "no-store",
    });
    if (!res.ok || !res.body) return false;
    const reader = res.body.getReader();
    try {
      const decoder = new TextDecoder();
      let html = "";
      while (html.length < 65536) {
        const part = await reader.read();
        if (part.done) break;
        html += decoder.decode(part.value, { stream: true });
        const heading = html.match(/<title\b[^>]*>([^<]+)<\/title>/i);
        if (heading) return title.test(heading[1]);
      }
    } finally {
      void reader.cancel().catch(() => {});
    }
  } catch {
    // Degraded network. Keep an explicitly labelled static reference.
  }
  return false;
}
export type Citation = { title: string; uri: string; kind?: "web" };
export const marker = "\n[CHAT_SOURCES]";
export const shopPages = [
  "https://pcccgiapham.vn/san-pham/ao-phao-cuu-sinh-nguoi-lon-tre-em/",
  "https://sieuthiphongchaykt.com/san-pham/ao-phao-tu-thoi-model-j8/",
  "https://baohovietnam.com/san-pham/ao-phao-bom-hoi-l141-gon-nhe-duoi-05-kg-co-coi-phan-quang-giat-xi-lanh-de-cang",
];
const domains = [
  "tdisdi.com",
  "padi.com",
  "divessi.com",
  "daihocpccc.edu.vn",
  "bocongan.gov.vn",
  "moh.gov.vn",
  "dan.org",
  "osha.gov",
  "nfpa.org",
  "who.int",
  "heart.org",
  "redcross.org",
  "resus.org.uk",
  "nih.gov",
  "gov.vn",
  "edu.vn",
  "edu",
  "ac.uk",
  "ilcor.org",
  "erc.edu",
  "cdc.gov",
];
export function trusted(c: Citation) {
  try {
    const u = new URL(c.uri);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    if (
      c.kind === "web" &&
      u.origin === "https://vertexaisearch.cloud.google.com" &&
      u.pathname.startsWith("/grounding-api-redirect/")
    )
      return true;
    if (
      shopPages.includes(c.uri) ||
      (u.origin === "https://www.google.com" &&
        u.pathname === "/search" &&
        u.searchParams.has("q"))
    )
      return true;
    const host =
      u.hostname === "vertexaisearch.cloud.google.com" &&
      u.pathname.startsWith("/grounding-api-redirect/")
        ? c.title.trim().toLowerCase()
        : u.hostname;
    return domains.some((d) => host === d || host.endsWith("." + d));
  } catch {
    return false;
  }
}
export function collect(
  response: GenerateContentResponse,
  refs: Map<string, Citation>,
  broad = false,
) {
  const meta = response.candidates?.[0]?.groundingMetadata;
  for (const chunk of meta?.groundingChunks ?? []) {
    const title = chunk.web?.title,
      uri = chunk.web?.uri;
    if (!title || !uri) continue;
    if (trusted({ title, uri })) refs.set(uri, { title, uri });
    else if (
      broad &&
      uri.startsWith(
        "https://vertexaisearch.cloud.google.com/grounding-api-redirect/",
      )
    )
      refs.set(uri, { title, uri, kind: "web" });
  }
}
export function unpack(raw: string) {
  const [text, json] = raw.split(marker);
  let links: Citation[] = [];
  try {
    if (json) links = JSON.parse(json).filter(trusted);
  } catch {
    /* Wait for the complete frame. */
  }
  return { text, links };
}
