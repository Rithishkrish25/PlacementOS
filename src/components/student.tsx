"use client";
import { useEffect, useMemo, useState } from "react";
import {
  AlarmClock, ArrowRight, Award, BookOpenCheck, Briefcase, CalendarClock, Check,
  CheckCircle2, ChevronRight, CircleAlert, FileText, Flame, IndianRupee, MapPin,
  Megaphone, Search, SlidersHorizontal, Sparkles, Target, X,
} from "lucide-react";
import {
  announcementForStudent, checkEligibility, daysLeft, deadlineLabel, fmtDate,
  matchScore, offerScore, prepChecklist, prepPlan,
} from "@/lib/engine";
import { currentStudent, usePlacement } from "@/lib/store";
import type { Drive } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { SkillRadar } from "./charts";
import { Bar, CompanyMark, EmptyState, Kpi, Ring, SectionTitle, StageChip } from "./ui";
import { OfferStatusChip } from "./product";

/* ================= Dashboard ================= */

export function StudentDashboard({ go }: { go: (v: string) => void }) {
  const { drives, students, applications, offers, prepChecks, announcements, markAnnouncementRead } = usePlacement();
  const me = currentStudent(students)!;
  const myApps = applications.filter((a) => a.studentId === me.id);
  const myOffers = offers.filter((o) => o.studentId === me.id);
  const active = myApps.filter((a) => a.stage !== "Offer" && a.stage !== "Rejected");
  const appliedIds = new Set(myApps.map((a) => a.driveId));
  const eligibleOpen = drives.filter((d) => checkEligibility(me, d).eligible && daysLeft(d.deadline) >= 0);
  const notApplied = eligibleOpen.filter((d) => !appliedIds.has(d.id))
    .sort((a, b) => daysLeft(a.deadline) - daysLeft(b.deadline));
  const urgent = notApplied.filter((d) => daysLeft(d.deadline) <= 7);

  const prepTotal = myApps.filter((a) => a.stage !== "Offer" && a.stage !== "Rejected").reduce((n, a) => {
    const d = drives.find((x) => x.id === a.driveId);
    return n + (d ? prepChecklist(d, me).length : 0);
  }, 0);
  const prepDone = Object.entries(prepChecks).filter(([k, v]) => v && appliedIds.has(k.split(":")[0])).length;
  const prepPct = prepTotal ? Math.round((prepDone / prepTotal) * 100) : 0;
  const readiness = Math.round(me.profileComplete * 0.35 + prepPct * 0.4 + Math.min(100, myApps.length * 18) * 0.25);

  const nextRound = active
    .map((a) => ({ app: a, drive: drives.find((d) => d.id === a.driveId)! }))
    .filter((x) => x.drive)
    .sort((a, b) => daysLeft(a.drive.driveDate) - daysLeft(b.drive.driveDate))[0];

  const nextAction = urgent[0]
    ? { text: `${urgent[0].company} closes ${deadlineLabel(urgent[0].deadline).toLowerCase()} and you are eligible but have not applied.`, cta: "View drive", view: "drives" }
    : prepPct < 60
      ? { text: "Your prep checklist is below 60%. Finish the next round's tasks before the drive date.", cta: "Open prep plan", view: "prep" }
      : { text: "Profile is strong. Apply to one more eligible drive to widen your options.", cta: "Browse drives", view: "drives" };

  const myAnnouncements = announcements
    .filter((a) => announcementForStudent(a, me, drives, applications))
    .sort((a, b) => Number(b.priority === "high") - Number(a.priority === "high"));
  const topAnn = myAnnouncements.find((a) => !a.readBy.includes(me.id)) ?? myAnnouncements[0];

  return (
    <div className="space-y-6">
      {/* Latest announcement from the placement cell */}
      {topAnn && (
        <div className={`flex flex-wrap items-center gap-3 rounded-[18px] border px-4 py-3.5 sm:px-5 ${
          topAnn.priority === "high" ? "border-danger/30 bg-danger-soft" : "border-brand/25 bg-brand-soft"}`}>
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl bg-white ${topAnn.priority === "high" ? "text-danger" : "text-brand-dark"}`}>
            <Megaphone size={18} />
          </span>
          <p className="min-w-[220px] flex-1 text-sm text-[#24344a]">
            <strong>{topAnn.title}.</strong> {topAnn.body}
          </p>
          <span className="flex gap-2">
            {!topAnn.readBy.includes(me.id) && (
              <button className="btn btn-ghost btn-sm" onClick={() => markAnnouncementRead(topAnn.id)}>Mark read</button>
            )}
            <button className="btn btn-ink btn-sm" onClick={() => go("announcements")}>All announcements</button>
          </span>
        </div>
      )}
      {/* Deadline radar */}
      {urgent.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-[18px] border border-[#ecd9ae] bg-warn-soft px-4 py-3.5 sm:px-5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-warn"><Flame size={18} /></span>
          <p className="min-w-[220px] flex-1 text-sm text-[#6b4d10]">
            <strong>Deadline radar:</strong>{" "}
            {urgent.map((d) => `${d.company} (${deadlineLabel(d.deadline).toLowerCase()})`).join(" · ")}
            {" "}— you are eligible and have not applied yet.
          </p>
          <button className="btn btn-ink btn-sm" onClick={() => go("drives")}>Apply now <ArrowRight size={14} /></button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="My applications" value={myApps.length} sub={`${active.length} still in progress`} icon={<Briefcase size={16} />} />
        <Kpi label="Offers in hand" value={myOffers.length} delta={myOffers.some((o) => o.status === "released") ? "1 to accept" : undefined} sub={myOffers.length ? `Best ₹${Math.max(...myOffers.map((o) => o.ctc))} LPA — compare them` : "Keep going"} icon={<Award size={16} />} />
        <Kpi label="Eligible drives open" value={eligibleOpen.length} sub={`${notApplied.length} not applied yet`} icon={<Target size={16} />} />
        <Kpi label="Prep progress" value={`${prepPct}%`} sub={`${prepDone} of ${prepTotal} tasks done`} icon={<BookOpenCheck size={16} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-2">
          <SectionTitle title="Placement readiness" sub="Profile + prep + application activity" />
          <div className="flex items-center gap-5">
            <Ring value={readiness} label="Ready" />
            <div className="min-w-0 flex-1 space-y-3 text-[13px]">
              {[["Profile complete", me.profileComplete], ["Prep checklists", prepPct], ["Application activity", Math.min(100, myApps.length * 18)]].map(([label, v]) => (
                <div key={label as string}>
                  <div className="mb-1 flex justify-between"><span className="text-muted">{label}</span><strong className="text-ink">{v}%</strong></div>
                  <Bar value={v as number} />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 rounded-2xl bg-brand-soft p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-brand-dark">
              <Sparkles size={13} /> Your one next action
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#173d2c]">{nextAction.text}</p>
            <button className="btn btn-brand btn-sm mt-3" onClick={() => go(nextAction.view)}>{nextAction.cta} <ArrowRight size={14} /></button>
          </div>
        </section>

        <section className="card p-5 lg:col-span-3">
          <SectionTitle title="My pipeline" sub="Every application and its current round"
            action={<button className="btn btn-ghost btn-sm" onClick={() => go("applications")}>Track all <ChevronRight size={14} /></button>} />
          {myApps.length === 0 && (
            <p className="rounded-2xl bg-[#faf6ea] px-4 py-3.5 text-sm text-[#5c4a16]">
              No applications yet. {drives.length === 0
                ? "Your placement cell has not published any drives yet — you will be notified here when one opens."
                : "Browse the drives and apply to the ones you are eligible for."}
            </p>
          )}
          <ul className="divide-y divide-[#efe9da]">
            {myApps.map((a) => {
              const d = drives.find((x) => x.id === a.driveId);
              if (!d) return null;
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                  <CompanyMark company={d.company} size={40} />
                  <div className="min-w-[160px] flex-1">
                    <p className="text-sm font-bold text-ink">{d.company}</p>
                    <p className="text-xs text-muted">{d.role} · ₹{d.packageMin}–{d.packageMax} LPA · drive {fmtDate(d.driveDate)}</p>
                  </div>
                  <StageChip stage={a.stage} />
                </li>
              );
            })}
          </ul>
          {nextRound && (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#faf6ea] px-3.5 py-2.5 text-[13px] text-[#5c4a16]">
              <CalendarClock size={15} className="shrink-0" />
              Next up: <strong>{nextRound.drive.company}</strong> — you are at the {nextRound.app.stage} stage, drive on {fmtDate(nextRound.drive.driveDate)}.
            </p>
          )}
        </section>
      </div>

      <section className="card p-5">
        <SectionTitle title="Best matches for you" sub="Ranked by match score — eligibility, skill overlap and CGPA headroom"
          action={<button className="btn btn-ghost btn-sm" onClick={() => go("drives")}>All drives <ChevronRight size={14} /></button>} />
        {eligibleOpen.filter((d) => !appliedIds.has(d.id)).length === 0 && (
          <p className="rounded-2xl bg-[#faf6ea] px-4 py-3.5 text-sm text-[#5c4a16]">
            {drives.length === 0
              ? "No drives yet — your placement cell publishes drives here, and eligible ones will be ranked for you."
              : "No new eligible drives right now. Check the simulator to see what would unlock more."}
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-3">
          {eligibleOpen.filter((d) => !appliedIds.has(d.id))
            .map((d) => ({ d, m: matchScore(me, d) }))
            .sort((a, b) => b.m.total - a.m.total).slice(0, 3)
            .map(({ d, m }) => (
              <button key={d.id} onClick={() => go("drives")} className="card-hover rounded-2xl border border-line bg-[#fdfbf6] p-4 text-left">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display font-bold text-ink">{d.company}</p>
                  <span className="chip bg-brand-soft text-brand-dark">{m.total}% match</span>
                </div>
                <p className="mt-0.5 text-[13px] text-muted">{d.role} · {d.location}</p>
                <p className="mt-2 text-[13px] font-semibold text-ink">₹{d.packageMin}–{d.packageMax} LPA · {deadlineLabel(d.deadline)}</p>
                <div className="mt-2.5"><Bar value={m.total} /></div>
              </button>
            ))}
        </div>
      </section>
    </div>
  );
}

/* ================= Drives ================= */

export function StudentDrives() {
  const { drives, students, applications } = usePlacement();
  const me = currentStudent(students)!;
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "eligible" | "applied" | "closing">("all");
  const [minPkg, setMinPkg] = useState(0);
  const [sort, setSort] = useState<"match" | "deadline" | "package">("match");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const open = () => {
      const id = sessionStorage.getItem("pos-open-drive");
      if (id) setOpenId(id);
    };
    open();
    window.addEventListener("pos-open-drive", open);
    return () => window.removeEventListener("pos-open-drive", open);
  }, []);

  const appliedIds = new Set(applications.filter((a) => a.studentId === me.id).map((a) => a.driveId));
  const rows = useMemo(() => {
    let list = drives.map((d) => ({ d, elig: checkEligibility(me, d), m: matchScore(me, d) }));
    if (q) list = list.filter(({ d }) => `${d.company} ${d.role} ${d.location} ${d.skills.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
    if (filter === "eligible") list = list.filter((r) => r.elig.eligible);
    if (filter === "applied") list = list.filter((r) => appliedIds.has(r.d.id));
    if (filter === "closing") list = list.filter((r) => daysLeft(r.d.deadline) <= 7 && daysLeft(r.d.deadline) >= 0);
    list = list.filter((r) => r.d.packageMax >= minPkg);
    list.sort((a, b) =>
      sort === "match" ? Number(b.elig.eligible) - Number(a.elig.eligible) || b.m.total - a.m.total :
      sort === "deadline" ? daysLeft(a.d.deadline) - daysLeft(b.d.deadline) :
      b.d.packageMax - a.d.packageMax);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drives, q, filter, minPkg, sort]);

  const open = drives.find((d) => d.id === openId);

  return (
    <div className="space-y-5">
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search company, role, skill or city…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search drives" />
          </label>
          <label className="flex items-center gap-2 whitespace-nowrap text-sm text-muted">
            <IndianRupee size={15} /> Min package
            <select className="input w-auto py-2" value={minPkg} onChange={(e) => setMinPkg(Number(e.target.value))} aria-label="Minimum package">
              {[0, 6, 8, 10, 12].map((v) => <option key={v} value={v}>{v === 0 ? "Any" : `₹${v}+ LPA`}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 whitespace-nowrap text-sm text-muted">
            <SlidersHorizontal size={15} /> Sort
            <select className="input w-auto py-2" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort drives">
              <option value="match">Best match</option>
              <option value="deadline">Deadline soonest</option>
              <option value="package">Highest package</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Drive filters">
          {([["all", "All drives"], ["eligible", "Eligible for me"], ["applied", "Applied"], ["closing", "Closing in 7 days"]] as const).map(([key, label]) => (
            <button key={key} role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}
              className={`chip px-3.5 py-1.5 text-[13px] ${filter === key ? "bg-ink text-white" : "bg-[#efe9da] text-[#5c4a16] hover:bg-[#e7dfc8]"}`}>
              {label}
            </button>
          ))}
          <span className="ml-auto self-center text-[13px] text-muted">{rows.length} drive{rows.length === 1 ? "" : "s"}</span>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={drives.length === 0 ? "No drives yet" : "No drives match"}
          detail={drives.length === 0
            ? "Your placement cell has not published any drives yet. You will get a notification here when a drive you are eligible for opens."
            : "Try clearing the search or choosing a lower minimum package."} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ d, elig, m }, idx) => (
            <article key={d.id} className="card card-hover flex flex-col p-5" {...(idx === 0 ? { "data-tour": "match-score" } : {})}>
              <div className="flex items-start gap-3">
                <CompanyMark company={d.company} size={44} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display font-bold text-ink">{d.company}</h3>
                  <p className="truncate text-[13px] text-muted">{d.role}</p>
                </div>
                <span className={`chip ${elig.eligible ? "bg-brand-soft text-brand-dark" : "bg-danger-soft text-danger"}`}>
                  {elig.eligible ? `${m.total}% match` : "Not eligible"}
                </span>
              </div>
              <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px] text-[#3d4f63]">
                <span className="font-bold text-ink">₹{d.packageMin}–{d.packageMax} LPA</span>
                <span className="flex items-center gap-1"><MapPin size={13} className="text-muted" />{d.location} · {d.workMode}</span>
                <span className={`flex items-center gap-1 font-semibold ${daysLeft(d.deadline) <= 3 ? "text-danger" : ""}`}>
                  <AlarmClock size={13} />{deadlineLabel(d.deadline)}
                </span>
                <span>CGPA ≥ {d.minCgpa.toFixed(1)} · {d.openings} openings</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {d.skills.slice(0, 4).map((s) => (
                  <span key={s} className={`chip ${me.skills.includes(s) ? "bg-brand-soft text-brand-dark" : "bg-[#efe9da] text-[#7a6a3d]"}`}>{s}</span>
                ))}
                {d.skills.length > 4 && <span className="chip bg-[#efe9da] text-muted">+{d.skills.length - 4}</span>}
              </div>
              {!elig.eligible && (
                <p className="mt-3 flex gap-1.5 rounded-xl bg-danger-soft px-3 py-2 text-xs leading-relaxed text-danger">
                  <CircleAlert size={14} className="mt-0.5 shrink-0" />{elig.reasons[0]}
                </p>
              )}
              <div className="mt-auto flex items-center gap-2 pt-4">
                <button className="btn btn-ink btn-sm flex-1" onClick={() => setOpenId(d.id)}>
                  {appliedIds.has(d.id) ? "View & prep" : "View details"}
                </button>
                {appliedIds.has(d.id)
                  ? <span className="chip bg-brand-soft px-3 py-2 text-brand-dark"><Check size={13} /> Applied</span>
                  : elig.eligible
                    ? <ApplyButton drive={d} compact />
                    : <span className="chip bg-[#efe9da] px-3 py-2 text-muted">Not eligible</span>}
              </div>
            </article>
          ))}
        </div>
      )}

      {open && <DriveDetail drive={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}

export function ApplyButton({ drive, compact = false }: { drive: Drive; compact?: boolean }) {
  const { students, applications, apply } = usePlacement();
  const me = currentStudent(students)!;
  const [confirming, setConfirming] = useState(false);
  const [resume, setResume] = useState(me.resumeVersions[0]);
  const already = applications.some((a) => a.studentId === me.id && a.driveId === drive.id);
  if (already) return <span className="chip bg-brand-soft px-3 py-2 text-brand-dark"><Check size={13} /> Applied</span>;
  if (!confirming)
    return <button className={`btn btn-brand ${compact ? "btn-sm" : ""}`} onClick={() => setConfirming(true)}>Apply</button>;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <select className="input w-auto py-2 text-[13px]" value={resume} onChange={(e) => setResume(e.target.value)} aria-label="Resume version">
        {me.resumeVersions.map((r) => <option key={r}>{r}</option>)}
      </select>
      <button className="btn btn-brand btn-sm" onClick={() => { apply(drive.id, resume); setConfirming(false); }}>
        Confirm application
      </button>
      <button className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>Cancel</button>
    </span>
  );
}

