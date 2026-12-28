import { POST as chat } from "../handler";
import { speech } from "../speech/handler";
import { lock, unlock } from "../vip/handler";

// Share a single Vercel function without changing the public API paths.
export const maxDuration = 30;
type Context = { params: Promise<{ action?: string[] }> };

export async function POST(req: Request, context: Context) {
  const { action } = await context.params;
  switch (action?.join("/")) {
    case undefined:
    case "":
      return chat(req);
    case "vip":
      return unlock(req);
    case "speech":
      return speech(req);
    default:
      return new Response(null, { status: 404 });
  }
}

export async function DELETE(req: Request, context: Context) {
  const { action } = await context.params;
  if (action?.join("/") === "vip") return lock(req);
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
