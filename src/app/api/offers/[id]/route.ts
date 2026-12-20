import { z } from "zod";
import {
  fail, json, logActivity, notify, parseBody, preflight, serializeOffer, tpoUserIds,
} from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  status: z.enum(["released", "accepted", "declined", "pending"]),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  const { id } = await params;
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: {
      drive: true,
      student: { include: { user: { select: { id: true, name: true } } } },
    },
  });
  if (!offer || offer.drive.collegeId !== user.collegeId) {
    return fail(req, 404, "Offer not found.");
  }
  if (user.role === "STUDENT") {
    if (!user.studentProfile || offer.studentId !== user.studentProfile.id) {
      return fail(req, 403, "This is not your offer.");
    }
    if (data.status !== "accepted" && data.status !== "declined") {
      return fail(req, 403, "Students can accept or decline their own offer.");
    }
  } else if (user.role !== "TPO") {
    return fail(req, 403, "Recruiters cannot change offer status.");
  }

  const updated = await prisma.offer.update({
    where: { id },
    data: { status: data.status.toUpperCase() as "RELEASED" | "ACCEPTED" | "DECLINED" | "PENDING" },
  });
  const studentName = offer.student.user.name;
  await logActivity(user.collegeId, "offer", user.name,
    data.status === "accepted"
      ? `${studentName} accepted the ${offer.drive.company} offer (₹${offer.ctc} LPA) — confirmed placement`
      : `${offer.drive.company} offer for ${studentName} marked ${data.status}`);
  if (user.role === "STUDENT") {
    await notify(await tpoUserIds(user.collegeId),
      data.status === "accepted" ? "Offer accepted" : "Offer declined",
      `${studentName} ${data.status} the ${offer.drive.company} offer (₹${offer.ctc} LPA).`,
      "offer");
  } else {
    await notify([offer.student.user.id], "Offer update",
      `Your ${offer.drive.company} offer is now ${data.status}.`, "offer");
  }
  return json(req, { offer: serializeOffer(updated) });
}
