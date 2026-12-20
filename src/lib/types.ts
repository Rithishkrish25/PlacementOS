export type Branch = "CSE" | "AI & DS" | "IT" | "ECE" | "EEE" | "MECH";
export type Role = "student" | "tpo" | "recruiter";
export type Stage =
  | "Applied" | "Shortlisted" | "Aptitude" | "Coding"
  | "Technical" | "HR" | "Offer" | "Rejected";

export const STAGES: Stage[] = [
  "Applied", "Shortlisted", "Aptitude", "Coding", "Technical", "HR", "Offer",
];

export interface Student {
  id: string;
  userId?: string;
  phone?: string;
  imported?: boolean;
  name: string;
  branch: Branch;
  cgpa: number;
  backlogs: number;
  skills: string[];
  resumeVersions: string[];
  profileComplete: number; // 0-100
  graduationYear: number;
  rollNo?: string;
  email?: string;
}

export interface Drive {
  id: string;
  company: string;
  role: string;
  location: string;
  workMode: "On-site" | "Hybrid" | "Remote";
  packageMin: number; // LPA
  packageMax: number; // LPA
  deadline: string; // ISO date
  driveDate: string; // ISO date
  minCgpa: number;
  branches: Branch[];
  maxBacklogs: number;
  rounds: string[];
  skills: string[];
  openings: number;
  about: string;
  status: string;
}

export interface Application {
  id: string;
  studentId: string;
  driveId: string;
  stage: Stage;
  resumeVersion: string;
  appliedAt: string; // ISO
  history: { stage: Stage; at: string; note?: string }[];
}

export type OfferStatus = "released" | "accepted" | "declined" | "pending";

export interface Offer {
  id: string;
  studentId: string;
  driveId: string;
  ctc: number; // LPA
  joining: string;
  bondYears: number;
  location: string;
  role: string;
  status: OfferStatus;
}

export interface ActivityEvent {
  id: string;
  at: string;
  actor: string;
  kind: "apply" | "advance" | "reject" | "drive" | "offer" | "system" | "announcement" | "import";
  message: string;
}

export interface Experience {
  id: string;
  companyType: string;
  role: string;
  round: string;
  topic: string;
  question: string;
  tip: string;
  difficulty: "Easy" | "Medium" | "Hard";
  authorName?: string;
  at?: string;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  collegeId: string;
  company?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  kind: string;
  at: string;
  read: boolean;
}

/* ---------- White-label college settings (the sale feature) ---------- */

export type AccentKey = "emerald" | "sapphire" | "violet" | "maroon" | "bronze";

export interface AccentTheme {
  key: AccentKey;
  label: string;
  brand: string;
  brandDark: string;
  brandSoft: string;
}

export const ACCENTS: AccentTheme[] = [
  { key: "emerald", label: "Emerald", brand: "#0a8a5f", brandDark: "#076e4c", brandSoft: "#e3f4ec" },
  { key: "sapphire", label: "Sapphire", brand: "#2456a6", brandDark: "#1a4180", brandSoft: "#e3ecfa" },
  { key: "violet", label: "Violet", brand: "#6d3ba3", brandDark: "#552c80", brandSoft: "#f0e8fa" },
  { key: "maroon", label: "Maroon", brand: "#9b2c4a", brandDark: "#7a2139", brandSoft: "#fae7ec" },
  { key: "bronze", label: "Bronze", brand: "#a86f14", brandDark: "#85560e", brandSoft: "#faf0dc" },
];

export const accentTheme = (key: AccentKey): AccentTheme =>
  ACCENTS.find((a) => a.key === key) ?? ACCENTS[0];

export interface CollegeSettings {
  id?: string;
  joinCode?: string;
  recruiterCode?: string;
  name: string;
  shortName: string;
  city: string;
  accent: AccentKey;
  season: string;
  academicYear: string;
}

/* ---------- Announcements ---------- */

export type AudienceType = "all" | "branch" | "drive";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audienceType: AudienceType;
  audienceValue?: string; // branch name or drive id
  priority: "normal" | "high";
  at: string; // ISO
  readBy: string[]; // student ids
}
