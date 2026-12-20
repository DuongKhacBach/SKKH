import { getSiteConfig } from "../../../../lib/dataStore";
import handle from "../handler";

type Context = { params: Promise<{ action: string }> };
async function dispatch(req: Request, context: Context) {
  const { action } = await context.params;
  const methods: Record<string, string[]> = {
    login: ["POST"],
    logout: ["POST"],
    me: ["GET"],
    signals: ["GET", "POST", "PUT"],
    siteConfig: ["POST", "PUT"],
    upload: ["POST"],
    "upload-logo": ["POST"],
    "site-config": ["GET", "PUT"],
  };
  if (!Object.hasOwn(methods, action))
    return new Response(null, { status: 404 });
  if (!methods[action].includes(req.method))
    return new Response(null, {
      status: 405,
      headers: { Allow: methods[action].join(", ") },
    });
  if (action === "site-config") {
    if (req.method === "GET")
      return Response.json(await getSiteConfig(), {
        headers: { "Cache-Control": "no-store" },
      });
    return handle(req, "siteConfig");
  }
  return handle(req, action);
}
export { dispatch as GET, dispatch as POST, dispatch as PUT };
