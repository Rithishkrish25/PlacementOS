"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, Briefcase, Building2, CheckCircle2, GraduationCap, KeyRound, ShieldCheck,
} from "lucide-react";
import type { Role } from "@/lib/types";
import { Logo } from "./shell";
import { Toasts } from "./ui";

async function postJson(path: string, body: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}

function AuthShell({ title, sub, children, footer }: {
  title: string; sub: string; children: React.ReactNode; footer: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-ivory">
      <div className="mx-auto grid min-h-screen max-w-[1180px] lg:grid-cols-2">
        <section className="relative hidden overflow-hidden p-10 lg:flex lg:flex-col"
          style={{ background: "linear-gradient(160deg, #10283f, var(--color-ink) 55%, #0a2e22)" }}>
          <Logo light />
          <div className="mt-auto">
            <h2 className="font-display text-[34px] font-extrabold leading-tight text-[#f4f1e8]">
              Campus placements,<br /><span className="text-brand">finally organised.</span>
            </h2>
            <ul className="mt-6 space-y-3 text-[15px] text-[#c9d8e4]">
              {[
                "One workspace per college — students, drives and offers in one place",
                "Eligibility and match scores computed from real student profiles",
                "Every stage change notifies the student instantly",
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#5fd3a5]" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-8 flex items-center gap-2 text-[13px] text-[#8fb3a4]">
              <ShieldCheck size={15} /> Your college data stays private to your college workspace.
            </p>
          </div>
        </section>
        <section className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-[520px]">
            <div className="mb-6 lg:hidden"><Logo /></div>
            <h1 className="font-display text-[28px] font-extrabold leading-tight text-ink">{title}</h1>
            <p className="mt-1.5 text-[15px] text-muted">{sub}</p>
            <div className="mt-6">{children}</div>
            <p className="mt-6 text-sm text-muted">{footer}</p>
          </div>
        </section>
      </div>
      <Toasts />
    </div>
  );
}

function ErrorBox({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">
      {error}
    </p>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <AuthShell
      title="Welcome back"
      sub="Log in to your college workspace."
      footer={<>New to PlacementOS? <Link href="/signup" className="font-semibold text-brand-dark underline underline-offset-2">Create your workspace or join with a code</Link></>}
    >
      <form className="card space-y-4 p-5 sm:p-6" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setError(null);
        try {
          const data = await postJson("/api/auth/login", { email, password });
          router.push(`/${data.user.role}`);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Login failed.");
          setBusy(false);
        }
      }}>
        <div>
          <label className="lbl" htmlFor="login-email">Email</label>
          <input id="login-email" className="input" type="email" required autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
        </div>
        <div>
          <label className="lbl" htmlFor="login-password">Password</label>
          <input id="login-password" className="input" type="password" required autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
        </div>
        <ErrorBox error={error} />
        <button type="submit" className="btn btn-brand w-full py-3 text-[15px]" disabled={busy}>
          {busy ? "Logging in…" : <>Log in <ArrowRight size={16} /></>}
        </button>
      </form>
    </AuthShell>
  );
}

const ROLES: { key: Role; label: string; icon: React.ReactNode; detail: string }[] = [
  { key: "tpo", label: "Placement Cell (TPO)", icon: <Building2 size={20} />, detail: "Create your college workspace" },
  { key: "student", label: "Student", icon: <GraduationCap size={20} />, detail: "Join with your college code" },
  { key: "recruiter", label: "Recruiter", icon: <Briefcase size={20} />, detail: "Join with a recruiter code" },
];

