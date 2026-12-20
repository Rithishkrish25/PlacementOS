import { z } from "zod";
import { fail, json, parseBody, preflight, stageEnum } from "@/lib/server/api";
import { changeStage } from "@/lib/server/applications";
import { getUser } from "@/lib/server/auth";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({ stage: stageEnum });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role === "STUDENT") return fail(req, 403, "Students cannot change application stages.");
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  const { id } = await params;
  const result = await changeStage(user, id, data.stage);
  if (result.status !== 200) return fail(req, result.status, result.error!);
  return json(req, {
    application: result.application,
    ...(result.offer ? { offer: result.offer } : {}),
  });
}
