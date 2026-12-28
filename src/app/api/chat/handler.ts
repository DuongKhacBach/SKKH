import {
  chatIntent,
  greeting,
  generalPrompt,
  shoppingPrompt,
} from "../../../lib/ai/conversation";
import { checkShops, searchReply } from "../../../lib/ai/shopping";
import { systemPrompt, unknown } from "../../../lib/ai/systemPrompt";
import {
  formal,
  limitedAnswer,
  parseInput,
  retrieve,
} from "../../../lib/ai/retriever";
import { collect, type Citation } from "../../../lib/ai/citations";
import { searchBrief } from "../../../data/knowledge/searchPatterns";
import { guardrails } from "../../../lib/knowledgeRouter";
import { publicSafety } from "../../../data/publicSafety";
import { GoogleGenAI, type ThinkingLevel } from "@google/genai";
import { getSignals } from "../../../lib/dataStore";
import { buildKnowledge } from "../../../data/knowledgeBase";
import { scenario } from "../../../data/divingProcedures";
import { chatKey } from "../../../lib/ai/access";
import { chains } from "../../../lib/ai/models";
import { liveText } from "../../../lib/ai/live";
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
  const { message: contents, history, choice, vip } = input;
  const apiKey = await chatKey(req, vip);
  if (apiKey instanceof Response) return apiKey;
  if (vip && !apiKey) return failure("Máy chủ chưa cấu hình khóa VIP.", 503);
  const direct = (text: string) => new Response(formal(text), { headers });
  if (!contents || contents.length > 1200)
    return failure("Nhập câu hỏi từ 1 đến 1200 ký tự.", 400);
  const { hello, q, topic, shopping, rescueJacket, dive, query, web, current } =
    chatIntent(contents, history);
  if (hello) return direct(greeting);
  const { decision, ids, context, codes } = current;
  if (decision) return direct(unknown);
  const ambiguousWater =
    /duoi nuoc/.test(q) &&
    !contents.toLowerCase().includes("đuối nước") &&
    ids.length > 0 &&
    !/(bi|phong|chong|so cuu|cap cuu) duoi nuoc/.test(q);
  const guidance =
    shopping || ambiguousWater ? undefined : publicSafety(contents, q);
  if (guidance && !web) return direct(guidance);
  const listings = rescueJacket
    ? checkShops(req.signal, topic)
    : Promise.resolve([]);
  const fallback = async (status = 0) =>
    guidance
      ? direct(guidance)
      : new Response(searchReply(query, shopping, await listings), {
          headers: {
            ...headers,
            "X-Chat-Search": status ? "unavailable-" + status : "unavailable",
          },
        });
  const signals = dive ? await getSignals() : [];
  let relevant = "";
  if (dive) {
    const knowledge = compiled.get(signals) ?? buildKnowledge(signals);
    compiled.set(signals, knowledge);
    const selected = retrieve(signals, contents, history);
    relevant = selected.context;
    const answerLow = limitedAnswer(selected);
    if (!web && answerLow) return direct(answerLow);
    const card =
      knowledge.directAnswer(contents) ??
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
  }
  function validateReply(text: string) {
    if (!dive)
      return text
        .replace(/\[CHAT_/g, "")
        .replace(/\p{Extended_Pictographic}|\uFE0F/gu, "");
    if (
      Array.from(text.matchAll(/\b([a-z]\d{2})\b/gi)).some(
        (m) => !signals.some((s) => s.id === m[1].toUpperCase()),
      )
    )
      return unknown;
    return formal(text);
  }

  if (!apiKey && web) return fallback();
  if (!apiKey)
    return failure(
      "Máy chủ chưa cấu hình khóa Gemini mặc định. Vui lòng liên hệ quản trị viên.",
      500,
    );
  const ai = new GoogleGenAI({ apiKey });
  const preview = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta" },
  });
  // Google Search has a separate free allowance on eligible 2.5 Flash-Lite projects.
  const complex =
    dive ||
    contents.length > 180 ||
    /\b(phan tich|lap ke hoach|chung minh|so sanh|thiet ke|viet code|lap trinh|chi tiet)\b/.test(
      q,
    );
  const models = web ? ["gemini-2.5-flash-lite"] : chains[choice];
  const today =
    "Ngày tại Việt Nam " +
    new Date().toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) +
    ".";
  const instruction = dive
    ? [
        guardrails,
        systemPrompt,
        relevant,
        guidance || "",
        context,
        "LKP và PLS là thuật ngữ. Khi không có mã riêng, vẫn giải thích quy trình.",
      ].join("\n")
    : [
        generalPrompt,
        today,
        shopping ? shoppingPrompt : "",
        web
          ? "Tìm kiếm Google. Chỉ dùng kết quả có nguồn. Liên kết do hệ thống đính kèm."
          : "",
      ].join("\n");
  const stop = new AbortController();
  const signal = AbortSignal.any([
    req.signal,
    stop.signal,
    AbortSignal.timeout(rescueJacket ? 6500 : 21500),
  ]);
  const plain = req.headers.get("x-chat-mode") === "plain";
  const framed = req.headers.get("x-chat-mode") === "stream";
  const conversation = [
    ...(web ? [] : history).flatMap((h) => [
      { role: "user", parts: [{ text: h.question }] },
      { role: "model", parts: [{ text: h.reply }] },
    ]),
    {
      role: "user",
      parts: [
        {
          text:
            web && shopping
              ? contents + " (Tìm tại Việt Nam. Từ khóa: " + query + ")"
              : contents,
        },
      ],
    },
  ];
  const enc = new TextEncoder();
  let last = 502;
  const livePrompt = history
    .flatMap((h) => ["Đồng chí: " + h.question, "Trợ lý: " + h.reply])
    .concat(contents)
    .join("\n");

  async function* responses() {
    for (const model of models) {
      if (signal.aborted) break;
      const live = model.includes("-live");
      // Live, Gemini 3 Flash Preview and Helium use Google's v1beta endpoint.
      const client =
        live || model.endsWith("-preview") || model === "gemini-helium"
          ? preview
          : ai;
      const attempt = new AbortController();
      const deadline = AbortSignal.any([signal, attempt.signal]);
      const timeout = () => attempt.abort();
      let timer = setTimeout(
        timeout,
        web
          ? 11000
          : plain
            ? 7000
            : model === "gemini-helium"
              ? complex
                ? 7500
                : 6000
              : model === "gemini-3-flash-preview"
                ? 3100
                : 3000,
      );
      const config = {
        systemInstruction: instruction,
        abortSignal: deadline,
        httpOptions: { retryOptions: { attempts: 1 } },
        ...([
          "gemini-helium",
          "gemini-3.8-flash",
          "gemini-3-flash-preview",
        ].includes(model)
          ? {
              thinkingConfig: {
                thinkingLevel: (complex && model !== "gemini-3-flash-preview"
                  ? "LOW"
                  : "MINIMAL") as ThinkingLevel,
              },
            }
          : {}),
        ...(dive ? { temperature: 0.15, topP: 0.85 } : {}),
        ...(web ? { tools: [{ googleSearch: {} }] } : {}),
      };
      const normal = async () => {
        const result = await client.models.generateContent({
          model,
          contents: conversation,
          config,
        });
        deadline.throwIfAborted();
        const reason = result.candidates?.[0]?.finishReason;
        if (!result.text?.trim() || (reason && reason !== "STOP"))
          throw Error("Incomplete");
        const refs = new Map<string, Citation>();
        if (web) collect(result, refs, shopping || (!dive && !guidance));
        if (!web) return validateReply(result.text);
        if (!refs.size && guidance) return formal(guidance);
        const text = validateReply(result.text)
          .replace(/https?:\/\/\S+/gi, "")
          .trim();
        return searchReply(
          query,
          shopping,
          await listings,
          refs.size && text ? { text, refs: [...refs.values()] } : undefined,
        );
      };
      try {
        if (web || (plain && !live)) {
          yield { model, text: await normal() };
          return;
        }
        try {
          const stream = live
            ? liveText(
                client,
                model,
                { kind: "chat", instruction, text: livePrompt },
                deadline,
              )
            : await client.models.generateContentStream({
                model,
                contents: conversation,
                config,
              });
          let complete = false,
            buffer = "",
            sent = false;
          for await (const chunk of stream) {
            deadline.throwIfAborted();
            const reason = chunk.candidates?.[0]?.finishReason;
            if (reason && reason !== "STOP") throw Error("Incomplete");
            if (reason === "STOP") complete = true;
            if (!chunk.text) continue;
            buffer += chunk.text;
            // Reset the idle timer only for actual output, never for keep-alive frames.
            clearTimeout(timer);
            timer = setTimeout(timeout, 5000);
            const cut = buffer.match(/^([\s\S]*\s)\S*$/)?.[1].length ?? 0;
            if (cut > 0) {
              const text = validateReply(buffer.slice(0, cut));
              if (text === unknown) throw Error("Unknown signal");
              if (text) {
                sent = true;
                yield { model, text };
              }
              buffer = buffer.slice(cut);
            }
          }
          deadline.throwIfAborted();
          if (!complete) throw Error("Truncated");
          if (buffer) {
            const text = validateReply(buffer);
            if (text === unknown) throw Error("Unknown signal");
            if (text) {
              sent = true;
              yield { model, text };
            }
          }
          if (!sent) throw Error("Empty");
          return;
        } catch (e) {
          if (
            live ||
            deadline.aborted ||
            statusOf(e) !== 502 ||
            (e instanceof Error && e.name === "TimeoutError")
          )
            throw e;
          // A proxy can interrupt streaming even when normal generation works.
          clearTimeout(timer);
          timer = setTimeout(timeout, 5000);
          yield { model, text: await normal(), reset: true };
          return;
        }
      } catch (e) {
        const status =
          deadline.aborted || (e instanceof Error && e.name === "TimeoutError")
            ? 504
            : statusOf(e);
        if (status === 403) {
          last = status;
          break;
        }
        if (last !== 429) last = status;
      } finally {
        clearTimeout(timer);
        attempt.abort();
      }
    }
    if (signal.aborted && last !== 429) last = 504;
    throw Error("No remaining model");
  }
  const parts = responses();
  try {
    const first = await parts.next();
    if (first.done) throw Error("Empty");
    let { model, text } = first.value;
    if (plain || web) {
      for await (const part of parts) {
        text =
          part.model !== model || part.reset ? part.text : text + part.text;
        model = part.model;
      }
      return new Response(text, {
        headers: { ...headers, "X-Chat-Model": model },
      });
    }
    return new Response(
      new ReadableStream({
        cancel() {
          stop.abort();
        },
        async start(ctrl) {
          const send = (piece: string) => {
            if (!stop.signal.aborted) ctrl.enqueue(enc.encode(piece));
          };
          try {
            send(text);
            for await (const part of parts) {
              if (part.model !== model || part.reset) {
                send(
                  "\n[CHAT_RESET]" +
                    (framed ? "[CHAT_MODEL=" + part.model + "]" : "") +
                    part.text,
                );
              } else send(part.text);
              model = part.model;
            }
          } catch {
            send("\n[CHAT_ERROR]" + reasons[last]);
          } finally {
            if (!stop.signal.aborted) {
              if (framed) send("[CHAT_DONE]");
              ctrl.close();
            }
          }
        },
      }),
      { headers: { ...headers, "X-Chat-Model": model, "X-Chat-Stream": "1" } },
    );
  } catch {
    return web ? fallback(last) : failure(reasons[last], last);
  }
}
