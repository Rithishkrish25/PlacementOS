import { json, preflight } from "@/lib/server/api";
import { clearCookie } from "@/lib/server/auth";

export const runtime = "nodejs";
export const OPTIONS = preflight;

export async function POST(req: Request) {
  return json(req, { ok: true }, 200, { "Set-Cookie": clearCookie() });
}
