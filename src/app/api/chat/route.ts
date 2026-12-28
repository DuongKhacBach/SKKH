import { systemPrompt, unknown } from "../../../lib/ai/systemPrompt";
import {
  formal,
  limitedAnswer,
  needsSearch,
  parseInput,
  retrieve,
} from "../../../lib/ai/retriever";
import { marker, collect, type Citation } from "../../../lib/ai/citations";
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
  const raw = await req.text().catch(() => "");
  if (raw.length > 40000) return failure("Hội thoại quá dài.", 400);
  let input: ReturnType<typeof parseInput>;
  try {
    input = parseInput(
      raw,
      req.headers.get("content-type")?.includes("application/json") ?? false,
    );
  } catch {
    return failure("Dữ liệu hội thoại không hợp lệ.", 400);
  }
  const { message: contents, history } = input;
  const direct = (text: string) => new Response(formal(text), { headers });
  if (!contents || contents.length > 1200)
    return failure("Nhập câu hỏi từ 1 đến 1200 ký tự.", 400);
  const { q, decision, ids, context, codes } =
    selectRelevantKnowledge(contents);
  if (decision)
    return direct(decision.includes("không tồn tại") ? unknown : decision);
  const web = !codes.length && needsSearch(q);
  const drowning =
    /đuối nước|chet duoi|ngat nuoc|choi voi|roi xuong|nga xuong|bi duoi nuoc|duoinuoc|drowning/.test(
      contents.toLowerCase() + " " + q,
    ) ||
    (!ids.length &&
      /duoi nuoc/.test(q) &&
      !contents.toLowerCase().includes("dưới nước"));
  const guidance = drowning ? publicSafety(contents, q) : undefined;
  if (guidance && !web) return direct(guidance);
  const signals = await getSignals();
  const knowledge = compiled.get(signals) ?? buildKnowledge(signals);
  compiled.set(signals, knowledge);
  const { directAnswer } = knowledge;
  const selected = retrieve(signals, contents, history);
  const answerLow = limitedAnswer(selected);
  if (!web && answerLow) return direct(answerLow);
  const card =
    directAnswer(contents) ??
    (!selected.dim &&
    !codes.length &&
    ids.length === 1 &&
    ids[0] === "searchPatterns"
      ? searchBrief(q)
      : undefined);
  const answer =
    card ??
    (!selected.dim &&
    !codes.length &&
    ids.length <= 1 &&
    (!ids.length || ids[0] === "emergencyAndPhysiology") &&
    !/dcs|\bage\b|giam ap|o nhiem|mat lien lac|lac ban|thuyen tac|sau lan/.test(
      q,
    )
      ? scenario(q)
      : undefined);
  if (answer && !web && (!selected.follow || card)) return direct(answer);
  function validateReply(text: string) {
    if (
      Array.from(text.matchAll(/\b([a-z]\d{2})\b/gi)).some(
        (m) => !signals.some((s) => s.id === m[1].toUpperCase()),
      )
    )
      return unknown;
    return formal(text);
  }
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey && guidance) return direct(guidance);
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
  const conversation = [
    ...history.flatMap((h) => [
      { role: "user", parts: [{ text: h.question }] },
      { role: "model", parts: [{ text: h.reply }] },
    ]),
    { role: "user", parts: [{ text: contents }] },
  ];
  const enc = new TextEncoder();
  let last = 502;
  for (const model of models) {
    if (!model || signal.aborted) break;
    const config = {
      systemInstruction: [
        guardrails,
        systemPrompt,
        selected.context,
        guidance || "",
        context,
        context
          ? "Các chủ đề trong mô-đun nghiệp vụ trên thuộc phạm vi hỗ trợ. LKP và PLS là thuật ngữ. Khi không có mã riêng, vẫn phải giải thích quy trình, không từ chối cả câu hỏi."
          : "",
      ].join("\n"),
      abortSignal: signal,
      httpOptions: { retryOptions: { attempts: 1 } },
      temperature: 0.15,
      topP: 0.85,
      ...(web ? { tools: [{ googleSearch: {} }] } : {}),
    };
    const normal = async () => {
      const result = await ai.models.generateContent({
        model,
        contents: conversation,
        config,
      });
      const reason = result.candidates?.[0]?.finishReason;
      if (!result.text?.trim() || (reason && reason !== "STOP"))
        throw Error("Incomplete");
      const refs = new Map<string, Citation>();
      if (web) collect(result, refs);
      if (web && !refs.size) return formal(guidance || unknown);
      return (
        validateReply(result.text) +
        (refs.size ? marker + JSON.stringify([...refs.values()]) : "")
      );
    };
    try {
      if (plain || web) return new Response(await normal(), { headers });
      const attempt = new AbortController();
      const timer = setTimeout(() => attempt.abort(), 7000);
      try {
        const stream = await ai.models.generateContentStream({
          model,
          contents: conversation,
          config: {
            ...config,
            abortSignal: AbortSignal.any([signal, attempt.signal]),
          },
        });
        async function* read() {
          let complete = false,
            buffer = "";
          for await (const chunk of stream) {
            const reason = chunk.candidates?.[0]?.finishReason;
            if (reason && reason !== "STOP") throw Error("Incomplete");
            if (reason === "STOP") complete = true;
            if (chunk.text) {
              buffer += chunk.text;
              const cut = buffer.match(/^([\s\S]*\s)\S*$/)?.[1].length ?? 0;
              if (cut > 0) {
                const piece = validateReply(buffer.slice(0, cut));
                if (piece === unknown) throw Error("Unknown signal");
                yield piece;
                buffer = buffer.slice(cut);
              }
            }
          }
          if (!complete) throw Error("Truncated");
          if (buffer) {
            const end = validateReply(buffer);
            if (end === unknown) throw Error("Unknown signal");
            yield end;
          }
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
      if (status === 403 && guidance) return direct(guidance);
      if (status === 403) return failure(reasons[status], status);
      if (last !== 429) last = status;
    }
  }
  if (guidance) return direct(guidance);
  if (signal.aborted && last !== 429) last = 504;
  return failure(reasons[last], last);
}
