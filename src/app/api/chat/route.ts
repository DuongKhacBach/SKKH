import { GoogleGenAI } from "@google/genai";
import data from "../../../data/signals.json";
export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey)
    return new Response(
      "Chưa cấu hình GEMINI_API_KEY trên máy chủ. Bạn vẫn có thể tra cứu trong thư viện.",
      { status: 503 },
    );
  const contents = await req.text();
  if (!contents.trim() || contents.length > 1200)
    return new Response("Câu hỏi không hợp lệ", { status: 400 });
  try {
    const client = new GoogleGenAI({
      apiKey,
    });
    const generate = (model: string) =>
      client.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction:
            "Chỉ tra cứu trong 63 phiếu sau. Từ chối mọi yêu cầu khác và mọi suy diễn. Trả lời ngắn bằng tiếng Việt văn bản thuần. Mỗi phiếu dùng mã dạng [T01], luôn trích nguyên văn warnings dưới nhãn Lưu ý, ghi rõ nếu là đề xuất cần thẩm định. Dây phải tách hai chiều. " +
            JSON.stringify(data),
        },
      });
    const stream = await generate("gemini-3.8-flash").catch(() =>
      generate("gemini-3.5-flash-lite"),
    );
    return new Response(
      new ReadableStream({
        async start(ctrl) {
          const enc = new TextEncoder();
          try {
            for await (const chunk of stream)
              ctrl.enqueue(enc.encode(chunk.text || ""));
          } catch {
            ctrl.enqueue(enc.encode(" Phản hồi bị ngắt."));
          } finally {
            ctrl.close();
          }
        },
      }),
      {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return new Response("Không kết nối được Gemini.", { status: 502 });
  }
}
