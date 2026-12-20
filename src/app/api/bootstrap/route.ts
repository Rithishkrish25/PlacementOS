import {
  fail, isEligible, json, preflight, serializeAnnouncement, serializeApplication,
  serializeCollege, serializeDrive, serializeImported, serializeOffer,
  serializeStudent, serializeUser,
} from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  const collegeId = user.collegeId;

  const [allDrives, notifications, experiences] = await Promise.all([
    prisma.drive.findMany({ where: { collegeId }, orderBy: { deadline: "asc" } }),
    prisma.notification.findMany({
      where: { userId: user.id }, orderBy: { at: "desc" }, take: 50,
    }),
    prisma.experience.findMany({
      where: { collegeId }, orderBy: { at: "desc" }, take: 100,
      include: { author: { select: { name: true } } },
    }),
  ]);

  const drives = user.role === "RECRUITER"
    ? allDrives.filter((d) => d.company.toLowerCase() === (user.company ?? "").toLowerCase())
    : allDrives;
  const driveIds = drives.map((d) => d.id);

  let students: unknown[] = [];
  let applications: unknown[] = [];
  let offers: unknown[] = [];
  let announcements: unknown[] = [];
  let activity: unknown[] = [];
  let prepChecks: Record<string, boolean> = {};

  if (user.role === "TPO") {
    const [profiles, imported, apps, offs, anns, acts] = await Promise.all([
      prisma.studentProfile.findMany({
        where: { collegeId }, include: { user: { select: { name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.importedStudent.findMany({
        where: { collegeId, claimedByUserId: null }, orderBy: { createdAt: "asc" },
      }),
      prisma.application.findMany({
        where: { drive: { collegeId } },
        include: { events: { orderBy: { at: "asc" } } },
        orderBy: { appliedAt: "desc" },
      }),
      prisma.offer.findMany({ where: { drive: { collegeId } } }),
      prisma.announcement.findMany({ where: { collegeId }, orderBy: { at: "desc" } }),
      prisma.activityLog.findMany({
        where: { collegeId }, orderBy: { at: "desc" }, take: 100,
      }),
    ]);
    students = [...profiles.map(serializeStudent), ...imported.map(serializeImported)];
    applications = apps.map(serializeApplication);
    offers = offs.map(serializeOffer);
    announcements = anns.map(serializeAnnouncement);
    activity = acts.map((a) => ({
      id: a.id, at: a.at.toISOString(), actor: a.actor, kind: a.kind, message: a.message,
    }));
  } else if (user.role === "STUDENT" && user.studentProfile) {
    const profile = user.studentProfile;
    const [apps, offs, anns, prep, acts] = await Promise.all([
      prisma.application.findMany({
        where: { studentId: profile.id },
        include: { events: { orderBy: { at: "asc" } } },
        orderBy: { appliedAt: "desc" },
      }),
      prisma.offer.findMany({ where: { studentId: profile.id } }),
      prisma.announcement.findMany({ where: { collegeId }, orderBy: { at: "desc" } }),
      prisma.prepProgress.findMany({ where: { studentId: profile.id } }),
      prisma.activityLog.findMany({
        where: { collegeId }, orderBy: { at: "desc" }, take: 30,
      }),
    ]);
    const appliedDriveIds = new Set(apps.map((a) => a.driveId));
    students = [serializeStudent({ ...profile, user })];
    applications = apps.map(serializeApplication);
    offers = offs.map(serializeOffer);
    announcements = anns
      .filter((a) => {
        if (a.audienceType === "all") return true;
        if (a.audienceType === "branch") return a.audienceValue === profile.branch;
        const drive = allDrives.find((d) => d.id === a.audienceValue);
        return !!drive && (appliedDriveIds.has(drive.id) || isEligible(profile, drive));
      })
      .map(serializeAnnouncement);
    prepChecks = Object.fromEntries(prep.map((p) => [`${p.driveId}:${p.itemId}`, p.done]));
    activity = acts.map((a) => ({
      id: a.id, at: a.at.toISOString(), actor: a.actor, kind: a.kind, message: a.message,
    }));
  } else if (user.role === "RECRUITER") {
    const [apps, offs] = await Promise.all([
      prisma.application.findMany({
        where: { driveId: { in: driveIds } },
        include: { events: { orderBy: { at: "asc" } } },
        orderBy: { appliedAt: "desc" },
      }),
      prisma.offer.findMany({ where: { driveId: { in: driveIds } } }),
    ]);
    const studentIds = [...new Set(apps.map((a) => a.studentId))];
    const profiles = await prisma.studentProfile.findMany({
      where: { id: { in: studentIds } },
      include: { user: { select: { name: true, email: true } } },
    });
    students = profiles.map(serializeStudent);
    applications = apps.map(serializeApplication);
    offers = offs.map(serializeOffer);
  }

  const college = serializeCollege(user.college, user.role);
  return json(req, {
    user: serializeUser(user),
    college,
    settings: college,
    drives: drives.map(serializeDrive),
    students, applications, offers, announcements,
    notifications: notifications.map((n) => ({
      id: n.id, title: n.title, body: n.body, kind: n.kind,
      at: n.at.toISOString(), read: n.read,
    })),
    activity,
    experiences: experiences.map((e) => ({
      id: e.id, companyType: e.companyType, role: e.role, round: e.round,
      topic: e.topic, question: e.question, tip: e.tip, difficulty: e.difficulty,
      ...(e.author ? { authorName: e.author.name } : {}),
      at: e.at.toISOString(),
    })),
    prepChecks,
  });
}
