import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "./db";
import type { SessionUser } from "./auth";

/* ---------------- CORS (Angular frontend + local dev) ---------------- */

const ALLOWED_ORIGINS = new Set([
  "https://placement-os-angular-pheonix17.vercel.app",
  "https://placement-os-pheonix17.vercel.app",
]);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowed =
    ALLOWED_ORIGINS.has(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (!allowed) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

export function json(req: Request, body: unknown, status = 200, extra?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { ...corsHeaders(req), ...extra } });
}

export const fail = (req: Request, status: number, error: string) =>
  json(req, { error }, status);

export function preflight(req: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}

/** Parse + validate a JSON body. Returns { data } or { response } to return. */
export async function parseBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T,
): Promise<{ data: z.infer<T>; response?: never } | { data?: never; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { response: fail(req, 400, "Request body must be valid JSON.") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.join(".");
    return {
      response: fail(req, 400, first ? `${path ? `${path}: ` : ""}${first.message}` : "Invalid input."),
    };
  }
  return { data: parsed.data };
}

/* ---------------- Shared Zod pieces ---------------- */

export const branchEnum = z.enum(["CSE", "AI & DS", "IT", "ECE", "EEE", "MECH"]);
export const stageEnum = z.enum([
  "Applied", "Shortlisted", "Aptitude", "Coding", "Technical", "HR", "Offer", "Rejected",
]);
export const STAGE_ORDER = [
  "Applied", "Shortlisted", "Aptitude", "Coding", "Technical", "HR", "Offer",
] as const;

export const profileSchema = z.object({
  branch: branchEnum,
  cgpa: z.number().min(0).max(10),
  backlogs: z.number().int().min(0).max(50).default(0),
  skills: z.array(z.string().trim().min(1).max(60)).max(40).default([]),
  graduationYear: z.number().int().min(2020).max(2040),
  rollNo: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(20).optional(),
  resumeVersions: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
});

export const driveSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  location: z.string().trim().min(1).max(120),
  workMode: z.enum(["On-site", "Hybrid", "Remote"]),
  packageMin: z.number().min(0).max(500),
  packageMax: z.number().min(0).max(500),
  deadline: z.string().min(8).max(40),
  driveDate: z.string().min(8).max(40),
  minCgpa: z.number().min(0).max(10),
  branches: z.array(branchEnum).min(1),
  maxBacklogs: z.number().int().min(0).max(50).default(0),
  rounds: z.array(z.string().trim().min(1).max(40)).min(1).max(10),
  skills: z.array(z.string().trim().min(1).max(60)).max(40).default([]),
  openings: z.number().int().min(1).max(100000).default(1),
  about: z.string().trim().max(4000).default(""),
  status: z.enum(["open", "closed"]).default("open"),
});

/* ---------------- Serializers (API shapes) ---------------- */

type CollegeRow = SessionUser["college"];
type UserRow = { id: string; name: string; email: string; role: string; collegeId: string; company: string | null };

export const roleOut = (role: string) => role.toLowerCase();
export const stageOut = (stage: string) =>
  stage.charAt(0) + stage.slice(1).toLowerCase();
export const stageIn = (stage: string) => stage.toUpperCase() as
  "APPLIED" | "SHORTLISTED" | "APTITUDE" | "CODING" | "TECHNICAL" | "HR" | "OFFER" | "REJECTED";

export function serializeUser(u: UserRow) {
  return {
    id: u.id, name: u.name, email: u.email,
    role: roleOut(u.role), collegeId: u.collegeId,
    ...(u.company ? { company: u.company } : {}),
  };
}

export function serializeCollege(c: CollegeRow, forRole?: string) {
  const base = {
    id: c.id, name: c.name, shortName: c.shortName, city: c.city,
    accent: c.accent, season: c.season, academicYear: c.academicYear,
  };
  // Invite codes are only ever returned to the college's own TPO.
  return forRole === "TPO"
    ? { ...base, joinCode: c.joinCode, recruiterCode: c.recruiterCode }
    : base;
}

interface ProfileRow {
  id: string; userId: string; branch: string; cgpa: number; backlogs: number;
  skills: string[]; resumeVersions: string[]; graduationYear: number;
  rollNo: string | null; phone: string | null;
  user?: { name: string; email: string };
}

export function profileComplete(p: {
  branch: string; cgpa: number; skills: string[]; resumeVersions: string[];
  rollNo?: string | null; phone?: string | null;
}) {
  let score = 40;
  if (p.skills.length >= 3) score += 20; else if (p.skills.length) score += 10;
  if (p.resumeVersions.length) score += 15;
  if (p.rollNo) score += 10;
  if (p.phone) score += 10;
  if (p.cgpa > 0) score += 5;
  return Math.min(100, score);
}

