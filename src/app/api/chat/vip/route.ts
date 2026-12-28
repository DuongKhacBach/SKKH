import { login, configured, setSession } from "../../../../lib/adminAuth";
import { sameSite } from "../../../../lib/ai/access";

function result(status = 200, error?: string) {
  return Response.json(error ? { error } : { ok: true }, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: Request) {
  if (!sameSite(req)) return result(403, "Nguồn yêu cầu không hợp lệ.");
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return result(415, "Cần dữ liệu JSON.");
  if (!configured() || !process.env.GEMINI_API_KEY?.trim())
    return result(503, "Máy chủ chưa cấu hình VIP.");
  if (Number(req.headers.get("content-length")) > 2048)
    return result(413, "Dữ liệu quá dài.");
  const body = await req.json().catch(() => null);
  const status = login(req, body?.password);
  if (status !== 200)
    return result(
      status,
      status === 429
        ? "Vui lòng thử lại sau một phút."
        : "Mật khẩu quản trị không đúng.",
    );
  await setSession(true, "chat-vip");
  return result();
}
export async function DELETE(req: Request) {
  if (!sameSite(req)) return result(403, "Nguồn yêu cầu không hợp lệ.");
  await setSession(false, "chat-vip");
  return result();
}
