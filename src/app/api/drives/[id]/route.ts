import {
  driveSchema, fail, json, logActivity, parseBody, preflight, serializeDrive,
} from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

async function ownDrive(req: Request, id: string) {
  const user = await getUser(req);
  if (!user) return { response: fail(req, 401, "Not signed in.") };
  if (user.role !== "TPO") return { response: fail(req, 403, "Only the placement cell (TPO) can manage drives.") };
  const drive = await prisma.drive.findFirst({ where: { id, collegeId: user.collegeId } });
  if (!drive) return { response: fail(req, 404, "Drive not found in your college workspace.") };
  return { user, drive };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await ownDrive(req, id);
  if (found.response) return found.response;
  const { data, response } = await parseBody(req, driveSchema.partial());
  if (response) return response;
  const { deadline, driveDate, ...rest } = data;
  const drive = await prisma.drive.update({
    where: { id },
    data: {
      ...rest,
      ...(deadline ? { deadline: new Date(deadline) } : {}),
      ...(driveDate ? { driveDate: new Date(driveDate) } : {}),
    },
  });
  await logActivity(found.user.collegeId, "drive", found.user.name,
    `Drive updated: ${drive.company} — ${drive.role}`);
  return json(req, { drive: serializeDrive(drive) });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await ownDrive(req, id);
  if (found.response) return found.response;
  await prisma.drive.delete({ where: { id } });
  await logActivity(found.user.collegeId, "drive", found.user.name,
    `Drive removed: ${found.drive.company} — ${found.drive.role}`);
  return json(req, { ok: true });
}
