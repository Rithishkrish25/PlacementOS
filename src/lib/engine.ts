import { differenceInCalendarDays, format, parseISO } from "date-fns";
import type { Announcement, Application, Drive, Offer, Stage, Student } from "./types";
import { STAGES } from "./types";

/* ---------- Eligibility engine ---------- */

export interface Eligibility {
  eligible: boolean;
  reasons: string[]; // why not (empty when eligible)
  checks: { label: string; ok: boolean; detail: string }[];
}

export function checkEligibility(
  student: Pick<Student, "cgpa" | "branch" | "backlogs">,
  drive: Drive,
): Eligibility {
  const checks = [
    {
      label: "CGPA",
      ok: student.cgpa >= drive.minCgpa,
      detail: student.cgpa >= drive.minCgpa
        ? `${student.cgpa.toFixed(1)} meets the ${drive.minCgpa.toFixed(1)} minimum`
        : `CGPA ${student.cgpa.toFixed(1)} is below the ${drive.minCgpa.toFixed(1)} minimum`,
    },
    {
      label: "Branch",
      ok: drive.branches.includes(student.branch),
      detail: drive.branches.includes(student.branch)
        ? `${student.branch} is an eligible branch`
        : `${student.branch} is not in ${drive.branches.join(", ")}`,
    },
    {
      label: "Backlogs",
      ok: student.backlogs <= drive.maxBacklogs,
      detail: student.backlogs <= drive.maxBacklogs
        ? `${student.backlogs} backlog(s), limit is ${drive.maxBacklogs}`
        : `${student.backlogs} backlogs exceed the limit of ${drive.maxBacklogs}`,
    },
  ];
  const reasons = checks.filter((c) => !c.ok).map((c) => c.detail);
  return { eligible: reasons.length === 0, reasons, checks };
}

/* ---------- Match score (explainable) ---------- */

export interface MatchScore {
  total: number; // 0-100
  eligibilityPts: number; // /40
  skillPts: number; // /40
  cgpaPts: number; // /20
  matchedSkills: string[];
  missingSkills: string[];
  label: "Excellent match" | "Strong match" | "Possible match" | "Not eligible";
}

export function matchScore(student: Student, drive: Drive): MatchScore {
  const elig = checkEligibility(student, drive);
  const matched = drive.skills.filter((s) => student.skills.includes(s));
  const missing = drive.skills.filter((s) => !student.skills.includes(s));
  const eligibilityPts = elig.eligible ? 40 : Math.round((elig.checks.filter((c) => c.ok).length / 3) * 25);
  const skillPts = drive.skills.length ? Math.round((matched.length / drive.skills.length) * 40) : 40;
  const headroom = Math.max(0, student.cgpa - drive.minCgpa);
  const cgpaPts = Math.min(20, Math.round(8 + headroom * 8));
  const total = Math.min(100, eligibilityPts + skillPts + cgpaPts);
  const label = !elig.eligible ? "Not eligible"
    : total >= 85 ? "Excellent match" : total >= 70 ? "Strong match" : "Possible match";
  return { total, eligibilityPts, skillPts, cgpaPts, matchedSkills: matched, missingSkills: missing, label };
}

/* ---------- Dates ---------- */

export const daysLeft = (iso: string) => differenceInCalendarDays(parseISO(iso), new Date());
export const fmtDate = (iso: string) => format(parseISO(iso), "d MMM yyyy");
export const deadlineLabel = (iso: string) => {
  const d = daysLeft(iso);
  if (d < 0) return "Closed";
  if (d === 0) return "Closes today";
  if (d === 1) return "Closes tomorrow";
  return `${d} days left`;
};

/* ---------- Prep checklist + plan generator (rule-based, honest) ---------- */

export interface PrepItem { id: string; round: string; task: string }

const ROUND_TASKS: Record<string, string[]> = {
  Aptitude: ["Practice 30 quant questions (percentages, time & work)", "Solve 15 logical-reasoning sets under a timer", "Revise number series and data interpretation"],
  Coding: ["Solve 5 array/string problems on your weakest pattern", "Revise hashmaps, two pointers and sliding window", "Do one 45-minute timed mock coding test"],
  Technical: ["Revise core concepts for the role's main stack", "Prepare to explain 2 projects end-to-end (problem → design → result)", "Revise SQL joins, indexing and normalisation"],
  HR: ["Prepare a 90-second self-introduction", "Prepare STAR stories: teamwork, failure, leadership", "Research the company and prepare 2 questions to ask"],
};

export function prepChecklist(drive: Drive, student: Student): PrepItem[] {
  const items: PrepItem[] = [];
  drive.rounds.forEach((round) => {
    (ROUND_TASKS[round] ?? ROUND_TASKS.Technical).forEach((task) =>
      items.push({ id: `${items.length}`, round, task }));
  });
  matchScore(student, drive).missingSkills.slice(0, 3).forEach((skill) =>
    items.push({ id: `${items.length}`, round: "Skill gap", task: `Learn the basics of ${skill} — it is in this drive's skill list` }));
  return items;
}

export interface PlanDay { day: number; date: string; focus: string; tasks: string[] }

