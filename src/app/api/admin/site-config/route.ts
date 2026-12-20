import handle from "../handler";
import { getSiteConfig } from "../../../../lib/dataStore";
export async function GET() {
  return Response.json(await getSiteConfig(), {
    headers: { "Cache-Control": "no-store" },
  });
}
export function PUT(req: Request) {
  return handle(req, "siteConfig");
}
