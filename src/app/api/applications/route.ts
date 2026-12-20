import { z } from "zod";
import {
  fail, json, logActivity, notify, parseBody, preflight,
  serializeApplication, tpoUserIds,
} from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  driveId: z.string().min(1).max(80),
  resumeVersion: z.string().trim().min(1).max(80),
});

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role !== "STUDENT" || !user.studentProfile) {
    return fail(req, 403, "Only students can apply to drives.");
  }
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  const drive = await prisma.drive.findUnique({ where: { id: data.driveId } });
  if (!drive) return fail(req, 404, "Drive not found.");
  if (drive.collegeId !== user.collegeId) {
    return fail(req, 403, "This drive belongs to another college workspace.");
  }
  const duplicate = await prisma.application.findUnique({
    where: { studentId_driveId: { studentId: user.studentProfile.id, driveId: drive.id } },
    select: { id: true },
  });
  if (duplicate) return fail(req, 409, "You have already applied to this drive.");

  const application = await prisma.application.create({
    data: {
      studentId: user.studentProfile.id, driveId: drive.id,
      resumeVersion: data.resumeVersion,
      events: { create: { stage: "APPLIED" } },
    },
    include: { events: { orderBy: { at: "asc" } } },
  });
  await logActivity(user.collegeId, "apply", user.name,
    `${user.name} applied to ${drive.company} (${drive.role})`);
  await notify(await tpoUserIds(user.collegeId),
    "New application",
    `${user.name} applied to ${drive.company} (${drive.role}).`, "apply");
  return json(req, { application: serializeApplication(application) }, 201);
}