export function prepPlan(drive: Drive, student: Student): PlanDay[] {
  const total = Math.min(14, Math.max(1, daysLeft(drive.driveDate)));
  const missing = matchScore(student, drive).missingSkills;
  const focusCycle = [...drive.rounds, ...(missing.length ? ["Skill gap"] : []), "Revision"];
  return Array.from({ length: total }, (_, i) => {
    const focus = i === total - 1 ? "Final revision" : focusCycle[i % focusCycle.length];
    const date = new Date();
    date.setDate(date.getDate() + i + 1);
    const tasks =
      focus === "Skill gap"
        ? missing.slice(0, 2).map((s) => `Study ${s}: core concepts + one small practice build`)
        : focus === "Final revision"
          ? ["Revise your project explanations once, out loud", "Check documents, resume copies and reporting time", "Sleep early — no new topics today"]
          : (ROUND_TASKS[focus] ?? ROUND_TASKS.Technical).slice(0, 2);
    return { day: i + 1, date: format(date, "EEE, d MMM"), focus, tasks };
  });
}

/* ---------- Analytics selectors (single source of truth) ---------- */

export const stageIndex = (s: Stage) => (s === "Rejected" ? -1 : STAGES.indexOf(s));
export const reachedStage = (a: Application, s: Stage) =>
  a.stage !== "Rejected" && stageIndex(a.stage) >= stageIndex(s);

export function funnel(applications: Application[]) {
  return STAGES.map((stage) => ({
    stage,
    count: applications.filter((a) => reachedStage(a, stage)).length,
  }));
}

export function branchStats(students: Student[], applications: Application[], offers: Offer[] = []) {
  const branches = [...new Set(students.map((s) => s.branch))];
  const accepted = placedStudentIds(offers);
  return branches.map((branch) => {
    const ids = new Set(students.filter((s) => s.branch === branch).map((s) => s.id));
    const apps = applications.filter((a) => ids.has(a.studentId));
    const placed = offers.length
      ? [...ids].filter((id) => accepted.has(id)).length
      : new Set(apps.filter((a) => a.stage === "Offer").map((a) => a.studentId)).size;
    return {
      branch, students: ids.size, placed,
      applied: new Set(apps.map((a) => a.studentId)).size,
      pct: ids.size ? Math.round((placed / ids.size) * 100) : 0,
    };
  }).sort((a, b) => b.pct - a.pct);
}

export function packageDistribution(drives: Drive[]) {
  const buckets = [
    { range: "₹4–6 LPA", min: 4, max: 6 }, { range: "₹6–8 LPA", min: 6, max: 8 },
    { range: "₹8–10 LPA", min: 8, max: 10 }, { range: "₹10–12 LPA", min: 10, max: 12 },
    { range: "₹12+ LPA", min: 12, max: 99 },
  ];
  return buckets.map((b) => ({
    range: b.range,
    drives: drives.filter((d) => (d.packageMin + d.packageMax) / 2 >= b.min && (d.packageMin + d.packageMax) / 2 < b.max).length,
  }));
}

export function roundDropoff(applications: Application[]) {
  const f = funnel(applications);
  return f.map((row, i) => ({
    ...row,
    conversion: i === 0 ? 100 : f[i - 1].count ? Math.round((row.count / f[i - 1].count) * 100) : 0,
  }));
}

/* ---------- TPO insights (computed, not hard-coded) ---------- */

export interface Insight { title: string; detail: string; tone: "warn" | "good" | "info" }

export function tpoInsights(drives: Drive[], students: Student[], applications: Application[], offers: Offer[] = []): Insight[] {
  const out: Insight[] = [];
  const appliedKeys = new Set(applications.map((a) => `${a.studentId}:${a.driveId}`));

  const urgent = drives.filter((d) => daysLeft(d.deadline) >= 0 && daysLeft(d.deadline) <= 3).sort((a, b) => daysLeft(a.deadline) - daysLeft(b.deadline));
  for (const d of urgent) {
    const missing = students.filter(
      (s) => checkEligibility(s, d).eligible && !appliedKeys.has(`${s.id}:${d.id}`),
    ).length;
    if (missing > 0)
      out.push({ tone: "warn", title: `${d.company} closes in ${daysLeft(d.deadline)} day(s)`, detail: `${missing} eligible students have not applied yet. A reminder now can still convert them.` });
  }

  const bs = branchStats(students, applications, offers);
  const lagging = [...bs].sort((a, b) => a.pct - b.pct)[0];
  const leading = bs[0];
  if (lagging && leading && lagging.branch !== leading.branch)
    out.push({ tone: "info", title: `${lagging.branch} is lagging at ${lagging.pct}% placed`, detail: `${leading.branch} leads at ${leading.pct}%. Consider a branch-specific prep session or more core-company drives.` });

  for (const d of drives) {
    const apps = applications.filter((a) => a.driveId === d.id);
    if (apps.length >= 8) {
      const conv = Math.round((apps.filter((a) => reachedStage(a, "Technical")).length / apps.length) * 100);
      if (conv < 35)
        out.push({ tone: "warn", title: `${d.company} has low round conversion (${conv}%)`, detail: `${apps.length} applied but few reach Technical. Check aptitude/coding difficulty or eligibility fit.` });
    }
  }

  const placed = offers.length ? placedStudentIds(offers).size
    : new Set(applications.filter((a) => a.stage === "Offer").map((a) => a.studentId)).size;
  const awaiting = offers.filter((o) => o.status !== "accepted").length;
  if (awaiting > 0)
    out.push({ tone: "info", title: `${awaiting} offer(s) awaiting acceptance`, detail: "Students have not accepted yet. A follow-up call can convert these into confirmed placements." });
  out.push({ tone: "good", title: `${placed} of ${students.length} students have accepted an offer`, detail: students.length ? `${Math.round((placed / students.length) * 100)}% placement so far across ${drives.length} drives.` : "Share your join code or import students to get started." });
  return out.slice(0, 5);
}

