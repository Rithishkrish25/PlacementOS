import { z } from "zod";
import {
  branchEnum, fail, json, parseBody, preflight, serializeStudent, serializeUser,
} from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  branch: branchEnum.optional(),
  cgpa: z.number().min(0).max(10).optional(),
  backlogs: z.number().int().min(0).max(50).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(40).optional(),
  graduationYear: z.number().int().min(2020).max(2040).optional(),
  rollNo: z.string().trim().max(40).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  resumeVersions: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
});

export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  const { name, ...profileFields } = data;
  const hasProfileFields = Object.keys(profileFields).length > 0;
  if (hasProfileFields && (user.role !== "STUDENT" || !user.studentProfile)) {
    return fail(req, 403, "Only students have a student profile.");
  }
  const updatedUser = name
    ? await prisma.user.update({ where: { id: user.id }, data: { name } })
    : user;
  let profile;
  if (user.studentProfile) {
    const row = hasProfileFields
      ? await prisma.studentProfile.update({
          where: { id: user.studentProfile.id }, data: profileFields,
        })
      : user.studentProfile;
    profile = serializeStudent({ ...row, user: updatedUser });
  }
  return json(req, {
    user: serializeUser(updatedUser),
    ...(profile ? { profile } : {}),
  });
}
