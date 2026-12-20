import { fail, json, preflight } from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role !== "STUDENT" || !user.studentProfile) {
    return fail(req, 403, "Only students mark announcements as read.");
  }
  const { id } = await params;
  const ann = await prisma.announcement.findFirst({
    where: { id, collegeId: user.collegeId },
  });
  if (!ann) return fail(req, 404, "Announcement not found.");
  if (!ann.readBy.includes(user.studentProfile.id)) {
    await prisma.announcement.update({
      where: { id }, data: { readBy: [...ann.readBy, user.studentProfile.id] },
    });
  }
  return json(req, { ok: true });
}