function DriveDetail({ drive, onClose }: { drive: Drive; onClose: () => void }) {
  const { students, applications, prepChecks, togglePrep } = usePlacement();
  const me = currentStudent(students)!;
  const elig = checkEligibility(me, drive);
  const m = matchScore(me, drive);
  const checklist = prepChecklist(drive, me);
  const plan = prepPlan(drive, me);
  const done = checklist.filter((i) => prepChecks[`${drive.id}:${i.id}`]).length;
  const app = applications.find((a) => a.studentId === me.id && a.driveId === drive.id);
  const radar = drive.skills.map((s) => ({ skill: s, you: me.skills.includes(s) ? 90 : 25, needed: 85 }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`${drive.company} drive details`}>
      <button aria-label="Close details" className="fixed inset-0" onClick={onClose} />
      <div className="card relative mx-auto my-4 w-full max-w-[860px] p-5 sm:p-7">
        <div className="flex flex-wrap items-start gap-3">
          <CompanyMark company={drive.company} size={48} />
          <div className="min-w-[200px] flex-1">
            <h3 className="font-display text-xl font-extrabold text-ink">{drive.company}</h3>
            <p className="text-sm text-muted">{drive.role} · {drive.location} · {drive.workMode} · {drive.openings} openings</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#3d4f63]">{drive.about}</p>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[["Package", `₹${drive.packageMin}–${drive.packageMax} LPA`], ["Apply by", fmtDate(drive.deadline)], ["Drive date", fmtDate(drive.driveDate)], ["Rounds", drive.rounds.join(" → ")]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-[#faf6ea] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{k}</p>
              <p className="mt-1 font-semibold leading-snug text-ink">{v}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-line p-4">
            <h4 className="font-display font-bold text-ink">Why this match score?</h4>
            <p className="mt-1 text-[13px] text-muted">
              <strong className="text-brand-dark">{m.total}% — {m.label}.</strong> No black box: here is the exact breakdown.
            </p>
            <div className="mt-3.5 space-y-3 text-[13px]">
              {[["Eligibility rules", m.eligibilityPts, 40], ["Skill overlap", m.skillPts, 40], ["CGPA headroom", m.cgpaPts, 20]].map(([label, v, max]) => (
                <div key={label as string}>
                  <div className="mb-1 flex justify-between"><span className="text-muted">{label}</span><strong className="text-ink">{v}/{max}</strong></div>
                  <Bar value={((v as number) / (max as number)) * 100} />
                </div>
              ))}
            </div>
            <ul className="mt-4 space-y-1.5 text-[13px]">
              {elig.checks.map((c) => (
                <li key={c.label} className="flex gap-2">
                  {c.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" /> : <CircleAlert size={15} className="mt-0.5 shrink-0 text-danger" />}
                  <span><strong className="text-ink">{c.label}:</strong> {c.detail}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              {elig.eligible ? <ApplyButton drive={drive} /> : (
                <p className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-semibold text-danger">
                  Not eligible — {elig.reasons.join("; ")}. Try the What-If Simulator to see what would unlock it.
                </p>
              )}
              {app && <p className="mt-2 text-xs text-muted">Applied with resume “{app.resumeVersion}” · current stage: {app.stage}</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-line p-4">
            <h4 className="font-display font-bold text-ink">Skill gap</h4>
            <p className="text-[13px] text-muted">You (green) vs what this drive asks for (navy).</p>
            <SkillRadar data={radar} />
            {m.missingSkills.length > 0 ? (
              <p className="text-[13px]"><strong className="text-ink">Learn next:</strong> {m.missingSkills.join(", ")} — added to your prep checklist below.</p>
            ) : (
              <p className="text-[13px] font-semibold text-brand-dark">You already have every listed skill. Focus on round practice.</p>
            )}
          </section>
        </div>

        <section className="mt-5 rounded-2xl border border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display font-bold text-ink">Prep checklist</h4>
            <span className="chip bg-brand-soft text-brand-dark">{done}/{checklist.length} done</span>
          </div>
          <div className="mt-2"><Bar value={checklist.length ? (done / checklist.length) * 100 : 0} /></div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {checklist.map((item) => {
              const key = `${drive.id}:${item.id}`;
              const checked = !!prepChecks[key];
              return (
                <li key={item.id}>
                  <label className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] leading-snug transition ${checked ? "border-brand bg-brand-soft" : "border-line hover:bg-[#faf6ea]"}`}>
                    <input type="checkbox" checked={checked} onChange={() => togglePrep(key)} className="mt-0.5 size-4 shrink-0" />
                    <span><span className="chip mr-1.5 bg-[#efe9da] text-[#7a6a3d]">{item.round}</span>
                      <span className={checked ? "text-muted line-through" : "text-[#24344a]"}>{item.task}</span></span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-5">
          <h4 className="font-display font-bold text-ink">Day-wise prep plan</h4>
          <p className="text-[13px] text-muted">
            Generated by simple rules from the days left, the rounds and your skill gaps — not AI, and labelled as such.
          </p>
          <div className="scrollbar-thin mt-3 flex gap-3 overflow-x-auto pb-2">
            {plan.map((d) => (
              <div key={d.day} className="w-[210px] shrink-0 rounded-2xl border border-line bg-[#fdfbf6] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand-dark">Day {d.day} · {d.date}</p>
                <p className="mt-0.5 font-display text-sm font-bold text-ink">{d.focus}</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#3d4f63]">
                  {d.tasks.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ================= Applications ================= */

export function StudentApplications() {
  const { drives, students, applications } = usePlacement();
  const me = currentStudent(students)!;
  const myApps = applications.filter((a) => a.studentId === me.id);
  if (!myApps.length)
    return <EmptyState title="No applications yet" detail="Browse drives and apply — your round-by-round status will appear here." />;
  return (
    <div className="space-y-4">
      {myApps.map((a) => {
        const d = drives.find((x) => x.id === a.driveId);
        if (!d) return null;
        const currentIdx = a.stage === "Rejected" ? -1 : STAGES.indexOf(a.stage);
        return (
          <article key={a.id} className="card card-hover p-5">
            <div className="flex flex-wrap items-center gap-3">
              <CompanyMark company={d.company} size={44} />
              <div className="min-w-[180px] flex-1">
                <h3 className="font-display font-bold text-ink">{d.company} — {d.role}</h3>
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  <span className="flex items-center gap-1"><FileText size={12} /> {a.resumeVersion}</span>
                  <span>Applied {fmtDate(a.appliedAt.slice(0, 10))}</span>
                  <span>Drive {fmtDate(d.driveDate)}</span>
                </p>
              </div>
              <StageChip stage={a.stage} />
            </div>
            <ol className="scrollbar-thin mt-5 flex items-start overflow-x-auto pb-1" aria-label={`Progress at ${d.company}`}>
              {STAGES.map((stage, i) => {
                const reached = currentIdx >= i;
                const isCurrent = currentIdx === i && a.stage !== "Offer";
                return (
                  <li key={stage} className="relative min-w-[86px] flex-1 text-center">
                    {i > 0 && <span className={`absolute left-[-50%] top-[13px] h-[3px] w-full rounded ${reached ? "bg-brand" : "bg-[#e6e1d3]"}`} />}
                    <span className={`relative z-10 mx-auto grid size-[27px] place-items-center rounded-full border-2 text-[11px] font-bold ${
                      reached ? "border-brand bg-brand text-white" : "border-line bg-white text-muted"
                    } ${isCurrent ? "ring-4 ring-brand-soft" : ""}`}>
                      {reached && i < currentIdx ? <Check size={13} /> : i + 1}
                    </span>
                    <span className={`mt-1.5 block text-[11px] font-semibold ${reached ? "text-ink" : "text-muted"}`}>{stage}</span>
                  </li>
                );
              })}
            </ol>
            {a.stage === "Rejected" && (
              <p className="mt-2 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
                Not selected in this drive. Your other applications are unaffected — check the prep plan for the next one.
              </p>
            )}
            <p className="mt-3 text-xs text-muted">
              History: {a.history.map((h) => `${h.stage} (${fmtDate(h.at.slice(0, 10))})`).join(" → ")}
            </p>
          </article>
        );
      })}
    </div>
  );
}

/* ================= What-if simulator ================= */

const ALL_SKILLS = ["React", "Node.js", "TypeScript", "Java", "Data Structures", "SQL", "Python", "Machine Learning", "LLMs / RAG", "FastAPI", "JavaScript", "PostgreSQL", "Tailwind CSS", "Git", "REST APIs", "MongoDB", "Docker", "System Design", "Spring Boot", "Playwright", "Power BI", "Excel", "Statistics", "C", "Embedded C"];

export function Simulator() {
  const { drives, students } = usePlacement();
  const me = currentStudent(students)!;
  const [cgpa, setCgpa] = useState(me.cgpa);
  const [backlogs, setBacklogs] = useState(me.backlogs);
  const [skills, setSkills] = useState<string[]>(me.skills);

  const simStudent = { ...me, cgpa, backlogs, skills };
  const nowEligible = drives.filter((d) => checkEligibility(me, d).eligible);
  const simEligible = drives.filter((d) => checkEligibility(simStudent, d).eligible);
  const unlocked = simEligible.filter((d) => !nowEligible.some((x) => x.id === d.id));
  const locked = nowEligible.filter((d) => !simEligible.some((x) => x.id === d.id));

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <section className="card h-fit p-5 lg:col-span-2" data-tour="simulator">
        <SectionTitle title="What-if simulator" sub="Move the sliders — see instantly which drives unlock. Nothing is saved." />
        <label className="lbl" htmlFor="sim-cgpa">CGPA — {cgpa.toFixed(1)} (you: {me.cgpa.toFixed(1)})</label>
        <input id="sim-cgpa" type="range" min={5} max={10} step={0.1} value={cgpa} onChange={(e) => setCgpa(Number(e.target.value))} />
        <label className="lbl mt-5" htmlFor="sim-backlogs">Active backlogs — {backlogs} (you: {me.backlogs})</label>
        <input id="sim-backlogs" type="range" min={0} max={4} step={1} value={backlogs} onChange={(e) => setBacklogs(Number(e.target.value))} />
        <p className="lbl mt-5">Skills</p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SKILLS.map((s) => {
            const on = skills.includes(s);
            return (
              <button key={s} aria-pressed={on}
                onClick={() => setSkills(on ? skills.filter((x) => x !== s) : [...skills, s])}
                className={`chip px-2.5 py-1.5 text-xs ${on ? "bg-brand text-white" : "bg-[#efe9da] text-[#7a6a3d] hover:bg-[#e7dfc8]"}`}>
                {on && <Check size={12} />}{s}
              </button>
            );
          })}
        </div>
        <button className="btn btn-ghost btn-sm mt-5" onClick={() => { setCgpa(me.cgpa); setBacklogs(me.backlogs); setSkills(me.skills); }}>
          Back to my profile
        </button>
      </section>

      <section className="space-y-4 lg:col-span-3">
        <div className="grid grid-cols-3 gap-3">
          <Kpi label="Eligible now" value={nowEligible.length} sub={`of ${drives.length} drives`} />
          <Kpi label="Eligible in simulation" value={simEligible.length} sub="with these settings" />
          <Kpi label="Newly unlocked" value={unlocked.length} sub={locked.length ? `${locked.length} would lock` : "nothing locks"} />
        </div>
        {unlocked.length > 0 && (
          <div className="card border-brand p-5">
            <h3 className="flex items-center gap-2 font-display font-bold text-brand-dark"><Sparkles size={17} /> These drives unlock</h3>
            <ul className="mt-3 space-y-2.5">
              {unlocked.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm">
                  <strong className="text-ink">{d.company}</strong>
                  <span className="text-muted">{d.role} · ₹{d.packageMin}–{d.packageMax} LPA</span>
                  <span className="chip ml-auto bg-white text-brand-dark">{matchScore(simStudent, d).total}% match</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="card p-5">
          <SectionTitle title="Every drive under this simulation" />
          <ul className="divide-y divide-[#efe9da]">
            {drives.map((d) => {
              const e = checkEligibility(simStudent, d);
              const m = matchScore(simStudent, d);
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-2.5 py-2.5 text-sm">
                  {e.eligible
                    ? <CheckCircle2 size={16} className="shrink-0 text-brand" />
                    : <CircleAlert size={16} className="shrink-0 text-danger" />}
                  <strong className="text-ink">{d.company}</strong>
                  <span className="text-muted">{d.role}</span>
                  <span className="ml-auto text-[13px] font-semibold text-ink">{e.eligible ? `${m.total}% match` : e.reasons[0]}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}

/* ================= Prep + experiences ================= */

export function PrepAndExperiences() {
  const { drives, students, applications, prepChecks, togglePrep, experiences, addExperience } = usePlacement();
  const me = currentStudent(students)!;
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("All");
  const myDrives = applications.filter((a) => a.studentId === me.id && a.stage !== "Rejected" && a.stage !== "Offer")
    .map((a) => drives.find((d) => d.id === a.driveId)).filter(Boolean) as Drive[];
  const topics = ["All", ...new Set(experiences.map((e) => e.topic))];
  const exps = experiences.filter((e) =>
    (topic === "All" || e.topic === topic) &&
    `${e.companyType} ${e.role} ${e.round} ${e.topic} ${e.question}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <section>
        <SectionTitle title="Prep for your live drives" sub="Tick tasks off — progress feeds your readiness score" />
        {myDrives.length === 0
          ? <EmptyState title="No live drives" detail="Apply to a drive and its prep checklist will appear here." />
          : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {myDrives.map((d) => {
                const items = prepChecklist(d, me);
                const done = items.filter((i) => prepChecks[`${d.id}:${i.id}`]).length;
                return (
                  <article key={d.id} className="card p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-ink">{d.company}</h3>
                      <span className="chip bg-brand-soft text-brand-dark">{done}/{items.length}</span>
                    </div>
                    <p className="text-[13px] text-muted">{d.role} · drive {fmtDate(d.driveDate)} · {d.rounds.join(" → ")}</p>
                    <div className="mt-2.5"><Bar value={(done / items.length) * 100} /></div>
                    <ul className="mt-3 space-y-1.5">
                      {items.slice(0, 6).map((item) => {
                        const key = `${d.id}:${item.id}`;
                        return (
                          <li key={item.id}>
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2 text-[13px] hover:bg-[#faf6ea]">
                              <input type="checkbox" checked={!!prepChecks[key]} onChange={() => togglePrep(key)} className="mt-0.5 size-4 shrink-0" />
                              <span className={prepChecks[key] ? "text-muted line-through" : "text-[#24344a]"}>
                                <span className="chip mr-1.5 bg-[#efe9da] text-[#7a6a3d]">{item.round}</span>{item.task}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                    {items.length > 6 && <p className="mt-1 px-2.5 text-xs text-muted">+{items.length - 6} more tasks in the drive details.</p>}
                  </article>
                );
              })}
            </div>
          )}
      </section>

      <section>
        <SectionTitle title="Interview experience bank" sub="Questions shared by students in your college, tagged by topic" />
        <ExperienceForm onShare={addExperience} />
        <div className="mb-4 flex flex-wrap gap-2.5">
          <label className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search questions, rounds, company types…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search experiences" />
          </label>
          <select className="input w-auto" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Filter by topic">
            {topics.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        {exps.length === 0
          ? <EmptyState title={experiences.length === 0 ? "No experiences shared yet" : "No experiences match"}
              detail={experiences.length === 0
                ? "Be the first — share a question you were asked and help your juniors prepare."
                : "Try a different topic or search word."} />
          : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {exps.map((e) => (
                <article key={e.id} className="card flex flex-col p-5">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="chip bg-ink text-white">{e.companyType}</span>
                    <span className="chip bg-[#efe9da] text-[#7a6a3d]">{e.round}</span>
                    <span className={`chip ${e.difficulty === "Hard" ? "bg-danger-soft text-danger" : e.difficulty === "Medium" ? "bg-warn-soft text-warn" : "bg-brand-soft text-brand-dark"}`}>{e.difficulty}</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-relaxed text-ink">“{e.question}”</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted"><strong className="text-brand-dark">Senior's tip:</strong> {e.tip}</p>
                  <p className="mt-auto pt-3 text-xs text-muted">{e.role} · Topic: {e.topic}{e.authorName ? ` · shared by ${e.authorName}` : ""}</p>
                </article>
              ))}
            </div>
          )}
      </section>
    </div>
  );
}

/* ================= Offers ================= */

export function StudentOffers() {
  const { drives, students, offers, setOfferStatus } = usePlacement();
  const me = currentStudent(students)!;
  const myOffers = offers.filter((o) => o.studentId === me.id)
    .map((o) => ({ o, drive: drives.find((d) => d.id === o.driveId), score: offerScore(o.ctc, o.bondYears, o.location) }))
    .sort((a, b) => b.score.total - a.score.total);
  if (!myOffers.length)
    return <EmptyState title="No offers yet" detail="When a drive ends in an offer, it will appear here with a side-by-side comparison." />;
  const best = myOffers[0];
  return (
    <div className="space-y-5">
      <div className="rounded-[18px] bg-ink p-5 text-[#e9f0e9] sm:p-6">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#8fb3a4]"><Award size={14} /> Offer comparison</p>
        <h3 className="mt-1.5 font-display text-xl font-extrabold sm:text-2xl">
          {myOffers.length > 1
            ? `${best.drive?.company} scores highest overall — but read the trade-offs below.`
            : `You hold an offer from ${best.drive?.company}.`}
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-[#b9c9d8]">
          Score = CTC (60) + bond freedom (25) + location fit (15). It is a thinking aid, not a decision — role growth matters more than 2 points.
        </p>
      </div>
      <div className={`grid gap-4 ${myOffers.length > 1 ? "lg:grid-cols-2" : "max-w-xl"}`}>
        {myOffers.map(({ o, drive, score }, i) => (
          <article key={o.id} className={`card p-5 ${i === 0 && myOffers.length > 1 ? "ring-2 ring-brand" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="flex flex-wrap items-center gap-2 font-display text-lg font-extrabold text-ink">
                  {drive?.company} <OfferStatusChip status={o.status} />
                </h4>
                <p className="text-[13px] text-muted">{o.role} · {o.location}</p>
              </div>
              <div className="text-right">
                <p className="font-display text-2xl font-extrabold text-brand-dark">{score.total}<span className="text-sm text-muted">/100</span></p>
                {i === 0 && myOffers.length > 1 && <span className="chip bg-brand text-white">Highest score</span>}
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              {[["CTC", `₹${o.ctc} LPA`], ["Joining", fmtDate(o.joining)], ["Bond", o.bondYears === 0 ? "No bond" : `${o.bondYears} year`], ["Work mode", drive?.workMode ?? "—"]].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-[#faf6ea] p-3.5">
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">{k}</dt>
                  <dd className="mt-0.5 font-bold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 space-y-2.5 text-[13px]">
              {[["CTC", score.ctcPts, 60], ["Bond freedom", score.bondPts, 25], ["Location fit", score.locPts, 15]].map(([label, v, max]) => (
                <div key={label as string}>
                  <div className="mb-1 flex justify-between"><span className="text-muted">{label}</span><strong className="text-ink">{v}/{max}</strong></div>
                  <Bar value={((v as number) / (max as number)) * 100} />
                </div>
              ))}
            </div>
            {o.status !== "accepted" ? (
              <button className="btn btn-brand mt-4 w-full" onClick={() => setOfferStatus(o.id, "accepted")}>
                Accept this offer — confirm my placement
              </button>
            ) : (
              <p className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm font-bold text-brand-dark">
                <CheckCircle2 size={16} /> Accepted — you are a confirmed placement
              </p>
            )}
          </article>
        ))}
      </div>
      <p className="text-[13px] text-muted">
        Accepting an offer confirms your placement and updates the placement cell dashboard,
        analytics and reports. Talk to your placement cell before declining any offer.
      </p>
    </div>
  );
}

function ExperienceForm({ onShare }: {
  onShare: (exp: { companyType: string; role: string; round: string; topic: string; question: string; tip: string; difficulty: "Easy" | "Medium" | "Hard" }) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ companyType: "", role: "", round: "Technical", topic: "", question: "", tip: "", difficulty: "Medium" as "Easy" | "Medium" | "Hard" });
  const [busy, setBusy] = useState(false);
  if (!open) {
    return (
      <button className="btn btn-ghost btn-sm mb-4" onClick={() => setOpen(true)}>
        Share your interview experience
      </button>
    );
  }
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });
  return (
    <form className="card mb-4 grid gap-3 p-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try { await onShare(form); setOpen(false); } catch { /* toast shown by store */ }
        setBusy(false);
      }}>
      <div><label className="lbl" htmlFor="exp-company">Company type *</label>
        <input id="exp-company" className="input" required placeholder="e.g. Product company" value={form.companyType} onChange={set("companyType")} /></div>
      <div><label className="lbl" htmlFor="exp-role">Role *</label>
        <input id="exp-role" className="input" required placeholder="e.g. SDE Intern" value={form.role} onChange={set("role")} /></div>
      <div><label className="lbl" htmlFor="exp-round">Round</label>
        <select id="exp-round" className="input" value={form.round} onChange={set("round")}>
          {["Aptitude", "Coding", "Technical", "HR"].map((r) => <option key={r}>{r}</option>)}
        </select></div>
      <div><label className="lbl" htmlFor="exp-topic">Topic *</label>
        <input id="exp-topic" className="input" required placeholder="e.g. DSA, SQL, OOP" value={form.topic} onChange={set("topic")} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="exp-question">Question you were asked *</label>
        <textarea id="exp-question" className="input min-h-[70px]" required value={form.question} onChange={set("question")} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="exp-tip">Your tip for juniors *</label>
        <textarea id="exp-tip" className="input min-h-[60px]" required value={form.tip} onChange={set("tip")} /></div>
      <div><label className="lbl" htmlFor="exp-difficulty">Difficulty</label>
        <select id="exp-difficulty" className="input" value={form.difficulty} onChange={set("difficulty")}>
          {["Easy", "Medium", "Hard"].map((d) => <option key={d}>{d}</option>)}
        </select></div>
      <div className="flex items-end gap-2">
        <button type="submit" className="btn btn-brand" disabled={busy}>{busy ? "Sharing…" : "Share experience"}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}

/* ================= My profile ================= */

export function StudentProfilePage() {
  const { students, user, settings, updateProfile, toast } = usePlacement();
  const me = currentStudent(students);
  const [form, setForm] = useState<null | {
    name: string; branch: string; cgpa: string; backlogs: string;
    skills: string; graduationYear: string; rollNo: string; phone: string;
    resumeVersions: string;
  }>(null);
  const [busy, setBusy] = useState(false);
  if (!me) return <EmptyState title="Profile loading" detail="Your student profile will appear here." />;
  const f = form ?? {
    name: me.name, branch: me.branch, cgpa: String(me.cgpa),
    backlogs: String(me.backlogs), skills: me.skills.join(", "),
    graduationYear: String(me.graduationYear), rollNo: me.rollNo ?? "",
    phone: me.phone ?? "", resumeVersions: me.resumeVersions.join(", "),
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...f, [k]: e.target.value });
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <section className="card h-fit p-5 lg:col-span-2">
        <SectionTitle title={me.name} sub={`${settings.name} · ${user?.email ?? ""}`} />
        <div className="flex items-center gap-5">
          <Ring value={me.profileComplete} label="Complete" />
          <div className="space-y-1.5 text-sm text-[#3d4f63]">
            <p><strong className="text-ink">{me.branch}</strong> · Class of {me.graduationYear}</p>
            <p>CGPA <strong className="text-ink">{me.cgpa.toFixed(1)}</strong> · {me.backlogs} backlog(s)</p>
            {me.rollNo && <p>Roll no {me.rollNo}</p>}
          </div>
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-muted">
          Your CGPA, branch and backlogs decide drive eligibility. Keep them accurate —
          the placement cell can see your profile.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {me.skills.map((s) => <span key={s} className="chip bg-brand-soft px-2.5 py-1 text-brand-dark">{s}</span>)}
        </div>
      </section>
      <form className="card p-5 lg:col-span-3" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await updateProfile({
            name: f.name.trim(), branch: f.branch,
            cgpa: Number(f.cgpa), backlogs: Number(f.backlogs),
            skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean),
            graduationYear: Number(f.graduationYear),
            rollNo: f.rollNo.trim() || null, phone: f.phone.trim() || null,
            resumeVersions: f.resumeVersions.split(",").map((s) => s.trim()).filter(Boolean),
          });
          setForm(null);
          toast("Profile updated.");
        } catch {
          toast("Could not update profile — check the values and try again.", "info");
        }
        setBusy(false);
      }}>
        <SectionTitle title="Edit profile" sub="Changes apply to eligibility and match scores immediately" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="lbl" htmlFor="pf-name">Full name</label>
            <input id="pf-name" className="input" required value={f.name} onChange={set("name")} /></div>
          <div><label className="lbl" htmlFor="pf-branch">Branch</label>
            <select id="pf-branch" className="input" value={f.branch} onChange={set("branch")}>
              {["CSE", "AI & DS", "IT", "ECE", "EEE", "MECH"].map((b) => <option key={b}>{b}</option>)}
            </select></div>
          <div><label className="lbl" htmlFor="pf-cgpa">CGPA (0–10)</label>
            <input id="pf-cgpa" className="input" type="number" step="0.01" min={0} max={10} required value={f.cgpa} onChange={set("cgpa")} /></div>
          <div><label className="lbl" htmlFor="pf-backlogs">Active backlogs</label>
            <input id="pf-backlogs" className="input" type="number" min={0} max={50} required value={f.backlogs} onChange={set("backlogs")} /></div>
          <div><label className="lbl" htmlFor="pf-year">Graduation year</label>
            <input id="pf-year" className="input" type="number" min={2020} max={2040} required value={f.graduationYear} onChange={set("graduationYear")} /></div>
          <div><label className="lbl" htmlFor="pf-roll">Roll number</label>
            <input id="pf-roll" className="input" value={f.rollNo} onChange={set("rollNo")} /></div>
          <div><label className="lbl" htmlFor="pf-phone">Phone</label>
            <input id="pf-phone" className="input" value={f.phone} onChange={set("phone")} /></div>
          <div><label className="lbl" htmlFor="pf-resumes">Resume versions (comma separated)</label>
            <input id="pf-resumes" className="input" value={f.resumeVersions} onChange={set("resumeVersions")} /></div>
          <div className="sm:col-span-2"><label className="lbl" htmlFor="pf-skills">Skills (comma separated)</label>
            <input id="pf-skills" className="input" value={f.skills} onChange={set("skills")} /></div>
        </div>
        <button type="submit" className="btn btn-brand mt-5" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </form>
    </div>
  );
}