export function serializeStudent(p: ProfileRow) {
  return {
    id: p.id, userId: p.userId,
    name: p.user?.name ?? "Student", email: p.user?.email,
    branch: p.branch, cgpa: p.cgpa, backlogs: p.backlogs,
    skills: p.skills, resumeVersions: p.resumeVersions,
    profileComplete: profileComplete(p),
    graduationYear: p.graduationYear,
    ...(p.rollNo ? { rollNo: p.rollNo } : {}),
    ...(p.phone ? { phone: p.phone } : {}),
  };
}

export function serializeImported(s: {
  id: string; name: string; email: string | null; branch: string; cgpa: number;
  backlogs: number; skills: string[]; graduationYear: number; rollNo: string | null;
}) {
  return {
    id: s.id, name: s.name, ...(s.email ? { email: s.email } : {}),
    branch: s.branch, cgpa: s.cgpa, backlogs: s.backlogs, skills: s.skills,
    resumeVersions: [], profileComplete: 30, graduationYear: s.graduationYear,
    ...(s.rollNo ? { rollNo: s.rollNo } : {}), imported: true,
  };
}

export function serializeDrive(d: {
  id: string; company: string; role: string; location: string; workMode: string;
  packageMin: number; packageMax: number; deadline: Date; driveDate: Date;
  minCgpa: number; branches: string[]; maxBacklogs: number; rounds: string[];
  skills: string[]; openings: number; about: string; status: string;
}) {
  return {
    id: d.id, company: d.company, role: d.role, location: d.location,
    workMode: d.workMode, packageMin: d.packageMin, packageMax: d.packageMax,
    deadline: d.deadline.toISOString().slice(0, 10),
    driveDate: d.driveDate.toISOString().slice(0, 10),
    minCgpa: d.minCgpa, branches: d.branches, maxBacklogs: d.maxBacklogs,
    rounds: d.rounds, skills: d.skills, openings: d.openings,
    about: d.about, status: d.status,
  };
}

export function serializeApplication(a: {
  id: string; studentId: string; driveId: string; stage: string;
  resumeVersion: string; appliedAt: Date;
  events?: { stage: string; at: Date; note: string | null }[];
}) {
  return {
    id: a.id, studentId: a.studentId, driveId: a.driveId,
    stage: stageOut(a.stage), resumeVersion: a.resumeVersion,
    appliedAt: a.appliedAt.toISOString(),
    history: (a.events ?? []).map((e) => ({
      stage: stageOut(e.stage), at: e.at.toISOString(),
      ...(e.note ? { note: e.note } : {}),
    })),
  };
}

export function serializeOffer(o: {
  id: string; studentId: string; driveId: string; ctc: number; joining: Date;
  bondYears: number; location: string; role: string; status: string;
}) {
  return {
    id: o.id, studentId: o.studentId, driveId: o.driveId, ctc: o.ctc,
    joining: o.joining.toISOString().slice(0, 10), bondYears: o.bondYears,
    location: o.location, role: o.role, status: o.status.toLowerCase(),
  };
}

export function serializeAnnouncement(a: {
  id: string; title: string; body: string; audienceType: string;
  audienceValue: string | null; priority: string; at: Date; readBy: string[];
}) {
  return {
    id: a.id, title: a.title, body: a.body, audienceType: a.audienceType,
    ...(a.audienceValue ? { audienceValue: a.audienceValue } : {}),
    priority: a.priority, at: a.at.toISOString(), readBy: a.readBy,
  };
}

/* ---------------- Notifications + activity ---------------- */

export async function notify(userIds: string[], title: string, body: string, kind = "info") {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!ids.length) return;
  await prisma.notification.createMany({
    data: ids.map((userId) => ({ userId, title, body, kind })),
  });
}

export async function logActivity(collegeId: string, kind: string, actor: string, message: string) {
  await prisma.activityLog.create({ data: { collegeId, kind, actor, message } });
}

export async function tpoUserIds(collegeId: string) {
  const rows = await prisma.user.findMany({
    where: { collegeId, role: "TPO" }, select: { id: true },
  });
  return rows.map((r) => r.id);
}

export const isEligible = (
  s: { cgpa: number; branch: string; backlogs: number },
  d: { minCgpa: number; branches: string[]; maxBacklogs: number },
) => s.cgpa >= d.minCgpa && d.branches.includes(s.branch) && s.backlogs <= d.maxBacklogs;