export function SignupForm() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("tpo");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState({
    name: "", email: "", password: "",
    collegeName: "", shortName: "", city: "", accent: "emerald",
    season: "Placement Season 2026–27", academicYear: "2026–27",
    joinCode: "", branch: "CSE", cgpa: "", backlogs: "0", skills: "",
    graduationYear: String(new Date().getFullYear() + 1), rollNo: "", phone: "",
    recruiterCode: "", company: "",
  });
  const set = (k: keyof typeof f) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const base = { name: f.name.trim(), email: f.email.trim(), password: f.password };
      const body = role === "tpo"
        ? {
            ...base, role,
            college: {
              name: f.collegeName.trim(), shortName: f.shortName.trim().toUpperCase(),
              city: f.city.trim(), accent: f.accent, season: f.season,
              academicYear: f.academicYear,
            },
          }
        : role === "student"
          ? {
              ...base, role, joinCode: f.joinCode.trim().toUpperCase(),
              profile: {
                branch: f.branch, cgpa: Number(f.cgpa), backlogs: Number(f.backlogs),
                skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean),
                graduationYear: Number(f.graduationYear),
                ...(f.rollNo.trim() ? { rollNo: f.rollNo.trim() } : {}),
                ...(f.phone.trim() ? { phone: f.phone.trim() } : {}),
              },
            }
          : { ...base, role, recruiterCode: f.recruiterCode.trim().toUpperCase(), company: f.company.trim() };
      const data = await postJson("/api/auth/signup", body);
      router.push(`/${data.user.role}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed.");
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Get started with PlacementOS"
      sub="Placement cells create a workspace in a minute. Students and recruiters join with the code their college shared."
      footer={<>Already have an account? <Link href="/login" className="font-semibold text-brand-dark underline underline-offset-2">Log in</Link></>}
    >
      <div className="mb-4 grid grid-cols-3 gap-2" role="tablist" aria-label="I am a">
        {ROLES.map((r) => (
          <button key={r.key} role="tab" aria-selected={role === r.key} onClick={() => setRole(r.key)}
            className={`rounded-2xl border-2 p-3 text-left transition ${
              role === r.key ? "border-brand bg-brand-soft" : "border-line bg-white hover:border-muted"}`}>
            <span className={role === r.key ? "text-brand-dark" : "text-muted"}>{r.icon}</span>
            <span className="mt-1.5 block text-[13px] font-bold leading-tight text-ink">{r.label}</span>
            <span className="mt-0.5 block text-[11px] leading-snug text-muted">{r.detail}</span>
          </button>
        ))}
      </div>

      <form className="card space-y-4 p-5 sm:p-6" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="lbl" htmlFor="su-name">Your name *</label>
            <input id="su-name" className="input" required autoComplete="name"
              value={f.name} onChange={set("name")} placeholder="Full name" />
          </div>
          <div>
            <label className="lbl" htmlFor="su-email">Email *</label>
            <input id="su-email" className="input" type="email" required autoComplete="email"
              value={f.email} onChange={set("email")} placeholder="you@college.edu" />
          </div>
          <div className="sm:col-span-2">
            <label className="lbl" htmlFor="su-password">Password * (at least 8 characters)</label>
            <input id="su-password" className="input" type="password" required minLength={8}
              autoComplete="new-password" value={f.password} onChange={set("password")}
              placeholder="Choose a password" />
          </div>
        </div>

        {role === "tpo" && (
          <div className="space-y-4 border-t border-line pt-4">
            <p className="flex items-center gap-2 text-sm font-bold text-ink">
              <Building2 size={16} className="text-brand-dark" /> Your college workspace
            </p>
            <div>
              <label className="lbl" htmlFor="su-college">College name *</label>
              <input id="su-college" className="input" required value={f.collegeName}
                onChange={set("collegeName")} placeholder="e.g. Ramco Institute of Technology" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="lbl" htmlFor="su-short">Short name *</label>
                <input id="su-short" className="input" required maxLength={10} value={f.shortName}
                  onChange={set("shortName")} placeholder="e.g. RIT" />
              </div>
              <div>
                <label className="lbl" htmlFor="su-city">City *</label>
                <input id="su-city" className="input" required value={f.city}
                  onChange={set("city")} placeholder="e.g. Rajapalayam" />
              </div>
              <div>
                <label className="lbl" htmlFor="su-season">Placement season</label>
                <select id="su-season" className="input" value={f.season} onChange={set("season")}>
                  {["Placement Season 2025–26", "Placement Season 2026–27", "Placement Season 2027–28"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="lbl" htmlFor="su-year">Academic year</label>
                <select id="su-year" className="input" value={f.academicYear} onChange={set("academicYear")}>
                  {["2025–26", "2026–27", "2027–28"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="lbl" htmlFor="su-accent">Accent colour</label>
                <select id="su-accent" className="input" value={f.accent} onChange={set("accent")}>
                  <option value="emerald">Emerald</option>
                  <option value="sapphire">Sapphire</option>
                  <option value="violet">Violet</option>
                  <option value="maroon">Maroon</option>
                  <option value="bronze">Bronze</option>
                </select>
              </div>
            </div>
            <p className="rounded-2xl bg-brand-soft px-4 py-3 text-[13px] leading-relaxed text-brand-dark">
              After sign-up you get a <strong>student join code</strong> and a <strong>recruiter code</strong> —
              share them and your whole season runs from one place.
            </p>
          </div>
        )}

        {role === "student" && (
          <div className="space-y-4 border-t border-line pt-4">
            <div>
              <label className="lbl" htmlFor="su-joincode">
                <span className="inline-flex items-center gap-1"><KeyRound size={12} /> Student join code *</span>
              </label>
              <input id="su-joincode" className="input font-mono uppercase tracking-wider" required
                value={f.joinCode} onChange={set("joinCode")} placeholder="XXXX-XXXX" />
              <p className="mt-1 text-xs text-muted">Your placement cell shares this code. It links you to your college workspace.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="lbl" htmlFor="su-branch">Branch *</label>
                <select id="su-branch" className="input" value={f.branch} onChange={set("branch")}>
                  {["CSE", "AI & DS", "IT", "ECE", "EEE", "MECH"].map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="lbl" htmlFor="su-cgpa">CGPA * (0–10)</label>
                <input id="su-cgpa" className="input" type="number" step="0.01" min={0} max={10} required
                  value={f.cgpa} onChange={set("cgpa")} placeholder="e.g. 8.2" />
              </div>
              <div>
                <label className="lbl" htmlFor="su-backlogs">Active backlogs</label>
                <input id="su-backlogs" className="input" type="number" min={0} max={50}
                  value={f.backlogs} onChange={set("backlogs")} />
              </div>
              <div>
                <label className="lbl" htmlFor="su-grad">Graduation year *</label>
                <input id="su-grad" className="input" type="number" min={2020} max={2040} required
                  value={f.graduationYear} onChange={set("graduationYear")} />
              </div>
              <div>
                <label className="lbl" htmlFor="su-roll">Roll number</label>
                <input id="su-roll" className="input" value={f.rollNo} onChange={set("rollNo")} />
              </div>
              <div>
                <label className="lbl" htmlFor="su-phone">Phone</label>
                <input id="su-phone" className="input" type="tel" autoComplete="tel"
                  value={f.phone} onChange={set("phone")} />
              </div>
              <div className="sm:col-span-2">
                <label className="lbl" htmlFor="su-skills">Skills (comma separated)</label>
                <input id="su-skills" className="input" value={f.skills} onChange={set("skills")}
                  placeholder="e.g. React, Node.js, SQL, Python" />
                <p className="mt-1 text-xs text-muted">Skills power your match score for every drive. You can edit them later.</p>
              </div>
            </div>
          </div>
        )}

        {role === "recruiter" && (
          <div className="space-y-4 border-t border-line pt-4">
            <div>
              <label className="lbl" htmlFor="su-company">Company *</label>
              <input id="su-company" className="input" required value={f.company}
                onChange={set("company")} placeholder="Your company name" />
              <p className="mt-1 text-xs text-muted">
                Use the exact company name on your drives — you will only see drives and applicants for this company.
              </p>
            </div>
            <div>
              <label className="lbl" htmlFor="su-reccode">
                <span className="inline-flex items-center gap-1"><KeyRound size={12} /> Recruiter code *</span>
              </label>
              <input id="su-reccode" className="input font-mono uppercase tracking-wider" required
                value={f.recruiterCode} onChange={set("recruiterCode")} placeholder="XXXX-XXXX" />
              <p className="mt-1 text-xs text-muted">The college placement cell shares this code with recruiters.</p>
            </div>
          </div>
        )}

        <ErrorBox error={error} />
        <button type="submit" className="btn btn-brand w-full py-3 text-[15px]" disabled={busy}>
          {busy ? "Creating your account…"
            : role === "tpo" ? <>Create college workspace <ArrowRight size={16} /></>
            : role === "student" ? <>Join my college <ArrowRight size={16} /></>
            : <>Join as recruiter <ArrowRight size={16} /></>}
        </button>
      </form>
    </AuthShell>
  );
}
