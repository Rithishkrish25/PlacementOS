import { z } from "zod";
import {
  fail, isEligible, json, logActivity, notify, parseBody, preflight,
  serializeAnnouncement,
} from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(2).max(4000),
  audienceType: z.enum(["all", "branch", "drive"]),
  audienceValue: z.string().trim().max(120).optional(),
  priority: z.enum(["normal", "high"]).default("normal"),
});

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role !== "TPO") return fail(req, 403, "Only the placement cell (TPO) can post announcements.");
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  if (data.audienceType !== "all" && !data.audienceValue) {
    return fail(req, 400, "Choose a branch or drive for this audience.");
  }

  const announcement = await prisma.announcement.create({
    data: {
      collegeId: user.collegeId, title: data.title, body: data.body,
      audienceType: data.audienceType, audienceValue: data.audienceValue ?? null,
      priority: data.priority, readBy: [],
    },
  });

  const profiles = await prisma.studentProfile.findMany({
    where: { collegeId: user.collegeId },
    select: { id: true, userId: true, branch: true, cgpa: true, backlogs: true },
  });
  let audience = profiles;
  if (data.audienceType === "branch") {
    audience = profiles.filter((p) => p.branch === data.audienceValue);
  } else if (data.audienceType === "drive") {
    const drive = await prisma.drive.findFirst({
      where: { id: data.audienceValue, collegeId: user.collegeId },
    });
    if (drive) {
      const applied = await prisma.application.findMany({
        where: { driveId: drive.id }, select: { studentId: true },
      });
      const appliedIds = new Set(applied.map((a) => a.studentId));
      audience = profiles.filter((p) => appliedIds.has(p.id) || isEligible(p, drive));
    } else {
      audience = [];
    }
  }
  await notify(audience.map((p) => p.userId), data.title, data.body, "announcement");
  await logActivity(user.collegeId, "announcement", user.name,
    `Announcement posted: ${data.title}`);
  return json(req, { announcement: serializeAnnouncement(announcement) }, 201);
}
