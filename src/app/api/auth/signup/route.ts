import { z } from "zod";
import {
  fail, json, logActivity, parseBody, preflight, profileSchema,
  serializeCollege, serializeUser,
} from "@/lib/server/api";
import { authCookie, hashPassword, signToken, uniqueCodes } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const base = {
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8).max(200),
};

const schema = z.discriminatedUnion("role", [
  z.object({
    ...base, role: z.literal("tpo"),
    college: z.object({
      name: z.string().trim().min(3).max(160),
      shortName: z.string().trim().min(2).max(20),
      city: z.string().trim().min(2).max(80),
      accent: z.enum(["emerald", "sapphire", "violet", "maroon", "bronze"]).default("emerald"),
      season: z.string().trim().min(3).max(60),
      academicYear: z.string().trim().min(4).max(20),
    }),
  }),
  z.object({
    ...base, role: z.literal("student"),
    joinCode: z.string().trim().min(4).max(30),
    profile: profileSchema,
  }),
  z.object({
    ...base, role: z.literal("recruiter"),
    recruiterCode: z.string().trim().min(4).max(30),
    company: z.string().trim().min(2).max(120),
  }),
]);

export async function POST(req: Request) {
  const { data, response } = await parseBody(req, schema);
  if (response) return response;

  const existing = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) return fail(req, 409, "An account with this email already exists. Try logging in.");

  const passwordHash = await hashPassword(data.password);

  if (data.role === "tpo") {
    const codes = await uniqueCodes();
    const college = await prisma.college.create({ data: { ...data.college, ...codes } });
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash, role: "TPO", collegeId: college.id },
    });
    await logActivity(college.id, "system", data.name, `${college.name} workspace created by ${data.name}`);
    const token = await signToken(user.id);
    return json(req, {
      token, user: serializeUser(user), college: serializeCollege(college, "TPO"),
    }, 201, { "Set-Cookie": authCookie(token) });
  }

  if (data.role === "student") {
    const college = await prisma.college.findUnique({
      where: { joinCode: data.joinCode.toUpperCase() },
    });
    if (!college) return fail(req, 400, "That student join code is not valid. Check it with your placement cell.");

    // Claim an imported record with the same email in this college, if present.
    const imported = await prisma.importedStudent.findFirst({
      where: { collegeId: college.id, email: data.email, claimedByUserId: null },
    });
    const p = data.profile;
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash, role: "STUDENT", collegeId: college.id },
    });
    await prisma.studentProfile.create({
      data: {
        userId: user.id, collegeId: college.id,
        branch: p.branch, cgpa: p.cgpa, backlogs: p.backlogs,
        skills: p.skills.length ? p.skills : (imported?.skills ?? []),
        resumeVersions: p.resumeVersions?.length ? p.resumeVersions : ["Resume v1"],
        graduationYear: p.graduationYear,
        rollNo: p.rollNo ?? imported?.rollNo ?? null,
        phone: p.phone ?? null,
      },
    });
    if (imported) {
      await prisma.importedStudent.update({
        where: { id: imported.id }, data: { claimedByUserId: user.id },
      });
    }
    await logActivity(college.id, "system", data.name, `${data.name} joined as a student (${p.branch})`);
    const token = await signToken(user.id);
    return json(req, {
      token, user: serializeUser(user), college: serializeCollege(college, "STUDENT"),
    }, 201, { "Set-Cookie": authCookie(token) });
  }

  const college = await prisma.college.findUnique({
    where: { recruiterCode: data.recruiterCode.toUpperCase() },
  });
  if (!college) return fail(req, 400, "That recruiter code is not valid. Check it with the placement cell.");
  const user = await prisma.user.create({
    data: {
      name: data.name, email: data.email, passwordHash,
      role: "RECRUITER", collegeId: college.id, company: data.company,
    },
  });
  await logActivity(college.id, "system", data.name, `${data.name} joined as recruiter for ${data.company}`);
  const token = await signToken(user.id);
  return json(req, {
    token, user: serializeUser(user), college: serializeCollege(college, "RECRUITER"),
  }, 201, { "Set-Cookie": authCookie(token) });
}
