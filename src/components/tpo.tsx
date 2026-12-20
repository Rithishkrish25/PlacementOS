"use client";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlarmClock, ArrowRight, Award, Briefcase, Building2, Check, CircleAlert,
  Download, Lightbulb, Plus, Search, TrendingUp, Users, X,
} from "lucide-react";
import {
  branchStats, checkEligibility, daysLeft, deadlineLabel, fmtDate, funnel,
  offerStats, packageDistribution, placedStudentIds, roundDropoff, tpoInsights,
} from "@/lib/engine";
import { usePlacement } from "@/lib/store";
import type { Branch, Drive, Stage } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { BranchChart, FunnelChart, PackageChart } from "./charts";
import { Avatar, Bar, CompanyMark, EmptyState, Kpi, SectionTitle, StageChip } from "./ui";

const BRANCHES: Branch[] = ["CSE", "AI & DS", "IT", "ECE", "EEE", "MECH"];

/* ================= Dashboard ================= */

export function TpoDashboard({ go }: { go: (v: string) => void }) {
  const { drives, students, applications, offers, settings } = usePlacement();
  const placed = placedStudentIds(offers).size;
  const insights = tpoInsights(drives, students, applications, offers);
  const bs = branchStats(students, applications, offers);
  const funnelSpark = funnel(applications).map((f) => f.count);
  const closing = [...drives].filter((d) => daysLeft(d.deadline) >= 0)
    .sort((a, b) => daysLeft(a.deadline) - daysLeft(b.deadline)).slice(0, 4);

  const onboarding = [
    { done: students.length > 0, label: "Share your student join code", detail: settings.joinCode ? `Code: ${settings.joinCode} — students enter it when they sign up.` : "Find it in College Settings.", view: "settings" },
    { done: drives.length > 0, label: "Create your first drive", detail: "Publish a company drive — eligible students are notified instantly.", view: "drives" },
    { done: students.length > 0, label: "Import your student list", detail: "Upload a CSV so eligibility and analytics cover the whole batch.", view: "import" },
  ];
  const showOnboarding = onboarding.some((o) => !o.done);

  return (
    <div className="space-y-6">
      {showOnboarding && (
        <section className="card border-brand/40 p-5">
          <SectionTitle title="Get your workspace live" sub="Three steps and your placement season runs from here" />
          <ol className="grid gap-3 md:grid-cols-3">
            {onboarding.map((o, i) => (
              <li key={o.label} className={`rounded-2xl border p-4 ${o.done ? "border-brand bg-brand-soft" : "border-line bg-[#fdfbf6]"}`}>
                <p className="flex items-center gap-2 font-display font-bold text-ink">
                  <span className={`grid size-6 place-items-center rounded-full text-xs font-extrabold ${o.done ? "bg-brand text-white" : "bg-[#efe9da] text-[#7a6a3d]"}`}>
                    {o.done ? <Check size={13} /> : i + 1}
                  </span>
                  {o.label}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{o.detail}</p>
                {!o.done && (
                  <button className="btn btn-brand btn-sm mt-3" onClick={() => go(o.view)}>
                    {i === 0 ? "View codes" : i === 1 ? "Create drive" : "Import students"} <ArrowRight size={13} />
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Active drives" value={drives.length} sub={`${drives.reduce((n, d) => n + d.openings, 0)} total openings`} icon={<Building2 size={16} />} />
        <Kpi label="Applications" value={applications.length} sub={`from ${new Set(applications.map((a) => a.studentId)).size} students`} icon={<Briefcase size={16} />} spark={funnelSpark} />
        <Kpi label="Students placed" value={`${placed}/${students.length}`} sub={students.length ? `${Math.round((placed / students.length) * 100)}% placement so far` : "no students yet"} icon={<Award size={16} />} delta={`${offers.filter((o) => o.status !== "accepted").length} offers awaiting`} />
        <Kpi label="Offers released" value={offers.length} sub={offers.length ? `Highest ₹${Math.max(...offers.map((o) => o.ctc))} LPA · ${offerStats(offers).accepted} accepted` : "—"} icon={<TrendingUp size={16} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <SectionTitle title="Branch-wise placement" sub="Placed students as a share of each branch" />
          <BranchChart data={bs} />
          <div className="mt-2 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-3">
            {bs.map((b) => (
              <p key={b.branch} className="rounded-xl bg-[#faf6ea] px-3 py-2">
                <strong className="text-ink">{b.branch}</strong> · {b.placed}/{b.students} placed ({b.pct}%)
              </p>
            ))}
          </div>
        </section>

        <section className="card p-5 lg:col-span-2">
          <SectionTitle title="Insights & at-risk" sub="Computed live from your data" />
          <ul className="space-y-3">
            {insights.map((ins) => (
              <li key={ins.title} className={`flex gap-3 rounded-2xl p-3.5 text-sm ${
                ins.tone === "warn" ? "bg-warn-soft" : ins.tone === "good" ? "bg-brand-soft" : "bg-[#eef3f9]"}`}>
                <span className={`mt-0.5 shrink-0 ${ins.tone === "warn" ? "text-warn" : ins.tone === "good" ? "text-brand-dark" : "text-ink-2"}`}>
                  {ins.tone === "warn" ? <CircleAlert size={17} /> : <Lightbulb size={17} />}
                </span>
                <span>
                  <strong className="block leading-snug text-ink">{ins.title}</strong>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-[#3d4f63]">{ins.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <SectionTitle title="Application funnel" sub="How many applications reached each round, across all drives"
            action={<button className="btn btn-ghost btn-sm" onClick={() => go("analytics")}>Full analytics <ArrowRight size={14} /></button>} />
          <FunnelChart data={funnel(applications)} />
        </section>
        <section className="card p-5 lg:col-span-2">
          <SectionTitle title="Deadline radar" sub="Drives closing soonest"
            action={<button className="btn btn-ghost btn-sm" onClick={() => go("drives")}>Manage drives</button>} />
          <ul className="space-y-2.5">
            {closing.map((d) => {
              const apps = applications.filter((a) => a.driveId === d.id).length;
              const eligible = students.filter((s) => checkEligibility(s, d).eligible).length;
              return (
                <li key={d.id} className="rounded-2xl border border-line p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm text-ink">{d.company}</strong>
                    <span className={`chip ${daysLeft(d.deadline) <= 3 ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn"}`}>
                      <AlarmClock size={12} /> {deadlineLabel(d.deadline)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{d.role} · ₹{d.packageMin}–{d.packageMax} LPA</p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-muted">
                    <Bar value={eligible ? (apps / eligible) * 100 : 0} />
                    <span className="shrink-0 font-semibold text-ink">{apps}/{eligible} eligible applied</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ================= Drives + builder ================= */

const driveSchema = z.object({
  company: z.string().min(2, "Company name is required"),
  role: z.string().min(2, "Role is required"),
  location: z.string().min(2, "Location is required"),
  workMode: z.enum(["On-site", "Hybrid", "Remote"]),
  packageMin: z.number().min(1, "Min package must be at least ₹1 LPA"),
  packageMax: z.number().min(1),
  deadlineInDays: z.number().min(1, "Deadline must be at least tomorrow").max(90),
  minCgpa: z.number().min(5).max(10),
  maxBacklogs: z.number().min(0).max(5),
  openings: z.number().min(1).max(500),
  skills: z.string().min(2, "Add at least one skill, comma separated"),
  about: z.string().max(4000).optional(),
}).refine((v) => v.packageMax >= v.packageMin, {
  message: "Max package must be ≥ min package", path: ["packageMax"],
});
type DriveForm = z.infer<typeof driveSchema>;

export function TpoDrives() {
  const { drives, students, applications, addDrive } = usePlacement();
  const [building, setBuilding] = useState(false);
  const [branches, setBranches] = useState<Branch[]>(["CSE", "AI & DS", "IT"]);
  const [rounds, setRounds] = useState<string[]>(["Aptitude", "Coding", "Technical", "HR"]);
  const [created, setCreated] = useState<string | null>(null);

  const form = useForm<DriveForm>({
    resolver: zodResolver(driveSchema),
    defaultValues: {
      company: "", role: "", location: "Chennai", workMode: "Hybrid",
      packageMin: 6, packageMax: 9, deadlineInDays: 10, minCgpa: 7.5,
      maxBacklogs: 0, openings: 10, skills: "React, Node.js, SQL",
    },
  });
  const watched = form.watch();
  const liveEligible = students.filter((s) =>
    s.cgpa >= (Number(watched.minCgpa) || 0) &&
    branches.includes(s.branch) &&
    s.backlogs <= (Number(watched.maxBacklogs) || 0)).length;

  const submit = async (v: DriveForm) => {
    const deadline = new Date(); deadline.setDate(deadline.getDate() + v.deadlineInDays);
    const driveDate = new Date(); driveDate.setDate(driveDate.getDate() + v.deadlineInDays + 5);
    try {
      await addDrive({
        company: v.company, role: v.role, location: v.location,
        workMode: v.workMode, packageMin: v.packageMin, packageMax: v.packageMax,
        deadline: deadline.toISOString().slice(0, 10), driveDate: driveDate.toISOString().slice(0, 10),
        minCgpa: v.minCgpa, branches, maxBacklogs: v.maxBacklogs, rounds,
        skills: v.skills.split(",").map((s) => s.trim()).filter(Boolean),
        openings: v.openings,
        about: v.about?.trim() || `${v.company} is hiring for ${v.role}. Apply before the deadline — rounds: ${rounds.join(", ")}.`,
        status: "open",
      });
      setCreated(`${v.company} is live — ${liveEligible} students are eligible and have been notified.`);
      setBuilding(false);
      form.reset();
    } catch { /* toast shown by store */ }
  };

  const toggle = <T,>(list: T[], set: (v: T[]) => void, item: T) =>
    set(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm text-muted">{drives.length} drives · changes appear in the student workspace instantly.</p>
        <button className="btn btn-brand" data-tour="drive-builder" onClick={() => { setBuilding((v) => !v); setCreated(null); }}>
          {building ? <><X size={16} /> Close builder</> : <><Plus size={16} /> New drive</>}
        </button>
      </div>
      {created && (
        <p className="flex items-center gap-2 rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-dark">
          <Check size={16} /> {created}
        </p>
      )}

      {building && (
        <form onSubmit={form.handleSubmit(submit)} className="card p-5 sm:p-6" noValidate>
          <SectionTitle title="Drive builder" sub="Watch the eligible-student count update as you change the rules" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="lbl" htmlFor="db-company">Company *</label>
              <input id="db-company" className="input" placeholder="Company name" {...form.register("company")} />
              {form.formState.errors.company && <p className="mt-1 text-xs font-semibold text-danger">{form.formState.errors.company.message}</p>}</div>
            <div><label className="lbl" htmlFor="db-role">Role *</label>
              <input id="db-role" className="input" placeholder="e.g. Full Stack Developer" {...form.register("role")} />
              {form.formState.errors.role && <p className="mt-1 text-xs font-semibold text-danger">{form.formState.errors.role.message}</p>}</div>
            <div><label className="lbl" htmlFor="db-location">Location *</label>
              <input id="db-location" className="input" {...form.register("location")} /></div>
            <div><label className="lbl" htmlFor="db-mode">Work mode</label>
              <select id="db-mode" className="input" {...form.register("workMode")}>
                <option>On-site</option><option>Hybrid</option><option>Remote</option>
              </select></div>
            <div><label className="lbl" htmlFor="db-pmin">Package min (₹ LPA)</label>
              <input id="db-pmin" type="number" step="0.5" className="input" {...form.register("packageMin", { valueAsNumber: true })} /></div>
            <div><label className="lbl" htmlFor="db-pmax">Package max (₹ LPA)</label>
              <input id="db-pmax" type="number" step="0.5" className="input" {...form.register("packageMax", { valueAsNumber: true })} />
              {form.formState.errors.packageMax && <p className="mt-1 text-xs font-semibold text-danger">{form.formState.errors.packageMax.message}</p>}</div>
            <div><label className="lbl" htmlFor="db-deadline">Apply deadline (days from today)</label>
              <input id="db-deadline" type="number" className="input" {...form.register("deadlineInDays", { valueAsNumber: true })} />
              {form.formState.errors.deadlineInDays && <p className="mt-1 text-xs font-semibold text-danger">{form.formState.errors.deadlineInDays.message}</p>}</div>
            <div><label className="lbl" htmlFor="db-openings">Openings</label>
              <input id="db-openings" type="number" className="input" {...form.register("openings", { valueAsNumber: true })} /></div>
            <div><label className="lbl" htmlFor="db-skills">Skills (comma separated)</label>
              <input id="db-skills" className="input" {...form.register("skills")} /></div>
            <div className="sm:col-span-2 lg:col-span-3"><label className="lbl" htmlFor="db-about">About the role (shown to students)</label>
              <textarea id="db-about" className="input min-h-[70px]" placeholder="What the role involves, who should apply, any instructions…" {...form.register("about")} /></div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className="rounded-2xl bg-[#faf6ea] p-4">
              <label className="lbl" htmlFor="db-cgpa">Minimum CGPA — {Number(watched.minCgpa).toFixed(1)}</label>
              <input id="db-cgpa" type="range" min={5} max={9.5} step={0.1} {...form.register("minCgpa", { valueAsNumber: true })} />
              <label className="lbl mt-4" htmlFor="db-backlogs">Max backlogs — {watched.maxBacklogs}</label>
              <input id="db-backlogs" type="range" min={0} max={4} step={1} {...form.register("maxBacklogs", { valueAsNumber: true })} />
            </div>
            <div className="rounded-2xl bg-[#faf6ea] p-4">
              <p className="lbl">Eligible branches</p>
              <div className="flex flex-wrap gap-1.5">
                {BRANCHES.map((b) => (
                  <button type="button" key={b} aria-pressed={branches.includes(b)} onClick={() => toggle(branches, setBranches, b)}
                    className={`chip px-3 py-1.5 text-xs ${branches.includes(b) ? "bg-brand text-white" : "bg-white text-muted"}`}>{b}</button>
                ))}
              </div>
              <p className="lbl mt-4">Rounds</p>
              <div className="flex flex-wrap gap-1.5">
                {["Aptitude", "Coding", "Technical", "HR"].map((r) => (
                  <button type="button" key={r} aria-pressed={rounds.includes(r)} onClick={() => toggle(rounds, setRounds, r)}
                    className={`chip px-3 py-1.5 text-xs ${rounds.includes(r) ? "bg-ink text-white" : "bg-white text-muted"}`}>{r}</button>
                ))}
              </div>
            </div>
            <div className="flex flex-col justify-center rounded-2xl bg-ink p-5 text-center text-[#e9f0e9]">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8fb3a4]">Eligible students right now</p>
              <p className="font-display text-5xl font-extrabold">{liveEligible}</p>
              <p className="mt-1 text-[13px] text-[#b9c9d8]">of {students.length} students in your workspace</p>
              <div className="mx-auto mt-3 w-full max-w-[220px]"><Bar value={students.length ? (liveEligible / students.length) * 100 : 0} /></div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button type="submit" className="btn btn-brand" disabled={!branches.length || !rounds.length}>
              Publish drive to students
            </button>
            {(!branches.length || !rounds.length) && (
              <p className="self-center text-[13px] font-semibold text-danger">Pick at least one branch and one round.</p>
            )}
          </div>
        </form>
      )}

      {drives.length === 0 && !building && (
        <EmptyState title="No drives yet" detail="Create your first drive with the builder above — eligible students are notified the moment it is published." icon={<Building2 size={20} />} />
      )}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[760px]">
            <thead><tr>
              <th>Drive</th><th>Package</th><th>Deadline</th><th>Eligibility</th><th>Applied</th><th>Placed</th>
            </tr></thead>
            <tbody>
              {drives.map((d) => {
                const apps = applications.filter((a) => a.driveId === d.id);
                return (
                  <tr key={d.id} className="hover:bg-[#fdfbf6]">
                    <td>
                      <span className="flex items-center gap-2.5">
                        <CompanyMark company={d.company} size={34} />
                        <span>
                          <strong className="block leading-tight text-ink">{d.company}</strong>
                          <span className="text-xs text-muted">{d.role} · {d.location} · {d.openings} openings</span>
                        </span>
                      </span>
                    </td>
                    <td className="font-semibold">₹{d.packageMin}–{d.packageMax} LPA</td>
                    <td>
                      <span className={`chip ${daysLeft(d.deadline) <= 3 ? "bg-danger-soft text-danger" : "bg-[#efe9da] text-[#7a6a3d]"}`}>
                        {deadlineLabel(d.deadline)}
                      </span>
                      <span className="block text-xs text-muted">{fmtDate(d.deadline)}</span>
                    </td>
                    <td className="text-[13px]">CGPA ≥ {d.minCgpa.toFixed(1)}<span className="block text-xs text-muted">{d.branches.join(", ")}</span></td>
                    <td className="font-semibold">{apps.length}</td>
                    <td className="font-semibold text-brand-dark">{apps.filter((a) => a.stage === "Offer").length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ================= Pipeline ================= */

export function TpoPipeline() {
  const { drives, students, applications, setStage, bulkAdvance } = usePlacement();
  const [q, setQ] = useState("");
  const [driveId, setDriveId] = useState("all");
  const [stage, setStageFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const rows = useMemo(() => applications
    .map((a) => ({
      a,
      student: students.find((s) => s.id === a.studentId)!,
      drive: drives.find((d) => d.id === a.driveId)!,
    }))
    .filter((r) => r.student && r.drive)
    .filter((r) => driveId === "all" || r.drive.id === driveId)
    .filter((r) => stage === "all" || r.a.stage === stage)
    .filter((r) => `${r.student.name} ${r.student.branch} ${r.drive.company}`.toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => y.student.cgpa - x.student.cgpa),
  [applications, students, drives, q, driveId, stage]);

  const toggleSelect = (id: string) =>
    setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  const exportCsv = () => {
    const header = "Student,Branch,CGPA,Company,Role,Stage,Resume,Applied\n";
    const body = rows.map(({ a, student, drive }) =>
      [student.name, student.branch, student.cgpa, drive.company, drive.role, a.stage, a.resumeVersion, a.appliedAt.slice(0, 10)]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([header + body], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "placementos-shortlist.csv";
    link.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${rows.length} rows to placementos-shortlist.csv`);
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-[200px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search student, branch or company…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search applications" />
          </label>
          <select className="input w-auto" value={driveId} onChange={(e) => setDriveId(e.target.value)} aria-label="Filter by drive">
            <option value="all">All drives</option>
            {drives.map((d) => <option key={d.id} value={d.id}>{d.company}</option>)}
          </select>
          <select className="input w-auto" value={stage} onChange={(e) => setStageFilter(e.target.value)} aria-label="Filter by stage">
            <option value="all">All stages</option>
            {[...STAGES, "Rejected" as Stage].map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-ghost" onClick={exportCsv}><Download size={15} /> Export CSV</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm">
          <span className="text-muted">{rows.length} applications · {selected.length} selected</span>
          <button className="btn btn-brand btn-sm" disabled={!selected.length}
            onClick={() => { bulkAdvance(selected); setNotice(`${selected.length} student(s) advanced to their next round. Their student view is already updated.`); setSelected([]); }}>
            Advance selected to next round
          </button>
          <button className="btn btn-ghost btn-sm" disabled={!rows.length}
            onClick={() => setSelected(rows.filter((r) => r.a.stage !== "Offer" && r.a.stage !== "Rejected").map((r) => r.a.id))}>
            Select all in-progress
          </button>
          {selected.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={() => setSelected([])}>Clear</button>
          )}
        </div>
        {notice && <p className="mt-3 flex items-center gap-2 rounded-xl bg-brand-soft px-3.5 py-2.5 text-[13px] font-semibold text-brand-dark"><Check size={15} /> {notice}</p>}
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No applications match" detail="Clear the search or pick a different drive/stage filter." />
      ) : (
        <div className="card overflow-hidden">
          <div className="max-h-[640px] overflow-auto">
            <table className="tbl min-w-[820px]">
              <thead className="sticky top-0 bg-white"><tr>
                <th aria-label="Select" /><th>Student</th><th>Drive</th><th>Stage</th><th>Update result</th>
              </tr></thead>
              <tbody>
                {rows.map(({ a, student, drive }) => {
                  const done = a.stage === "Offer" || a.stage === "Rejected";
                  return (
                    <tr key={a.id} className="hover:bg-[#fdfbf6]">
                      <td>
                        <input type="checkbox" disabled={done} checked={selected.includes(a.id)}
                          onChange={() => toggleSelect(a.id)} className="size-4"
                          aria-label={`Select ${student.name}`} />
                      </td>
                      <td>
                        <span className="flex items-center gap-2.5">
                          <Avatar name={student.name} size={32} />
                          <span>
                            <strong className="block leading-tight text-ink">{student.name}</strong>
                            <span className="text-xs text-muted">{student.branch} · CGPA {student.cgpa.toFixed(1)} · {student.backlogs} backlog(s)</span>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="flex items-center gap-2.5">
                          <CompanyMark company={drive.company} size={32} />
                          <span>
                            <strong className="block leading-tight text-ink">{drive.company}</strong>
                            <span className="text-xs text-muted">{drive.role}</span>
                          </span>
                        </span>
                      </td>
                      <td><StageChip stage={a.stage} /></td>
                      <td>
                        {done ? <span className="text-xs text-muted">Final</span> : (
                          <span className="flex flex-wrap gap-1.5">
                            <button className="btn btn-brand btn-sm" onClick={() => {
                              const next = STAGES[STAGES.indexOf(a.stage) + 1];
                              if (next) { setStage(a.id, next); setNotice(`${student.name} → ${next} at ${drive.company}.`); }
                            }}>
                              Advance <ArrowRight size={13} />
                            </button>
                            <button className="btn btn-ghost btn-sm text-danger" onClick={() => {
                              setStage(a.id, "Rejected"); setNotice(`${student.name} marked not selected at ${drive.company}.`);
                            }}>Reject</button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="text-[13px] text-muted">
        Every update notifies the student instantly and is recorded in the activity log.
      </p>
    </div>
  );
}

/* ================= Analytics ================= */

export function TpoAnalytics() {
  const { drives, students, applications, offers } = usePlacement();
  const drop = roundDropoff(applications);
  const bs = branchStats(students, applications, offers);
  const placed = placedStudentIds(offers).size;
  const avgPkg = offers.length ? (offers.reduce((n, o) => n + o.ctc, 0) / offers.length).toFixed(1) : "—";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" data-tour="analytics">
        <Kpi label="Placement rate" value={students.length ? `${Math.round((placed / students.length) * 100)}%` : "—"} sub={`${placed} of ${students.length} students`} icon={<Users size={16} />} />
        <Kpi label="Average offer" value={`₹${avgPkg} LPA`} sub={`across ${offers.length} offers`} icon={<TrendingUp size={16} />} />
        <Kpi label="Highest offer" value={offers.length ? `₹${Math.max(...offers.map((o) => o.ctc))} LPA` : "—"} sub="best offer so far" icon={<Award size={16} />} />
        <Kpi label="Application → offer" value={`${applications.length ? Math.round((applications.filter((a) => a.stage === "Offer").length / applications.length) * 100) : 0}%`} sub={`${applications.length} total applications`} icon={<Briefcase size={16} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <SectionTitle title="Round drop-off" sub="Conversion from the previous round — where students are lost" />
          <FunnelChart data={drop} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {drop.slice(1).map((r) => (
              <span key={r.stage} className={`chip ${r.conversion < 55 ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-dark"}`}>
                → {r.stage}: {r.conversion}%
              </span>
            ))}
          </div>
        </section>
        <section className="card p-5">
          <SectionTitle title="Package distribution" sub="Drives by midpoint package" />
          <PackageChart data={packageDistribution(drives)} />
          <p className="mt-1 text-[13px] text-muted">
            {drives.filter((d) => d.packageMax >= 10).length} of {drives.length} drives offer ₹10 LPA or more at the top of the range.
          </p>
        </section>
      </div>

      <section className="card p-5">
        <SectionTitle title="Branch placement detail" sub="One source of truth — the same numbers as the dashboard" />
        <div className="overflow-x-auto">
          <table className="tbl min-w-[620px]">
            <thead><tr><th>Branch</th><th>Students</th><th>Applied at least once</th><th>Placed</th><th>Placement %</th><th aria-label="Bar" /></tr></thead>
            <tbody>
              {bs.map((b) => (
                <tr key={b.branch}>
                  <td className="font-bold text-ink">{b.branch}</td>
                  <td>{b.students}</td><td>{b.applied}</td><td className="font-semibold text-brand-dark">{b.placed}</td>
                  <td className="font-bold">{b.pct}%</td>
                  <td className="w-[180px]"><Bar value={b.pct} tone={b.pct < 30 ? "warn" : "brand"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-5">
        <SectionTitle title="Drive-wise funnel" sub="Applied → shortlisted → placed, per company" />
        <div className="overflow-x-auto">
          <table className="tbl min-w-[680px]">
            <thead><tr><th>Company</th><th>Applied</th><th>Shortlisted+</th><th>Technical+</th><th>Offers</th><th>Conversion</th></tr></thead>
            <tbody>
              {drives.map((d) => {
                const apps = applications.filter((a) => a.driveId === d.id);
                const reached = (idx: number) => apps.filter((a) => a.stage !== "Rejected" && STAGES.indexOf(a.stage) >= idx).length;
                return (
                  <tr key={d.id} className="hover:bg-[#fdfbf6]">
                    <td><strong className="text-ink">{d.company}</strong><span className="block text-xs text-muted">{d.role}</span></td>
                    <td>{apps.length}</td><td>{reached(1)}</td><td>{reached(4)}</td>
                    <td className="font-semibold text-brand-dark">{apps.filter((a) => a.stage === "Offer").length}</td>
                    <td>{apps.length ? Math.round((apps.filter((a) => a.stage === "Offer").length / apps.length) * 100) : 0}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ================= Activity ================= */

export function TpoActivity() {
  const { activity } = usePlacement();
  const tone: Record<string, string> = {
    apply: "bg-[#e8eef5] text-ink-2", advance: "bg-brand-soft text-brand-dark",
    offer: "bg-brand text-white", reject: "bg-danger-soft text-danger",
    drive: "bg-warn-soft text-warn", system: "bg-[#efe9da] text-muted",
    announcement: "bg-[#f3e8fa] text-[#6d3ba3]", import: "bg-[#e3ecfa] text-[#2456a6]",
  };
  return (
    <section className="card p-5">
      <SectionTitle title="Activity & audit log" sub="Every apply, advance, rejection and new drive — timestamped" />
      {activity.length === 0 && (
        <p className="rounded-2xl bg-[#faf6ea] px-4 py-3.5 text-sm text-[#5c4a16]">
          Nothing yet. Applications, stage changes and announcements will be logged here.
        </p>
      )}
      <ol className="relative space-y-1 border-l-2 border-line pl-5">
        {activity.map((a) => (
          <li key={a.id} className="relative py-2">
            <span className="absolute -left-[27px] top-3.5 size-3 rounded-full border-2 border-white bg-brand shadow" />
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className={`chip ${tone[a.kind]}`}>{a.kind}</span>
              <span className="text-[#24344a]">{a.message}</span>
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {a.actor} · {new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
