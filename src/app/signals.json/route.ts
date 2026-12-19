import data from "../../data/signals.json";
export const dynamic = "force-static";
export function GET() {
  return Response.json(data);
}
