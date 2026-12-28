import { GoogleGenAI } from "@google/genai";
import { chatKey, sameSite } from "../../../../lib/ai/access";
import { speechChains } from "../../../../lib/ai/models";
import { liveText } from "../../../../lib/ai/live";
export const maxDuration = 25;
function failure(error: string, status: number) {
  return Response.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: Request) {
  if (!sameSite(req)) return failure("Nguồn yêu cầu không hợp lệ.", 403);
  const mode = req.headers.get("x-speech-mode");
  if (mode !== "transcribe" && mode !== "translate")
    return failure("Chọn chép lời hoặc dịch.", 400);
  const key = await chatKey(req, req.headers.get("x-chat-vip") === "1");
  if (key instanceof Response) return key;
  if (!key) return failure("Chưa cấu hình khóa cho chế độ này.", 503);
  const limit = 16 * 32000;
  if (
    req.headers.get("content-type") !== "audio/pcm" ||
    Number(req.headers.get("content-length")) > limit
  )
    return failure("Chỉ nhận âm thanh PCM tối đa 16 giây.", 400);
  const pcm = Buffer.from(await req.arrayBuffer());
  if (!pcm.length || pcm.length > limit || pcm.length % 2)
    return failure("Đoạn ghi âm không hợp lệ.", 400);
  const ai = new GoogleGenAI({
    apiKey: key,
    httpOptions: { apiVersion: "v1beta" },
  });
  for (const model of speechChains[mode]) {
    if (req.signal.aborted) break;
    try {
      let text = "";
      const signal = AbortSignal.any([req.signal, AbortSignal.timeout(9500)]);
      for await (const chunk of liveText(
        ai,
        model,
        { kind: mode, pcm },
        signal,
      ))
        text += chunk.text;
      if (text.trim())
        return Response.json(
          { text: text.trim().slice(0, 1200), model },
          { headers: { "Cache-Control": "private, no-store" } },
        );
    } catch {
      // Retry only within this speech task and with the same authorized key.
    }
  }
  return failure(
    "Chưa nhận được lời nói rõ ràng hoặc dịch vụ đang bận. Hãy thử lại hoặc nhập chữ.",
    502,
  );
}
