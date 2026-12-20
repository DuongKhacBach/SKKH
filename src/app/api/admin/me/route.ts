import handle from "../handler";
export function GET(req: Request) {
  return handle(req, "me");
}
