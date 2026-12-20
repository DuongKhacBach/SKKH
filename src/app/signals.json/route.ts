import { getSignals } from "../../lib/dataStore";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await getSignals(), {
    headers: { "Cache-Control": "no-store" },
  });
}
