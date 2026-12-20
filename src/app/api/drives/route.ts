import {
  driveSchema, fail, isEligible, json, logActivity, notify, parseBody,
  preflight, serializeDrive,
} from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role !== "TPO") return fail(req, 403, "Only the placement cell (TPO) can publish drives.");
  const { data, response } = await parseBody(req, driveSchema);
  if (response) return response;
  if (data.packageMax < data.packageMin) {
    return fail(req, 400, "Maximum package cannot be below the minimum package.");
  }
  const deadline = new Date(data.deadline);
  const driveDate = new Date(data.driveDate);
  if (Number.isNaN(deadline.getTime()) || Number.isNaN(driveDate.getTime())) {
    return fail(req, 400, "Deadline and drive date must be valid dates.");
  }
  const drive = await prisma.drive.create({
    data: {
      ...data, deadline, driveDate,
      collegeId: user.collegeId, createdById: user.id,
    },
  });
  await logActivity(user.collegeId, "drive", user.name,
    `New drive published: ${drive.company} — ${drive.role}`);
  const profiles = await prisma.studentProfile.findMany({
    where: { collegeId: user.collegeId },
    select: { userId: true, cgpa: true, branch: true, backlogs: true },
  });
  await notify(
    profiles.filter((p) => isEligible(p, drive)).map((p) => p.userId),
    `New drive: ${drive.company}`,
    `${drive.role} · ₹${drive.packageMin}–${drive.packageMax} LPA · apply by ${data.deadline}. You are eligible.`,
    "drive",
  );
  return json(req, { drive: serializeDrive(drive) }, 201);
}
