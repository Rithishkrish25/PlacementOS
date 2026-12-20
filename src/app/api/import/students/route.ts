import { z } from "zod";
import { branchEnum, fail, json, logActivity, parseBody, preflight } from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  rows: z.array(z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email().max(200).optional(),
    branch: branchEnum,
    cgpa: z.number().min(0).max(10),
    backlogs: z.number().int().min(0).max(50).default(0),
    skills: z.array(z.string().trim().min(1).max(60)).max(40).default([]),
    graduationYear: z.number().int().min(2020).max(2040),
    rollNo: z.string().trim().max(40).optional(),
  })).min(1).max(1000),
});

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role !== "TPO") return fail(req, 403, "Only the placement cell (TPO) can import students.");
  const { data, response } = await parseBody(req, schema);
  if (response) return response;

  const [profiles, imported] = await Promise.all([
    prisma.studentProfile.findMany({
      where: { collegeId: user.collegeId },
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.importedStudent.findMany({ where: { collegeId: user.collegeId } }),
  ]);
  const seenEmails = new Set<string>();
  const seenNames = new Set<string>();
  for (const p of profiles) {
    seenEmails.add(p.user.email.toLowerCase());
    seenNames.add(p.user.name.toLowerCase());
  }
  for (const s of imported) {
    if (s.email) seenEmails.add(s.email.toLowerCase());
    seenNames.add(s.name.toLowerCase());
  }

  const fresh = [];
  let skipped = 0;
  for (const row of data.rows) {
    const emailKey = row.email?.toLowerCase();
    const nameKey = row.name.toLowerCase();
    if ((emailKey && seenEmails.has(emailKey)) || seenNames.has(nameKey)) {
      skipped++;
      continue;
    }
    if (emailKey) seenEmails.add(emailKey);
    seenNames.add(nameKey);
    fresh.push({
      collegeId: user.collegeId, name: row.name, email: row.email ?? null,
      branch: row.branch, cgpa: row.cgpa, backlogs: row.backlogs,
      skills: row.skills, graduationYear: row.graduationYear,
      rollNo: row.rollNo ?? null,
    });
  }
  if (fresh.length) await prisma.importedStudent.createMany({ data: fresh });
  if (fresh.length) {
    await logActivity(user.collegeId, "import", user.name,
      `${fresh.length} student(s) imported via CSV`);
  }
  return json(req, { imported: fresh.length, skipped });
}
