import {
  createHmac,
  randomBytes,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { cookies } from "next/headers";
export const session = "thl_admin_session";
const lifetime = 604800;
const secret = () => process.env.ADMIN_PASSWORD || "";
export const configured = () => !!secret();
function same(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}
type Scope = "admin" | "chat-vip";
const vipSession = "thl_chat_vip";
function sign(payload: string, scope: Scope) {
  return createHmac("sha256", secret())
    .update(scope + ":" + payload)
    .digest("base64url");
}
export async function authenticated(scope: Scope = "admin") {
  const value =
    (await cookies()).get(scope === "admin" ? session : vipSession)?.value ||
    "";
  const [expires, nonce, mac, ...extra] = value.split(".");
  return !!(
    configured() &&
    nonce &&
    mac &&
    !extra.length &&
    Number(expires) > Date.now() &&
    same(sign(expires + "." + nonce, scope), mac)
  );
}
export async function setSession(enable: boolean, scope: Scope = "admin") {
  const vip = scope === "chat-vip";
  const seconds = vip ? 1800 : lifetime;
  const payload =
    Date.now() + seconds * 1000 + "." + randomBytes(16).toString("hex");
  (await cookies()).set(
    vip ? vipSession : session,
    enable ? payload + "." + sign(payload, scope) : "",
    {
      httpOnly: true,
      sameSite: vip ? "strict" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: enable ? seconds : 0,
      path: vip ? "/api/chat" : "/",
    },
  );
}
const attempts = new Map<string, { count: number; until: number }>();
export function login(req: Request, password: unknown) {
  const key = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for") || "unknown"
    : "local";
  const now = Date.now();
  for (const [id, a] of attempts) if (a.until <= now) attempts.delete(id);
  const a = attempts.get(key) || { count: 0, until: now + 60000 };
  if (a.count >= 8) return 429;
  if (
    typeof password === "string" &&
    configured() &&
    same(password, secret())
  ) {
    attempts.delete(key);
    return 200;
  }
  a.count++;
  attempts.set(key, a);
  return 401;
}
