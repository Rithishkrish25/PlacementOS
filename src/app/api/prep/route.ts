import { z } from "zod";
import { fail, json, parseBody, preflight } from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  driveId: z.string().min(1).max(80),
  itemId: z.string().min(1).max(80),
  done: z.boolean(),
});

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role !== "STUDENT" || !user.studentProfile) {
    return fail(req, 403, "Only students track prep progress.");
  }
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  const drive = await prisma.drive.findFirst({
    where: { id: data.driveId, collegeId: user.collegeId }, select: { id: true },
  });
  if (!drive) return fail(req, 404, "Drive not found in your college workspace.");
  await prisma.prepProgress.upsert({
    where: {
      studentId_driveId_itemId: {
        studentId: user.studentProfile.id, driveId: data.driveId, itemId: data.itemId,
      },
    },
    create: {
      studentId: user.studentProfile.id, driveId: data.driveId,
      itemId: data.itemId, done: data.done,
    },
    update: { done: data.done },
  });
  return json(req, { ok: true });
}
