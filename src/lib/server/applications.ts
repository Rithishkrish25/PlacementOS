import { logActivity, notify, serializeApplication, serializeOffer, stageIn, stageOut } from "./api";
import type { SessionUser } from "./auth";
import { prisma } from "./db";

/** Can this user manage applications for the given drive? */
export function canManageDrive(user: SessionUser, drive: { collegeId: string; company: string }) {
  if (drive.collegeId !== user.collegeId) return false;
  if (user.role === "TPO") return true;
  if (user.role === "RECRUITER") {
    return drive.company.toLowerCase() === (user.company ?? "").toLowerCase();
  }
  return false;
}

/** Move an application to a stage, creating an offer when needed and notifying. */
export async function changeStage(
  user: SessionUser,
  applicationId: string,
  stage: string,
) {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      drive: true,
      student: { include: { user: { select: { id: true, name: true } } } },
    },
  });
  if (!app) return { status: 404 as const, error: "Application not found." };
  if (!canManageDrive(user, app.drive)) {
    return { status: 403 as const, error: "You do not have access to this application." };
  }
  if (stageOut(app.stage) === stage) {
    const full = await prisma.application.findUnique({
      where: { id: app.id }, include: { events: { orderBy: { at: "asc" } } },
    });
    return { status: 200 as const, application: serializeApplication(full!) };
  }

  const updated = await prisma.application.update({
    where: { id: app.id },
    data: {
      stage: stageIn(stage),
      events: { create: { stage: stageIn(stage) } },
    },
    include: { events: { orderBy: { at: "asc" } } },
  });

  let offer;
  if (stage === "Offer") {
    const existing = await prisma.offer.findUnique({
      where: { studentId_driveId: { studentId: app.studentId, driveId: app.driveId } },
    });
    offer = existing ?? await prisma.offer.create({
      data: {
        studentId: app.studentId, driveId: app.driveId, applicationId: app.id,
        ctc: Math.round(((app.drive.packageMin + app.drive.packageMax) / 2) * 10) / 10,
        joining: new Date(Date.now() + 45 * 864e5),
        bondYears: 0, location: app.drive.location, role: app.drive.role,
        status: "RELEASED",
      },
    });
  }

  const studentName = app.student.user.name;
  const kind = stage === "Offer" ? "offer" : stage === "Rejected" ? "reject" : "advance";
  await logActivity(
    user.collegeId, kind, user.name,
    stage === "Rejected"
      ? `${studentName} was not selected at ${app.drive.company} (${stageOut(app.stage)} round)`
      : stage === "Offer"
        ? `Offer released: ${app.drive.company} → ${studentName}`
        : `${studentName} advanced to ${stage} at ${app.drive.company}`,
  );
  await notify(
    [app.student.user.id],
    stage === "Offer"
      ? `Offer released by ${app.drive.company}`
      : stage === "Rejected"
        ? `${app.drive.company} update`
        : `You advanced at ${app.drive.company}`,
    stage === "Offer"
      ? `Congratulations — ${app.drive.company} released your offer for ${app.drive.role}. Open My Offers to review it.`
      : stage === "Rejected"
        ? `You were not selected for ${app.drive.role} at ${app.drive.company} this time. Your other applications are unaffected.`
        : `You moved to the ${stage} round for ${app.drive.role} at ${app.drive.company}.`,
    kind,
  );

  return {
    status: 200 as const,
    application: serializeApplication(updated),
    ...(offer ? { offer: serializeOffer(offer) } : {}),
  };
}