/* ---------- Offer scoring ---------- */

export function offerScore(ctc: number, bondYears: number, location: string) {
  const ctcPts = Math.min(60, Math.round(ctc * 4));
  const bondPts = bondYears === 0 ? 25 : bondYears === 1 ? 12 : 4;
  const locPts = location === "Remote" ? 15 : ["Chennai", "Rajapalayam", "Madurai", "Coimbatore"].includes(location) ? 12 : 8;
  return { total: ctcPts + bondPts + locPts, ctcPts, bondPts, locPts };
}

/* ---------- Placed = accepted offer (single definition everywhere) ---------- */


export const placedStudentIds = (offers: Offer[]) =>
  new Set(offers.filter((o) => o.status === "accepted").map((o) => o.studentId));

export const offerStats = (offers: Offer[]) => {
  const ctcs = offers.map((o) => o.ctc).sort((a, b) => a - b);
  const median = ctcs.length
    ? ctcs.length % 2 ? ctcs[(ctcs.length - 1) / 2] : (ctcs[ctcs.length / 2 - 1] + ctcs[ctcs.length / 2]) / 2
    : 0;
  return {
    count: offers.length,
    accepted: offers.filter((o) => o.status === "accepted").length,
    released: offers.filter((o) => o.status === "released").length,
    pending: offers.filter((o) => o.status === "pending").length,
    highest: ctcs.length ? ctcs[ctcs.length - 1] : 0,
    lowest: ctcs.length ? ctcs[0] : 0,
    average: ctcs.length ? ctcs.reduce((n, c) => n + c, 0) / ctcs.length : 0,
    median,
  };
};

/* ---------- Announcement targeting ---------- */

export function announcementForStudent(
  ann: Announcement, student: Student, drives: Drive[], applications: Application[],
): boolean {
  if (ann.audienceType === "all") return true;
  if (ann.audienceType === "branch") return student.branch === ann.audienceValue;
  const drive = drives.find((d) => d.id === ann.audienceValue);
  if (!drive) return false;
  return checkEligibility(student, drive).eligible ||
    applications.some((a) => a.studentId === student.id && a.driveId === drive.id);
}

export function audienceLabel(ann: Announcement, drives: Drive[]): string {
  if (ann.audienceType === "all") return "All students";
  if (ann.audienceType === "branch") return `${ann.audienceValue} branch`;
  const d = drives.find((x) => x.id === ann.audienceValue);
  return d ? `Eligible for ${d.company}` : "Drive audience";
}

/* ---------- Placement calendar (derived from drives) ---------- */

export interface CalendarEvent {
  id: string;
  date: string; // ISO date
  kind: "deadline" | "drive" | "round";
  title: string;
  detail: string;
  driveId: string;
  company: string;
}

export function calendarEvents(drives: Drive[]): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const d of drives) {
    events.push({
      id: `${d.id}-deadline`, date: d.deadline, kind: "deadline", driveId: d.id, company: d.company,
      title: `${d.company} applications close`,
      detail: `${d.role} · ₹${d.packageMin}–${d.packageMax} LPA · CGPA ≥ ${d.minCgpa.toFixed(1)}`,
    });
    events.push({
      id: `${d.id}-drive`, date: d.driveDate, kind: "drive", driveId: d.id, company: d.company,
      title: `${d.company} drive day`,
      detail: `${d.role} · ${d.location} · ${d.rounds.length} rounds`,
    });
    d.rounds.forEach((round, i) => {
      const dt = new Date(`${d.driveDate}T00:00:00`);
      dt.setDate(dt.getDate() + i * 2);
      events.push({
        id: `${d.id}-round-${i}`, date: dt.toISOString().slice(0, 10), kind: "round",
        driveId: d.id, company: d.company,
        title: `${d.company} — ${round} round`,
        detail: `Round ${i + 1} of ${d.rounds.length} · ${d.role}`,
      });
    });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------- CSV helpers ---------- */

export const csvEscape = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;

export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const body = [header.map(csvEscape).join(","), ...rows.map((r) => r.map(csvEscape).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Minimal CSV parser: handles quoted cells and commas inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const src = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { row.push(cell.trim()); cell = ""; if (row.some((c) => c !== "")) rows.push(row); row = []; }
    else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}
