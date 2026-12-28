import type { GenerateContentResponse } from "@google/genai";
export type Citation = { title: string; uri: string };
export const marker = "\n[CHAT_SOURCES]";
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
) {
  const meta = response.candidates?.[0]?.groundingMetadata;
  for (const chunk of meta?.groundingChunks ?? []) {
    const title = chunk.web?.title,
      uri = chunk.web?.uri;
    if (title && uri && trusted({ title, uri })) refs.set(uri, { title, uri });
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
