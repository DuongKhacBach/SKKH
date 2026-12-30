export const choices = [
  { id: "flash", label: "Flash", title: "Gemini 3 Flash · Phản hồi nhanh" },
  {
    id: "helium",
    label: "Helium",
    title: "Gemini Helium · Phân tích chuyên sâu",
  },
  {
    id: "gemini4",
    label: "Gemini 4",
    title: "Gemini 4 Live · Chat qua bản chép lời",
  },
] as const;
export type ChatModel = (typeof choices)[number]["id"];
export function parseModel(value: unknown = "flash"): ChatModel {
  const match = choices.find((c) => c.id === value);
  if (!match) throw Error("Model không hợp lệ");
  return match.id;
}
// The console calls 3.1 Flash Live Preview "Gemini 3 Flash Live".
export const chains = {
  helium: [
    "gemini-helium",
    "gemini-3-flash-preview",
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.1-flash-live-preview",
    "gemini-4-live",
  ],
  flash: [
    "gemini-3-flash-preview",
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-helium",
    "gemini-3.1-flash-live-preview",
    "gemini-4-live",
  ],
  gemini4: [
    "gemini-4-live",
    "gemini-3-flash-preview",
    "gemini-3.5-flash-lite",
    "gemini-3.8-live-extended-thinking",
    "gemini-3.8-live",
    "gemini-helium",
  ],
} as const satisfies Record<ChatModel, readonly string[]>;
export const speechChains = {
  transcribe: ["gemini-transcribe-live-1", "gemini-3.5-transcribe-live"],
  translate: ["gemini-4-live-translate", "gemini-3.5-live-translate-preview"],
} as const;
export type SpeechMode = keyof typeof speechChains;
export function modelLabel(id: string) {
  return id
    .replace(/-preview$/, "")
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
