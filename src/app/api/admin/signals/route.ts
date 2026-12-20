import handle from "../handler";
export function GET(req: Request) {
  return handle(req, "signals");
}
export function POST(req: Request) {
  return handle(req, "signals");
}
export function PUT(req: Request) {
  return handle(req, "signals");
}
