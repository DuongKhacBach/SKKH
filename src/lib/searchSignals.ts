import Fuse from "fuse.js";
import raw from "../data/signals.json" with { type: "json" };
import type { DivingSignal } from "../types/signal";
const data = raw as DivingSignal[];
const normalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .replace(/\s+/g, " ");
const index = new Fuse(
  data.map((s) => ({
    id: s.id,
    name: normalize(s.name),
    subGroup: normalize(s.subGroup),
    meaning: normalize(s.meaning),
    keywords: s.keywords.map(normalize),
  })),
  {
    keys: ["id", "name", "subGroup", "meaning", "keywords"],
    threshold: 0.22,
    ignoreLocation: true,
  },
);
export function searchSignals(query: string) {
  const q = query.trim();
  if (!q) return data;
  if (/^[a-z]$/i.test(q))
    return data.filter((s) => s.group === q.toUpperCase());
  const code = q.match(/^([a-z])\s*(\d+)$/i);
  if (code) {
    if (code[2].length > 2) return [];
    const id = code[1].toUpperCase() + code[2].padStart(2, "0");
    return data.filter((s) => s.id === id);
  }
  return q.length < 2
    ? []
    : index.search(normalize(q)).map((hit) => data[hit.refIndex]);
}
