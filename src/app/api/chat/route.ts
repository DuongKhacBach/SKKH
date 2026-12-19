import { GoogleGenAI } from "@google/genai";
import { directAnswer, knowledgeBase } from "../../../data/knowledgeBase";
export const maxDuration = 30;
const headers = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "X-Content-Type-Options": "nosniff",
};
export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey)
    return Response.json(
      {
        error:
          "Máy chủ chưa cấu hình GEMINI_API_KEY. Vui lòng liên hệ quản trị viên.",
      },
      { status: 500 },
    );
  const contents = (await req.text()).trim();
  if (!contents || contents.length > 1200)
    return Response.json(
      { error: "Nhập câu hỏi từ 1 đến 1200 ký tự." },
      { status: 400 },
    );
  const answer = directAnswer(contents);
  if (answer) return new Response(answer, { headers });
  const ai = new GoogleGenAI({ apiKey });
  const models = new Set(
    [
      process.env.GEMINI_MODEL?.trim(),
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-2.5-flash",
      "gemini-2.0-flash",
    ].filter(Boolean),
  );
  const cancel = new AbortController();
  const signal = AbortSignal.any([
    req.signal,
    cancel.signal,
    AbortSignal.timeout(22000),
  ]);
  const enc = new TextEncoder();
  return new Response(
    new ReadableStream({
      cancel() {
        cancel.abort();
      },
      async start(ctrl) {
        let sent = false;
        try {
          for (const model of models) {
            if (!model || signal.aborted) break;
            const attempt = new AbortController();
            const timer = setTimeout(() => attempt.abort(), 7500);
            try {
              const stream = await ai.models.generateContentStream({
                model,
                contents,
                config: {
                  systemInstruction: knowledgeBase,
                  abortSignal: AbortSignal.any([signal, attempt.signal]),
                  httpOptions: { retryOptions: { attempts: 1 } },
                  temperature: 0.1,
                },
              });
              for await (const chunk of stream) {
                const text = chunk.text;
                if (text) {
                  clearTimeout(timer);
                  ctrl.enqueue(enc.encode(text));
                  sent = true;
                }
                if (
                  chunk.candidates?.[0]?.finishReason &&
                  chunk.candidates[0].finishReason !== "STOP"
                )
                  throw Error("Incomplete");
              }
              if (sent) return;
            } catch {
              if (sent || signal.aborted) break;
            } finally {
              clearTimeout(timer);
            }
          }
          if (!cancel.signal.aborted && !req.signal.aborted)
            ctrl.enqueue(
              enc.encode(
                "\n[CHAT_ERROR]" +
                  (sent
                    ? "Phản hồi bị gián đoạn. Không dùng phần trả lời chưa đầy đủ."
                    : signal.aborted
                      ? "Trợ lý phản hồi quá chậm."
                      : "Không nhận được phản hồi từ Gemini. Vui lòng thử lại."),
              ),
            );
        } finally {
          if (!cancel.signal.aborted) ctrl.close();
        }
      },
    }),
    { headers },
  );
}
