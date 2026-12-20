import { fail, json, preflight } from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false }, data: { read: true },
  });
  return json(req, { ok: true });
}
