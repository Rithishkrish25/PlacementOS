import { json, preflight } from "@/lib/server/api";

export const runtime = "nodejs";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  return json(req, { ok: true });
}
