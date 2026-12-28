import { authenticated } from "../adminAuth";

export function sameSite(req: Request) {
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  if (!origin) return true;
  // Next's internal URL can contain localhost rather than the public host.
  const target = new URL(req.url);
  const host = req.headers.get("host") ?? target.host;
  const scheme =
    req.headers.get("x-forwarded-proto") ?? target.protocol.slice(0, -1);
  return origin === scheme + "://" + host;
}
// GEMINI_API_KEY was the original production key. Never use it as a fallback.
export async function chatKey(req: Request, vip: boolean) {
  if (vip && (!sameSite(req) || !(await authenticated("chat-vip")))) {
    return Response.json(
      { error: "Cần nhập lại mật khẩu quản trị để dùng VIP." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  const key = vip
    ? process.env.GEMINI_API_KEY
    : process.env.GEMINI_DEFAULT_API_KEY;
  return key?.trim();
}
