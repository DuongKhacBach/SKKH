import handle from "../handler";
export function POST(req: Request) {
  return handle(req, "logout");
}
