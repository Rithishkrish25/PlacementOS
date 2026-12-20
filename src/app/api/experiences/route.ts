import { z } from "zod";
import { fail, json, parseBody, preflight } from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  companyType: z.string().trim().min(2).max(80),
  role: z.string().trim().min(2).max(120),
  round: z.string().trim().min(2).max(60),
  topic: z.string().trim().min(2).max(80),
  question: z.string().trim().min(5).max(1000),
  tip: z.string().trim().min(2).max(1000),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Medium"),
});

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  if (user.role === "RECRUITER") return fail(req, 403, "Recruiters cannot post interview experiences.");
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  const exp = await prisma.experience.create({
    data: { ...data, collegeId: user.collegeId, authorId: user.id },
  });
  return json(req, {
    experience: {
      id: exp.id, companyType: exp.companyType, role: exp.role, round: exp.round,
      topic: exp.topic, question: exp.question, tip: exp.tip,
      difficulty: exp.difficulty, authorName: user.name, at: exp.at.toISOString(),
    },
  }, 201);
}
