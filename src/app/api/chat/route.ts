import { searchBrief } from "../../../data/knowledge/searchPatterns";
import {
  selectRelevantKnowledge,
  guardrails,
} from "../../../lib/knowledgeRouter";
import { publicSafety } from "../../../data/publicSafety";
import { GoogleGenAI } from "@google/genai";
import { getSignals } from "../../../lib/dataStore";
import { buildKnowledge } from "../../../data/knowledgeBase";
import { scenario } from "../../../data/divingProcedures";
export const maxDuration = 30;
const headers = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "X-Content-Type-Options": "nosniff",
};
const compiled = new WeakMap<
  Awaited<ReturnType<typeof getSignals>>,
  ReturnType<typeof buildKnowledge>
>();
function failure(error: string, status = 502) {
  return Response.json({ error }, { status });
}
function statusOf(e: unknown) {
  const status = (e as { status?: number })?.status;
  const msg = String(e);
  if (
    status === 401 ||
    status === 403 ||
    /api.key.invalid|unauthenticated|permission.denied|api key not valid/i.test(
      msg,
    )
  )
    return 403;
  if (status === 429 || /quota|resource.exhausted|rate limit/i.test(msg))
    return 429;
  if (status === 404 || /model.*not found/i.test(msg)) return 404;
  return 502;
}
const reasons: Record<number, string> = {
  403: "Gemini từ chối xác thực. Quản trị viên cần kiểm tra khóa API và quyền truy cập.",
  429: "Gemini đã hết hạn mức hoặc đang giới hạn lượt gọi. Vui lòng thử lại sau.",
  404: "Không có mô hình Gemini khả dụng cho tài khoản.",
  502: "Gemini không trả về câu trả lời đầy đủ. Vui lòng thử lại.",
  504: "Gemini phản hồi quá chậm. Vui lòng thử lại.",
};
export async function POST(req: Request) {
  const contents = (await req.text().catch(() => "")).trim();
  if (!contents || contents.length > 1200)
    return failure("Nhập câu hỏi từ 1 đến 1200 ký tự.", 400);
  const { q, decision, ids, context, codes } =
    selectRelevantKnowledge(contents);
  if (decision) return new Response(decision, { headers });
  const drowning =
    /đuối nước|chet duoi|ngat nuoc|choi voi|roi xuong|nga xuong|bi duoi nuoc|duoinuoc|drowning/.test(
      contents.toLowerCase() + " " + q,
    ) ||
    (!ids.length &&
      /duoi nuoc/.test(q) &&
      !contents.toLowerCase().includes("dưới nước"));
  const guidance = drowning ? publicSafety(contents, q) : undefined;
  if (guidance) return new Response(guidance, { headers });
  const signals = await getSignals();
  const knowledge = compiled.get(signals) ?? buildKnowledge(signals);
  compiled.set(signals, knowledge);
  const { directAnswer, knowledgeBase } = knowledge;
  const card =
    directAnswer(contents) ??
    (!codes.length && ids.length === 1 && ids[0] === "searchPatterns"
      ? searchBrief(q)
      : undefined);
  const answer =
    card ??
    (!codes.length &&
    ids.length <= 1 &&
    (!ids.length || ids[0] === "emergencyAndPhysiology") &&
    !/dcs|\bage\b|giam ap|o nhiem|mat lien lac|lac ban|thuyen tac|sau lan/.test(
      q,
    )
      ? scenario(q)
      : undefined);
  if (answer) return new Response(answer, { headers });
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey)
    return failure(
      "Máy chủ chưa cấu hình GEMINI_API_KEY. Vui lòng liên hệ quản trị viên.",
      500,
    );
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
  const stop = new AbortController();
  const signal = AbortSignal.any([
    req.signal,
    stop.signal,
    AbortSignal.timeout(21500),
  ]);
  const plain = req.headers.get("x-chat-mode") === "plain";
  const framed = req.headers.get("x-chat-mode") === "stream";
  const enc = new TextEncoder();
  let last = 502;
  for (const model of models) {
    if (!model || signal.aborted) break;
    const config = {
      systemInstruction: [
        guardrails,
        knowledgeBase,
        context,
        context
          ? "Các chủ đề trong mô-đun nghiệp vụ trên thuộc phạm vi hỗ trợ. LKP và PLS là thuật ngữ. Khi không có mã riêng, vẫn phải giải thích quy trình, không từ chối cả câu hỏi."
          : "",
      ].join("\n"),
      abortSignal: signal,
      httpOptions: { retryOptions: { attempts: 1 } },
      temperature: 0.1,
    };
    const normal = async () => {
      const result = await ai.models.generateContent({
        model,
        contents,
        config,
      });
      const reason = result.candidates?.[0]?.finishReason;
      if (!result.text?.trim() || (reason && reason !== "STOP"))
        throw Error("Incomplete");
      return result.text;
    };
    try {
      if (plain) return new Response(await normal(), { headers });
      const attempt = new AbortController();
      const timer = setTimeout(() => attempt.abort(), 7000);
      try {
        const stream = await ai.models.generateContentStream({
          model,
          contents,
          config: {
            ...config,
            abortSignal: AbortSignal.any([signal, attempt.signal]),
          },
        });
        async function* read() {
          let complete = false;
          for await (const chunk of stream) {
            const reason = chunk.candidates?.[0]?.finishReason;
            if (reason && reason !== "STOP") throw Error("Incomplete");
            if (reason === "STOP") complete = true;
            if (chunk.text) yield chunk.text;
          }
          if (!complete) throw Error("Truncated");
        }
        const parts = read();
        const first = await parts.next();
        if (first.done) throw Error("Empty");
        clearTimeout(timer);
        return new Response(
          new ReadableStream({
            cancel() {
              stop.abort();
            },
            async start(ctrl) {
              const send = (text: string) => {
                if (!stop.signal.aborted) ctrl.enqueue(enc.encode(text));
              };
              try {
                send(first.value);
                for await (const text of parts) send(text);
              } catch {
                if (stop.signal.aborted) return;
                try {
                  send("\n[CHAT_RESET]" + (await normal()));
                } catch (e) {
                  send(
                    "\n[CHAT_ERROR]" +
                      reasons[signal.aborted ? 504 : statusOf(e)],
                  );
                }
              } finally {
                if (!stop.signal.aborted) {
                  if (framed) send("[CHAT_DONE]");
                  ctrl.close();
                }
              }
            },
          }),
          { headers: { ...headers, "X-Chat-Stream": "1" } },
        );
      } catch (e) {
        if (statusOf(e) !== 502 || signal.aborted) throw e;
        return new Response(await normal(), { headers });
      } finally {
        clearTimeout(timer);
      }
    } catch (e) {
      const status = statusOf(e);
      if (status === 403) return failure(reasons[status], status);
      if (last !== 429) last = status;
    }
  }
  if (signal.aborted && last !== 429) last = 504;
  return failure(reasons[last], last);
}
