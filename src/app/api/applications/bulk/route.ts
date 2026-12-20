import { z } from "zod";
import { STAGE_ORDER, fail, json, parseBody, preflight, stageOut } from "@/lib/server/api";
import { changeStage } from "@/lib/server/applications";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  ids: z.array(z.string().min(1).max(80)).min(1).max(500),
  action: z.literal("advance"),
});

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role === "STUDENT") return fail(req, 403, "Students cannot change application stages.");
  const { data, response } = await parseBody(req, schema);
  if (response) return response;

  const apps = await prisma.application.findMany({
    where: { id: { in: data.ids } }, select: { id: true, stage: true },
  });
  let moved = 0;
  for (const app of apps) {
    const current = stageOut(app.stage);
    const idx = (STAGE_ORDER as readonly string[]).indexOf(current);
    if (idx < 0 || idx >= STAGE_ORDER.length - 1) continue;
    const result = await changeStage(user, app.id, STAGE_ORDER[idx + 1]);
    if (result.status === 200) moved++;
  }
  return json(req, { moved });
}
