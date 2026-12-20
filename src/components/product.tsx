"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlarmClock, ArrowRight, Award, BadgeCheck, Briefcase, Building2, CalendarDays,
  Check, ChevronRight, Download, FileSpreadsheet, GraduationCap, MapPin, Megaphone,
  Palette, Printer, Search, Send, Sparkles, Upload, Users, X,
} from "lucide-react";
import {
  announcementForStudent, audienceLabel, branchStats, calendarEvents, checkEligibility,
  daysLeft, deadlineLabel, downloadCsv, fmtDate, funnel, matchScore, offerStats,
  parseCsv, placedStudentIds,
} from "@/lib/engine";
import { currentStudent, usePlacement } from "@/lib/store";
import type { Announcement, AudienceType, Branch, OfferStatus, Student } from "@/lib/types";
import { ACCENTS, STAGES } from "@/lib/types";
import { FunnelChart } from "./charts";
import { Avatar, Bar, CompanyMark, EmptyState, Kpi, Ring, SectionTitle, StageChip } from "./ui";

const BRANCHES: Branch[] = ["CSE", "AI & DS", "IT", "ECE", "EEE", "MECH"];

/* ================= Student profile drawer (shared) ================= */

export function StudentProfile({ student, onClose }: { student: Student; onClose: () => void }) {
  const { drives, applications, offers } = usePlacement();
  const apps = applications.filter((a) => a.studentId === student.id);
  const myOffers = offers.filter((o) => o.studentId === student.id);
  const placed = myOffers.some((o) => o.status === "accepted");
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`${student.name} profile`}>
      <button aria-label="Close profile" className="fixed inset-0" onClick={onClose} />
      <div className="card relative mx-auto my-4 w-full max-w-[720px] p-5 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={student.name} size={60} />
          <div className="min-w-[200px] flex-1">
            <h3 className="font-display text-xl font-extrabold text-ink">{student.name}</h3>
            <p className="text-sm text-muted">
              {student.branch} · CGPA {student.cgpa.toFixed(1)} · {student.backlogs} backlog(s)
              {student.rollNo ? ` · ${student.rollNo}` : ""} · Class of {student.graduationYear}
            </p>
            {student.email && <p className="text-[13px] text-muted">{student.email}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {placed
                ? <span className="chip bg-brand text-white"><BadgeCheck size={12} /> Placed</span>
                : <span className="chip bg-warn-soft text-warn">Not placed yet</span>}
              <span className="chip bg-[#efe9da] text-[#7a6a3d]">{apps.length} applications</span>
              <span className="chip bg-[#efe9da] text-[#7a6a3d]">{myOffers.length} offer(s)</span>
            </div>
          </div>
          <Ring value={student.profileComplete} size={76} label="Profile" />
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <div className="mt-5">
          <p className="lbl">Skills</p>
          <div className="flex flex-wrap gap-1.5">
            {student.skills.map((s) => <span key={s} className="chip bg-brand-soft px-2.5 py-1 text-brand-dark">{s}</span>)}
          </div>
        </div>

        {myOffers.length > 0 && (
          <div className="mt-5">
            <p className="lbl">Offers</p>
            <ul className="space-y-2">
              {myOffers.map((o) => {
                const d = drives.find((x) => x.id === o.driveId);
                return (
                  <li key={o.id} className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-brand-soft/70 px-3.5 py-2.5 text-sm">
                    <CompanyMark company={d?.company ?? "?"} size={32} />
                    <strong className="text-ink">{d?.company}</strong>
                    <span className="text-muted">{o.role} · ₹{o.ctc} LPA · joins {fmtDate(o.joining)}</span>
                    <OfferStatusChip status={o.status} />
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="mt-5">
          <p className="lbl">Application timeline</p>
          {apps.length === 0
            ? <p className="text-sm text-muted">No applications yet.</p>
            : (
              <ol className="relative space-y-1 border-l-2 border-line pl-5">
                {apps.map((a) => {
                  const d = drives.find((x) => x.id === a.driveId);
                  return (
                    <li key={a.id} className="relative py-1.5">
                      <span className="absolute -left-[27px] top-3 size-3 rounded-full border-2 border-white bg-brand shadow" />
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <strong className="text-ink">{d?.company}</strong>
                        <span className="text-muted">{d?.role}</span>
                        <StageChip stage={a.stage} />
                        <span className="text-xs text-muted">match {d ? matchScore(student, d).total : "—"}%</span>
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {a.history.map((h) => `${h.stage} (${fmtDate(h.at.slice(0, 10))})`).join(" → ")} · resume {a.resumeVersion}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
        </div>
      </div>
    </div>
  );
}

export function OfferStatusChip({ status }: { status: OfferStatus }) {
  const style = status === "accepted" ? "bg-brand text-white"
    : status === "released" ? "bg-[#e3ecfa] text-[#2456a6]"
    : status === "declined" ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn";
  return (
    <span className={`chip ml-auto ${style}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {status === "accepted" ? "Accepted" : status === "released" ? "Released" : status === "declined" ? "Declined" : "Pending"}
    </span>
  );
}

/* ================= B. Student directory ================= */

export function StudentDirectory() {
  const { students, applications, offers, drives, setView } = usePlacement();
  const [q, setQ] = useState("");
  const [branch, setBranch] = useState("all");
  const [status, setStatus] = useState<"all" | "placed" | "unplaced">("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [profile, setProfile] = useState<Student | null>(null);
  const placed = placedStudentIds(offers);

  const rows = useMemo(() => students
    .filter((s) => branch === "all" || s.branch === branch)
    .filter((s) => status === "all" || (status === "placed") === placed.has(s.id))
    .filter((s) => `${s.name} ${s.branch} ${s.rollNo ?? ""} ${s.skills.join(" ")}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.cgpa - a.cgpa),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [students, q, branch, status, offers]);

  const exportRows = (list: Student[]) => downloadCsv(
    "placementos-students.csv",
    ["Name", "Roll No", "Branch", "CGPA", "Backlogs", "Placed", "Applications", "Offers", "Skills"],
    list.map((s) => [
      s.name, s.rollNo ?? "", s.branch, s.cgpa, s.backlogs,
      placed.has(s.id) ? "Yes" : "No",
      applications.filter((a) => a.studentId === s.id).length,
      offers.filter((o) => o.studentId === s.id).length,
      s.skills.join("; "),
    ]),
  );

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search name, roll no, branch or skill…" value={q}
              onChange={(e) => setQ(e.target.value)} aria-label="Search students" />
          </label>
          <select className="input w-auto" value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="Filter by branch">
            <option value="all">All branches</option>
            {BRANCHES.map((b) => <option key={b}>{b}</option>)}
          </select>
          <div className="flex gap-1.5" role="tablist" aria-label="Placement status">
            {(["all", "placed", "unplaced"] as const).map((s) => (
              <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)}
                className={`chip px-3.5 py-1.5 text-[13px] capitalize ${status === s ? "bg-ink text-white" : "bg-[#efe9da] text-[#7a6a3d]"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm">
          <span className="text-muted">{rows.length} of {students.length} students · {placed.size} placed · {selected.length} selected</span>
          <button className="btn btn-ghost btn-sm" disabled={!selected.length}
            onClick={() => exportRows(students.filter((s) => selected.includes(s.id)))}>
            <Download size={14} /> Export selected CSV
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => exportRows(rows)}>
            <Download size={14} /> Export all shown
          </button>
          <button className="btn btn-brand btn-sm ml-auto" onClick={() => setView("import")}>
            <Upload size={14} /> Import students
          </button>
        </div>
      </div>

      {rows.length === 0
        ? <EmptyState title="No students match" detail="Clear the search or change the branch/status filter." icon={<Users size={20} />} />
        : (
          <div className="card overflow-hidden">
            <div className="max-h-[640px] overflow-auto">
              <table className="tbl min-w-[860px]">
                <thead><tr>
                  <th aria-label="Select" /><th>Student</th><th>Branch</th><th>CGPA</th>
                  <th>Applications</th><th>Offers</th><th>Status</th><th aria-label="Open" />
                </tr></thead>
                <tbody>
                  {rows.map((s) => {
                    const apps = applications.filter((a) => a.studentId === s.id);
                    const offs = offers.filter((o) => o.studentId === s.id);
                    const best = offs.length ? Math.max(...offs.map((o) => o.ctc)) : null;
                    return (
                      <tr key={s.id} className="cursor-pointer" onClick={() => setProfile(s)}>
                        <td onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" checked={selected.includes(s.id)}
                            onChange={() => setSelected(selected.includes(s.id)
                              ? selected.filter((x) => x !== s.id) : [...selected, s.id])}
                            className="size-4" aria-label={`Select ${s.name}`} />
                        </td>
                        <td>
                          <span className="flex items-center gap-2.5">
                            <Avatar name={s.name} size={34} />
                            <span>
                              <strong className="flex items-center gap-1.5 leading-tight text-ink">{s.name}
                                {s.imported && <span className="chip bg-[#efe9da] text-[10px] text-[#7a6a3d]">Imported · not joined yet</span>}
                              </strong>
                              <span className="text-xs text-muted">{s.rollNo ?? "—"} · {s.skills.slice(0, 3).join(", ")}</span>
                            </span>
                          </span>
                        </td>
                        <td><span className="chip bg-[#efe9da] text-[#7a6a3d]">{s.branch}</span></td>
                        <td className="font-bold text-ink">{s.cgpa.toFixed(1)}
                          <span className="block text-xs font-normal text-muted">{s.backlogs} backlog(s)</span></td>
                        <td>{apps.length}
                          <span className="block text-xs text-muted">
                            {apps.filter((a) => a.stage !== "Offer" && a.stage !== "Rejected").length} live
                          </span></td>
                        <td>{offs.length}{best ? <span className="block text-xs text-muted">best ₹{best} LPA</span> : null}</td>
                        <td>{placed.has(s.id)
                          ? <span className="chip bg-brand text-white"><BadgeCheck size={12} /> Placed</span>
                          : <span className="chip bg-warn-soft text-warn">Unplaced</span>}</td>
                        <td><ChevronRight size={16} className="text-muted" /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      <p className="text-[13px] text-muted">
        Click any student for the full profile — applications timeline, skills, offers and readiness.
        Eligible counts across {drives.length} drives update automatically when students are imported.
      </p>
      {profile && <StudentProfile student={profile} onClose={() => setProfile(null)} />}
    </div>
  );
}

/* ================= C. Announcements ================= */

export function TpoAnnouncements() {
  const { announcements, drives, students, postAnnouncement } = usePlacement();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audienceType, setAudienceType] = useState<AudienceType>("all");
  const [audienceValue, setAudienceValue] = useState<string>(BRANCHES[0]);
  const [priority, setPriority] = useState<"normal" | "high">("normal");
  const [error, setError] = useState<string | null>(null);

  const reach = useMemo(() => {
    if (audienceType === "all") return students.length;
    if (audienceType === "branch") return students.filter((s) => s.branch === audienceValue).length;
    const d = drives.find((x) => x.id === audienceValue);
    return d ? students.filter((s) => checkEligibility(s, d).eligible).length : 0;
  }, [audienceType, audienceValue, students, drives]);

  const submit = () => {
    if (title.trim().length < 4) { setError("Give the announcement a clear title (at least 4 characters)."); return; }
    if (body.trim().length < 10) { setError("Add a little detail — students should not need to ask what it means."); return; }
    postAnnouncement({
      title: title.trim(), body: body.trim(), audienceType,
      audienceValue: audienceType === "all" ? undefined : audienceValue, priority,
    });
    setTitle(""); setBody(""); setError(null);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <section className="card h-fit p-5 lg:col-span-2">
        <SectionTitle title="New announcement" sub="Targeted students see it in notifications and on their dashboard" />
        <label className="lbl" htmlFor="ann-title">Title *</label>
        <input id="ann-title" className="input" placeholder="e.g. Shortlist published for the upcoming drive"
          value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="lbl mt-4" htmlFor="ann-body">Message *</label>
        <textarea id="ann-body" className="input min-h-[96px]" placeholder="What should students do, and by when?"
          value={body} onChange={(e) => setBody(e.target.value)} />
        <label className="lbl mt-4" htmlFor="ann-audience">Audience</label>
        <select id="ann-audience" className="input" value={audienceType}
          onChange={(e) => {
            const v = e.target.value as AudienceType;
            setAudienceType(v);
            setAudienceValue(v === "drive" ? drives[0]?.id ?? "" : BRANCHES[0]);
          }}>
          <option value="all">All students</option>
          <option value="branch">One branch</option>
          <option value="drive">Eligible for a drive</option>
        </select>
        {audienceType === "branch" && (
          <select className="input mt-2.5" value={audienceValue} onChange={(e) => setAudienceValue(e.target.value)} aria-label="Branch">
            {BRANCHES.map((b) => <option key={b}>{b}</option>)}
          </select>
        )}
        {audienceType === "drive" && (
          <select className="input mt-2.5" value={audienceValue} onChange={(e) => setAudienceValue(e.target.value)} aria-label="Drive">
            {drives.map((d) => <option key={d.id} value={d.id}>{d.company} — {d.role}</option>)}
          </select>
        )}
        <div className="mt-4 flex items-center gap-2">
          <span className="lbl !mb-0">Priority</span>
          {(["normal", "high"] as const).map((p) => (
            <button key={p} aria-pressed={priority === p} onClick={() => setPriority(p)}
              className={`chip px-3 py-1.5 capitalize ${priority === p ? (p === "high" ? "bg-danger text-white" : "bg-ink text-white") : "bg-[#efe9da] text-[#7a6a3d]"}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-brand-soft p-3.5 text-sm text-brand-dark">
          This will reach <strong>{reach} student{reach === 1 ? "" : "s"}</strong> as an in-app notification.
        </div>
        {error && <p className="mt-3 text-[13px] font-semibold text-danger">{error}</p>}
        <button className="btn btn-brand mt-4 w-full" onClick={submit}><Send size={15} /> Post announcement</button>
      </section>

      <section className="lg:col-span-3">
        <SectionTitle title="Posted announcements" sub={`${announcements.length} total`} />
        <AnnouncementList list={announcements} />
      </section>
    </div>
  );
}

function AnnouncementList({ list, studentId }: { list: Announcement[]; studentId?: string }) {
  const { drives, markAnnouncementRead } = usePlacement();
  if (!list.length)
    return <EmptyState title="No announcements yet" detail="When the placement cell posts one, it will appear here." icon={<Megaphone size={20} />} />;
  return (
    <ul className="space-y-3">
      {list.map((a) => {
        const unread = studentId ? !a.readBy.includes(studentId) : false;
        return (
          <li key={a.id} className={`card p-4 sm:p-5 ${a.priority === "high" ? "ring-1 ring-danger/40" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`grid size-9 place-items-center rounded-xl ${a.priority === "high" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-dark"}`}>
                <Megaphone size={16} />
              </span>
              <h3 className="min-w-[180px] flex-1 font-display font-bold text-ink">{a.title}</h3>
              {a.priority === "high" && <span className="chip bg-danger text-white">High priority</span>}
              {unread && <span className="chip bg-brand text-white">New</span>}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#3d4f63]">{a.body}</p>
            <p className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="chip bg-[#efe9da] text-[#7a6a3d]">{audienceLabel(a, drives)}</span>
              {new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
              {studentId && unread && (
                <button className="btn btn-ghost btn-sm ml-auto" onClick={() => markAnnouncementRead(a.id)}>
                  <Check size={13} /> Mark as read
                </button>
              )}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function StudentAnnouncements() {
  const { announcements, drives, students, applications } = usePlacement();
  const me = currentStudent(students)!;
  const mine = announcements.filter((a) => announcementForStudent(a, me, drives, applications));
  return (
    <div>
      <SectionTitle title="Announcements for you" sub="From the placement cell — targeted to your branch and drives" />
      <AnnouncementList list={mine} studentId={me.id} />
    </div>
  );
}

/* ================= D. Placement calendar ================= */

export function PlacementCalendar({ role, go }: { role: "student" | "tpo" | "recruiter"; go: (v: string) => void }) {
  const { drives, students, applications } = usePlacement();
  const me = currentStudent(students)!;
  const [kind, setKind] = useState<"all" | "deadline" | "drive" | "round">("all");
  const [mineOnly, setMineOnly] = useState(role === "student");

  const relevant = useMemo(() => {
    if (role !== "student" || !me) return drives.map((d) => d.id);
    const applied = new Set(applications.filter((a) => a.studentId === me.id).map((a) => a.driveId));
    return drives.filter((d) => applied.has(d.id) || checkEligibility(me, d).eligible).map((d) => d.id);
  }, [drives, applications, me, role]);

  const events = calendarEvents(drives)
    .filter((e) => daysLeft(e.date) >= -1 && daysLeft(e.date) <= 45)
    .filter((e) => kind === "all" || e.kind === kind)
    .filter((e) => !(role === "student" && mineOnly) || relevant.includes(e.driveId));

  const byDate = useMemo(() => {
    const map = new Map<string, typeof events>();
    events.forEach((e) => map.set(e.date, [...(map.get(e.date) ?? []), e]));
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [events]);

  const kindStyle = {
    deadline: "bg-danger-soft text-danger", drive: "bg-brand text-white", round: "bg-[#e3ecfa] text-[#2456a6]",
  } as const;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-2.5 p-4">
        <span className="flex items-center gap-2 font-display font-bold text-ink">
          <CalendarDays size={18} className="text-brand-dark" /> Next 45 days
        </span>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Event type">
          {(["all", "deadline", "drive", "round"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
              className={`chip px-3.5 py-1.5 text-[13px] capitalize ${kind === k ? "bg-ink text-white" : "bg-[#efe9da] text-[#7a6a3d]"}`}>
              {k === "all" ? "All events" : `${k}s`}
            </button>
          ))}
        </div>
        {role === "student" && (
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
            <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} className="size-4" />
            Only drives relevant to me
          </label>
        )}
        <span className="text-[13px] text-muted">{events.length} events</span>
      </div>

      {byDate.length === 0
        ? <EmptyState title="Nothing scheduled" detail="No deadlines, drive days or rounds in this window for the chosen filter." icon={<CalendarDays size={20} />} />
        : (
          <div className="space-y-4">
            {byDate.map(([date, dayEvents]) => {
              const d = new Date(`${date}T00:00:00`);
              const left = daysLeft(date);
              return (
                <section key={date} className="grid gap-3 sm:grid-cols-[92px_1fr]">
                  <div className={`h-fit rounded-2xl p-3 text-center ${left <= 1 ? "bg-danger text-white" : left <= 7 ? "bg-warn-soft text-[#6b4d10]" : "bg-white ring-1 ring-line"}`}>
                    <p className="font-display text-2xl font-extrabold leading-none">{d.getDate()}</p>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide">
                      {d.toLocaleString("en-IN", { month: "short" })} · {d.toLocaleString("en-IN", { weekday: "short" })}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold opacity-80">
                      {left < 0 ? "Yesterday" : left === 0 ? "Today" : left === 1 ? "Tomorrow" : `in ${left} days`}
                    </p>
                  </div>
                  <ul className="space-y-2.5">
                    {dayEvents.map((e) => (
                      <li key={e.id}>
                        <button
                          onClick={() => {
                            sessionStorage.setItem("pos-open-drive", e.driveId);
                            go("drives");
                            window.dispatchEvent(new Event("pos-open-drive"));
                          }}
                          className="card card-hover flex w-full items-center gap-3 p-3.5 text-left">
                          <CompanyMark company={e.company} size={40} />
                          <span className="min-w-0 flex-1">
                            <strong className="block truncate text-sm text-ink">{e.title}</strong>
                            <span className="block truncate text-xs text-muted">{e.detail}</span>
                          </span>
                          <span className={`chip capitalize ${kindStyle[e.kind]}`}>{e.kind}</span>
                          <ChevronRight size={16} className="shrink-0 text-muted" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
    </div>
  );
}

/* ================= I. Offer tracker (TPO) ================= */

export function OffersTracker() {
  const { offers, students, drives, setOfferStatus } = usePlacement();
  const [filter, setFilter] = useState<"all" | OfferStatus>("all");
  const stats = offerStats(offers);
  const rows = offers
    .filter((o) => filter === "all" || o.status === filter)
    .map((o) => ({
      o,
      student: students.find((s) => s.id === o.studentId)!,
      drive: drives.find((d) => d.id === o.driveId)!,
    }))
    .filter((r) => r.student && r.drive)
    .sort((a, b) => b.o.ctc - a.o.ctc);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Offers released" value={stats.count} sub="across all drives" icon={<Award size={16} />} />
        <Kpi label="Accepted" value={stats.accepted} sub="confirmed placements" icon={<BadgeCheck size={16} />} />
        <Kpi label="Awaiting acceptance" value={stats.released + stats.pending} sub="follow-up can convert these" icon={<AlarmClock size={16} />} />
        <Kpi label="Highest CTC" value={`₹${stats.highest} LPA`} sub={`average ₹${stats.average.toFixed(1)} LPA`} icon={<Sparkles size={16} />} />
      </div>
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Offer status">
        {(["all", "accepted", "released", "pending"] as const).map((s) => (
          <button key={s} role="tab" aria-selected={filter === s} onClick={() => setFilter(s)}
            className={`chip px-3.5 py-1.5 text-[13px] capitalize ${filter === s ? "bg-ink text-white" : "bg-[#efe9da] text-[#7a6a3d]"}`}>
            {s === "all" ? "All offers" : s}
          </button>
        ))}
      </div>
      {rows.length === 0
        ? <EmptyState title="No offers in this state" detail="Offers appear here the moment a student reaches the Offer stage." icon={<Award size={20} />} />
        : (
          <div className="card overflow-hidden">
            <div className="max-h-[600px] overflow-auto">
              <table className="tbl min-w-[820px]">
                <thead><tr><th>Student</th><th>Company</th><th>CTC</th><th>Joining</th><th>Status</th><th>Update</th></tr></thead>
                <tbody>
                  {rows.map(({ o, student, drive }) => (
                    <tr key={o.id}>
                      <td>
                        <span className="flex items-center gap-2.5">
                          <Avatar name={student.name} size={32} />
                          <span><strong className="block leading-tight text-ink">{student.name}</strong>
                            <span className="text-xs text-muted">{student.branch} · CGPA {student.cgpa.toFixed(1)}</span></span>
                        </span>
                      </td>
                      <td><strong className="block leading-tight text-ink">{drive.company}</strong>
                        <span className="text-xs text-muted">{o.role} · {o.location}</span></td>
                      <td className="font-bold text-ink">₹{o.ctc} LPA</td>
                      <td>{fmtDate(o.joining)}</td>
                      <td><OfferStatusChip status={o.status} /></td>
                      <td>
                        {o.status === "accepted"
                          ? <span className="text-xs font-semibold text-brand-dark">Confirmed placement</span>
                          : (
                            <span className="flex flex-wrap gap-1.5">
                              <button className="btn btn-brand btn-sm" onClick={() => setOfferStatus(o.id, "accepted")}>
                                <Check size={13} /> Mark accepted
                              </button>
                              {o.status === "pending" && (
                                <button className="btn btn-ghost btn-sm" onClick={() => setOfferStatus(o.id, "released")}>
                                  Mark released
                                </button>
                              )}
                            </span>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      <p className="text-[13px] text-muted">
        “Placed” everywhere in PlacementOS means an <strong>accepted</strong> offer — marking one accepted updates the
        dashboard, analytics and reports instantly.
      </p>
    </div>
  );
}

/* ================= F. CSV import ================= */

const TEMPLATE_CSV = `name,email,branch,cgpa,backlogs,skills,rollNo,graduationYear
Student Name,student@college.edu,CSE,8.5,0,React; SQL,21CSE001,2027`;

interface ImportRow { name: string; email?: string; branch: Branch; cgpa: number; backlogs: number; skills: string[]; graduationYear: number; rollNo?: string }
interface ParsedRow { student: ImportRow | null; error: string | null; raw: string[] }

function parseStudents(text: string): { rows: ParsedRow[]; headerError: string | null } {
  const grid = parseCsv(text);
  if (grid.length < 2) return { rows: [], headerError: "Paste a header row plus at least one student row." };
  const header = grid[0].map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  const col = (names: string[]) => header.findIndex((h) => names.includes(h));
  const iName = col(["name", "studentname", "student"]);
  const iBranch = col(["branch", "department", "dept"]);
  const iCgpa = col(["cgpa", "gpa"]);
  const iBacklogs = col(["backlogs", "backlog", "arrears"]);
  const iSkills = col(["skills", "skill"]);
  const iRoll = col(["rollno", "roll", "registernumber", "regno"]);
  const iEmail = col(["email", "mail"]);
  const iYear = col(["graduationyear", "year", "batch"]);
  if (iName < 0 || iBranch < 0 || iCgpa < 0)
    return { rows: [], headerError: "Header must include name, branch and cgpa columns (backlogs, skills, rollNo are optional)." };
  const branchMap: Record<string, Branch> = {
    cse: "CSE", "ai&ds": "AI & DS", aids: "AI & DS", "ai and ds": "AI & DS", it: "IT",
    ece: "ECE", eee: "EEE", mech: "MECH", mechanical: "MECH",
  };
  const rows = grid.slice(1).map((raw, i) => {
    const name = raw[iName] ?? "";
    const branchRaw = (raw[iBranch] ?? "").trim();
    const branch = branchMap[branchRaw.toLowerCase()] ??
      BRANCHES.find((b) => b.toLowerCase() === branchRaw.toLowerCase());
    const cgpa = Number(raw[iCgpa]);
    const backlogs = iBacklogs >= 0 && raw[iBacklogs] !== "" ? Number(raw[iBacklogs]) : 0;
    const skills = iSkills >= 0
      ? (raw[iSkills] ?? "").split(/[;|]/).map((s) => s.trim()).filter(Boolean) : [];
    const fail = (error: string): ParsedRow => ({ student: null, error, raw });
    if (name.length < 3) return fail("Name is missing or too short");
    if (!branch) return fail(`Unknown branch “${branchRaw}” (use CSE, AI & DS, IT, ECE, EEE or MECH)`);
    if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) return fail(`CGPA “${raw[iCgpa]}” is not between 0 and 10`);
    if (!Number.isInteger(backlogs) || backlogs < 0 || backlogs > 20) return fail(`Backlogs “${raw[iBacklogs]}” is not a valid count`);
    const email = iEmail >= 0 && raw[iEmail] ? raw[iEmail].trim() : undefined;
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(`Email "${email}" does not look valid`);
    const graduationYear = iYear >= 0 && raw[iYear] ? Number(raw[iYear]) : new Date().getFullYear() + 1;
    if (!Number.isInteger(graduationYear) || graduationYear < 2020 || graduationYear > 2040)
      return fail(`Graduation year "${raw[iYear]}" is not valid`);
    return {
      error: null, raw,
      student: {
        name, branch, cgpa, backlogs, skills, graduationYear,
        rollNo: iRoll >= 0 && raw[iRoll] ? raw[iRoll] : undefined,
        ...(email ? { email } : {}),
      },
    };
  });
  return { rows, headerError: null };
}

export function CsvImport() {
  const { students, importStudents, setView, toast } = usePlacement();
  const [text, setText] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => (text.trim() ? parseStudents(text) : null), [text]);
  const valid = parsed?.rows.filter((r) => r.student) ?? [];
  const invalid = parsed?.rows.filter((r) => r.error) ?? [];
  const duplicates = valid.filter((r) =>
    students.some((s) => s.name.toLowerCase() === r.student!.name.toLowerCase()));

  const doImport = async () => {
    try {
      const res = await importStudents(valid.map((r) => ({ ...r.student! })));
      setResult(`${res.imported} student(s) added to the directory${res.skipped ? `, ${res.skipped} skipped as duplicates` : ""}. They claim their record when they sign up with the join code and the same email.`);
      setText("");
    } catch {
      setResult("Import failed — check the rows and try again.");
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <section className="card h-fit p-5 lg:col-span-2">
        <SectionTitle title="Import students from CSV" sub="Paste rows or upload a file — preview and validation before anything is saved" />
        <div className="rounded-2xl bg-[#faf6ea] p-3.5 text-[13px] leading-relaxed text-[#5c4a16]">
          <strong>Columns:</strong> name, branch, cgpa are required.
          email, backlogs, skills (separate with <code>;</code>), rollNo and graduationYear are optional.
          Add the student email so their record links automatically when they join.
        </div>
        <textarea className="input mt-3 min-h-[170px] font-mono text-[12.5px]" value={text}
          onChange={(e) => { setText(e.target.value); setResult(null); }}
          placeholder={"name,email,branch,cgpa,backlogs,skills,rollNo\nStudent Name,student@college.edu,CSE,8.5,0,React; SQL,21CSE001"}
          aria-label="Paste CSV student data" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Upload .csv file
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden"
            aria-label="Upload CSV file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) f.text().then((t) => { setText(t); setResult(null); });
              e.target.value = "";
            }} />
          <button className="btn btn-ghost btn-sm" onClick={() => { setText(TEMPLATE_CSV); setResult(null); }}>
            <FileSpreadsheet size={14} /> Load template row
          </button>
          <button className="btn btn-ghost btn-sm"
            onClick={() => {
              downloadCsv("placementos-student-template.csv",
                ["name", "branch", "cgpa", "backlogs", "skills", "rollNo"],
                [["Student Name", "CSE", 8.5, 0, "React; SQL", "21CSE001"]]);
              toast("Template CSV downloaded.", "info");
            }}>
            <Download size={14} /> Download template
          </button>
        </div>
        {result && (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-dark">
            <Check size={16} /> {result}
            <button className="btn btn-brand btn-sm ml-auto" onClick={() => setView("directory")}>Open directory</button>
          </p>
        )}
      </section>

      <section className="lg:col-span-3">
        <SectionTitle title="Preview"
          sub={parsed ? `${valid.length} valid · ${invalid.length} with errors${duplicates.length ? ` · ${duplicates.length} already in directory (skipped)` : ""}` : "Your rows will be checked here before import"} />
        {!parsed && <EmptyState title="Nothing to preview yet" detail="Paste CSV rows, upload a file, or load the template row to see validation in action." icon={<FileSpreadsheet size={20} />} />}
        {parsed?.headerError && (
          <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">{parsed.headerError}</p>
        )}
        {parsed && !parsed.headerError && (
          <>
            <div className="card overflow-hidden">
              <div className="max-h-[440px] overflow-auto">
                <table className="tbl min-w-[640px]">
                  <thead><tr><th>Name</th><th>Branch</th><th>CGPA</th><th>Backlogs</th><th>Skills</th><th>Status</th></tr></thead>
                  <tbody>
                    {parsed.rows.map((r, i) => (
                      <tr key={i} className={r.error ? "bg-danger-soft/40" : ""}>
                        <td className="font-semibold text-ink">{r.student?.name ?? r.raw[0] ?? "—"}</td>
                        <td>{r.student?.branch ?? "—"}</td>
                        <td>{r.student ? r.student.cgpa.toFixed(1) : "—"}</td>
                        <td>{r.student?.backlogs ?? "—"}</td>
                        <td className="text-[13px] text-muted">{r.student?.skills.join(", ") || "—"}</td>
                        <td>{r.error
                          ? <span className="text-[13px] font-semibold text-danger">{r.error}</span>
                          : duplicates.some((d) => d.student!.name === r.student!.name)
                            ? <span className="chip bg-warn-soft text-warn">Already exists</span>
                            : <span className="chip bg-brand-soft text-brand-dark"><Check size={12} /> Ready</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <button className="btn btn-brand mt-4" disabled={valid.length - duplicates.length === 0} onClick={doImport}>
              <Upload size={15} /> Import {valid.length - duplicates.length} student(s)
            </button>
            {invalid.length > 0 && (
              <p className="mt-2 text-[13px] text-muted">Rows with errors are skipped — fix them and paste again to add the rest.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/* ================= E. Reports ================= */

export function Reports() {
  const { drives, students, applications, offers, settings, toast } = usePlacement();
  const placed = placedStudentIds(offers);
  const stats = offerStats(offers);
  const bs = branchStats(students, applications, offers);
  const topOffers = [...offers].sort((a, b) => b.ctc - a.ctc).slice(0, 8);
  const placementPct = students.length ? Math.round((placed.size / students.length) * 100) : 0;

  const exportStudents = () => downloadCsv("placementos-report-students.csv",
    ["Name", "Roll No", "Branch", "CGPA", "Backlogs", "Placed", "Applications", "Offers"],
    students.map((s) => [s.name, s.rollNo ?? "", s.branch, s.cgpa, s.backlogs,
      placed.has(s.id) ? "Yes" : "No",
      applications.filter((a) => a.studentId === s.id).length,
      offers.filter((o) => o.studentId === s.id).length]));
  const exportDrives = () => downloadCsv("placementos-report-drives.csv",
    ["Company", "Role", "Package Min LPA", "Package Max LPA", "Deadline", "Applied", "Offers", "Accepted"],
    drives.map((d) => [d.company, d.role, d.packageMin, d.packageMax, d.deadline,
      applications.filter((a) => a.driveId === d.id).length,
      offers.filter((o) => o.driveId === d.id).length,
      offers.filter((o) => o.driveId === d.id && o.status === "accepted").length]));
  const exportApps = () => downloadCsv("placementos-report-applications.csv",
    ["Student", "Branch", "Company", "Role", "Stage", "Resume", "Applied"],
    applications.map((a) => {
      const s = students.find((x) => x.id === a.studentId);
      const d = drives.find((x) => x.id === a.driveId);
      return [s?.name ?? "", s?.branch ?? "", d?.company ?? "", d?.role ?? "", a.stage, a.resumeVersion, a.appliedAt.slice(0, 10)];
    }));

  return (
    <div className="space-y-4">
      <div className="no-print card flex flex-wrap items-center gap-3 p-4" data-tour="reports">
        <div className="min-w-[220px] flex-1">
          <h2 className="font-display text-lg font-bold text-ink">Placement summary report</h2>
          <p className="text-sm text-muted">
            Print a clean A4 report with your college name — for management, NAAC and accreditation files.
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => { exportStudents(); toast("Students CSV downloaded.", "info"); }}>
          <Download size={14} /> Students CSV
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => { exportDrives(); toast("Drives CSV downloaded.", "info"); }}>
          <Download size={14} /> Drives CSV
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => { exportApps(); toast("Applications CSV downloaded.", "info"); }}>
          <Download size={14} /> Applications CSV
        </button>
        <button className="btn btn-brand" onClick={() => window.print()}>
          <Printer size={16} /> Print / Save as PDF
        </button>
      </div>

      {/* The printable sheet */}
      <article className="print-area card p-6 sm:p-9">
        <header className="flex flex-wrap items-start gap-4 border-b-2 border-ink pb-5">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl font-display text-base font-extrabold text-white"
            style={{ background: "linear-gradient(135deg, var(--color-brand), var(--color-ink-2))" }}>
            {settings.shortName.slice(0, 4)}
          </span>
          <div className="min-w-[240px] flex-1">
            <h2 className="font-display text-[22px] font-extrabold leading-tight text-ink">
              {settings.name}
            </h2>
            <p className="text-sm text-muted">
              {settings.city} · Training & Placement Office · {settings.season} · Academic year {settings.academicYear}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-lg font-extrabold text-brand-dark">Placement Summary</p>
            <p className="text-xs text-muted">Generated {fmtDate(new Date().toISOString().slice(0, 10))} · PlacementOS</p>
          </div>
        </header>

        <section className="print-avoid-break mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [`${placementPct}%`, "Placement rate", `${placed.size} of ${students.length} students`],
            [`${drives.length}`, "Company drives", `${applications.length} applications`],
            [`₹${stats.highest} LPA`, "Highest package", `average ₹${stats.average.toFixed(1)} LPA`],
            [`₹${stats.median.toFixed(1)} LPA`, "Median package", `${stats.count} offers released`],
          ].map(([v, l, sub]) => (
            <div key={l} className="rounded-2xl bg-[#faf6ea] p-4 text-center">
              <p className="font-display text-[22px] font-extrabold leading-none text-ink">{v}</p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-muted">{l}</p>
              <p className="text-xs text-muted">{sub}</p>
            </div>
          ))}
        </section>

        <section className="print-avoid-break mt-7">
          <h3 className="font-display text-base font-extrabold text-ink">Branch-wise placement</h3>
          <table className="tbl mt-2">
            <thead><tr><th>Branch</th><th>Students</th><th>Applied</th><th>Placed (accepted)</th><th>Placement %</th></tr></thead>
            <tbody>
              {bs.map((b) => (
                <tr key={b.branch}>
                  <td className="font-bold text-ink">{b.branch}</td>
                  <td>{b.students}</td><td>{b.applied}</td>
                  <td className="font-semibold text-brand-dark">{b.placed}</td>
                  <td className="font-bold">{b.pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-7">
          <h3 className="font-display text-base font-extrabold text-ink">Drive-wise summary</h3>
          <table className="tbl mt-2">
            <thead><tr><th>Company</th><th>Role</th><th>Package</th><th>Applied</th><th>Offers</th><th>Accepted</th></tr></thead>
            <tbody>
              {drives.map((d) => (
                <tr key={d.id}>
                  <td className="font-semibold text-ink">{d.company}</td>
                  <td>{d.role}</td>
                  <td>₹{d.packageMin}–{d.packageMax} LPA</td>
                  <td>{applications.filter((a) => a.driveId === d.id).length}</td>
                  <td>{offers.filter((o) => o.driveId === d.id).length}</td>
                  <td className="font-semibold text-brand-dark">
                    {offers.filter((o) => o.driveId === d.id && o.status === "accepted").length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="print-avoid-break mt-7">
          <h3 className="font-display text-base font-extrabold text-ink">Top offers</h3>
          <table className="tbl mt-2">
            <thead><tr><th>Student</th><th>Branch</th><th>Company</th><th>CTC</th><th>Status</th></tr></thead>
            <tbody>
              {topOffers.map((o) => {
                const s = students.find((x) => x.id === o.studentId);
                const d = drives.find((x) => x.id === o.driveId);
                return (
                  <tr key={o.id}>
                    <td className="font-semibold text-ink">{s?.name}</td>
                    <td>{s?.branch}</td>
                    <td>{d?.company}</td>
                    <td className="font-bold">₹{o.ctc} LPA</td>
                    <td className="capitalize">{o.status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <footer className="mt-8 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          <p>
            Package statistics — highest ₹{stats.highest} LPA · average ₹{stats.average.toFixed(1)} LPA ·
            median ₹{stats.median.toFixed(1)} LPA · lowest ₹{stats.lowest} LPA.
            “Placed” counts students who have accepted an offer ({stats.accepted} accepted,
            {" "}{stats.released + stats.pending} awaiting acceptance).
          </p>
          <p className="mt-1">
            Generated from {settings.name}'s live placement records in PlacementOS.
          </p>
          <p className="mt-4 flex flex-wrap justify-between gap-2 font-semibold text-ink">
            <span>Training & Placement Officer</span>
            <span>{settings.shortName} · {settings.city}</span>
          </p>
        </footer>
      </article>
    </div>
  );
}

/* ================= A. White-label settings ================= */

export function CollegeSettingsPage() {
  const { settings, updateSettings, regenerateCodes, toast, drives, students, offers } = usePlacement();
  const placedCount = placedStudentIds(offers).size;
  const [draft, setDraft] = useState(settings);
  useEffect(() => { setDraft(settings); }, [settings.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify({ ...draft, joinCode: undefined, recruiterCode: undefined }) !==
    JSON.stringify({ ...settings, joinCode: undefined, recruiterCode: undefined });

  const apply = (patch: Partial<typeof settings>) => {
    setDraft({ ...draft, ...patch });
  };
  const save = async () => {
    const { name, shortName, city, accent, season, academicYear } = draft;
    await updateSettings({ name, shortName, city, accent, season, academicYear });
    toast(`College settings saved for ${name}.`);
  };
  const copyCode = async (code?: string) => {
    if (!code) return;
    try { await navigator.clipboard.writeText(code); toast("Code copied — share it with the right people only.", "info"); }
    catch { toast("Copy failed — select the code and copy it manually.", "info"); }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <section className="card h-fit p-5 sm:p-6 lg:col-span-3">
        <SectionTitle title="Your college, your brand"
          sub="Your college branding across student workspaces and printed reports" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="lbl" htmlFor="set-name">College name</label>
            <input id="set-name" className="input" value={draft.name}
              onChange={(e) => apply({ name: e.target.value })} placeholder="Your college name" />
            <p className="mt-1 text-xs text-muted">Shown to your students, recruiters and on printed reports.</p>
          </div>
          <div>
            <label className="lbl" htmlFor="set-short">Short name / monogram</label>
            <input id="set-short" className="input" value={draft.shortName} maxLength={6}
              onChange={(e) => apply({ shortName: e.target.value.toUpperCase() })} placeholder="e.g. RIT" />
          </div>
          <div>
            <label className="lbl" htmlFor="set-city">City</label>
            <input id="set-city" className="input" value={draft.city}
              onChange={(e) => apply({ city: e.target.value })} placeholder="Coimbatore" />
          </div>
          <div>
            <label className="lbl" htmlFor="set-season">Placement season</label>
            <select id="set-season" className="input" value={draft.season}
              onChange={(e) => apply({ season: e.target.value })}>
              {["Placement Season 2025–26", "Placement Season 2026–27", "Placement Season 2027–28"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="lbl" htmlFor="set-year">Academic year</label>
            <select id="set-year" className="input" value={draft.academicYear}
              onChange={(e) => apply({ academicYear: e.target.value })}>
              {["2025–26", "2026–27", "2027–28"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <p className="lbl mt-6 flex items-center gap-1.5"><Palette size={13} /> Accent colour</p>
        <div className="flex flex-wrap gap-2.5">
          {ACCENTS.map((a) => (
            <button key={a.key} aria-pressed={draft.accent === a.key} onClick={() => apply({ accent: a.key })}
              className={`flex items-center gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-sm font-bold transition ${
                draft.accent === a.key ? "border-ink bg-white shadow-md" : "border-line bg-white hover:border-muted"}`}>
              <span className="size-6 rounded-full ring-2 ring-white" style={{ background: `linear-gradient(135deg, ${a.brand}, ${a.brandDark})` }} />
              {a.label}
              {draft.accent === a.key && <Check size={15} className="text-brand-dark" />}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <button className="btn btn-brand" onClick={save} disabled={!dirty}>
            <Check size={15} /> Save settings
          </button>
          <span className="self-center text-[13px] text-muted">
            {dirty ? "Unsaved changes — preview updates as you type." : "All changes saved."}
          </span>
        </div>
      </section>

      <section className="lg:col-span-2">
        <SectionTitle title="Live preview" sub="How students and management will see it" />
        <div className="overflow-hidden rounded-[20px] shadow-xl ring-1 ring-line">
          <div className="p-5 text-[#f4f1e8]" style={{ background: "linear-gradient(160deg, #10283f, var(--color-ink))" }}>
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-[14px] font-display text-sm font-extrabold text-white"
                style={{ background: "linear-gradient(135deg, var(--color-brand), var(--color-brand-dark))" }}>
                {draft.shortName.slice(0, 4) || "—"}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display font-extrabold">{draft.name || "Your College"}</span>
                <span className="flex items-center gap-1 text-xs text-[#8fb3a4]">
                  <MapPin size={11} /> {draft.city} · {draft.season}
                </span>
              </span>
            </div>
            <p className="mt-4 font-display text-xl font-extrabold leading-snug">
              Campus placements,<br /><span className="text-brand">finally organised.</span>
            </p>
            <button className="btn btn-brand btn-sm mt-3" onClick={() => toast("This is a preview — the real button is on the landing page.", "info")}>
              <GraduationCap size={14} /> Student login
            </button>
          </div>
          <div className="space-y-2.5 bg-white p-4">
            {[["Placement rate", `${students.length ? Math.round((placedCount / students.length) * 100) : 0}%`],
              ["Active drives", `${drives.length}`], ["Offers accepted", `${placedCount}`]].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between rounded-xl bg-[#faf6ea] px-3.5 py-2.5 text-sm">
                <span className="text-muted">{l}</span><strong className="text-ink">{v}</strong>
              </div>
            ))}
            <p className="pt-1 text-center text-[11px] text-muted">
              Report header, sidebar and landing page all carry this branding.
            </p>
          </div>
        </div>
        <div className="card mt-4 p-4">
          <h3 className="font-display font-bold text-ink">Invite codes</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Students join your workspace with the student code. Recruiters join with the
            recruiter code and their company name — they only see drives for that company.
            Keep both codes private to the right audience.
          </p>
          <div className="mt-3 space-y-2.5">
            {([["Student join code", settings.joinCode], ["Recruiter code", settings.recruiterCode]] as const).map(([label, code]) => (
              <div key={label} className="flex items-center gap-2 rounded-2xl bg-[#faf6ea] px-3.5 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-muted">{label}</span>
                  <span className="block truncate font-mono text-[15px] font-bold tracking-wider text-ink">{code ?? "—"}</span>
                </span>
                <button className="btn btn-ghost btn-sm" onClick={() => copyCode(code)}>Copy</button>
              </div>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm mt-3"
            onClick={() => { if (confirm("Generate new invite codes? The old codes will stop working immediately.")) regenerateCodes(); }}>
            Regenerate codes
          </button>
        </div>
      </section>
    </div>
  );
}

/* ================= G. Recruiter workspace ================= */

export function RecruiterDashboard({ go }: { go: (v: string) => void }) {
  const { drives, students, applications, offers, settings, user } = usePlacement();
  const company = user?.company ?? "Your company";
  const myDrives = drives;
  const myApps = applications.filter((a) => myDrives.some((d) => d.id === a.driveId));
  const myOffers = offers.filter((o) => myDrives.some((d) => d.id === o.driveId));
  const top = [...myApps]
    .map((a) => ({ a, s: students.find((x) => x.id === a.studentId)!, d: myDrives.find((x) => x.id === a.driveId)! }))
    .filter((r) => r.s && r.d && r.a.stage !== "Rejected")
    .sort((x, y) => matchScore(y.s, y.d).total - matchScore(x.s, x.d).total)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[20px] p-6 text-[#e9f0e9] sm:p-7"
        style={{ background: "linear-gradient(130deg, var(--color-ink), var(--color-ink-2) 60%, var(--color-brand-dark))" }}>
        <div className="relative flex flex-wrap items-center gap-4">
          <CompanyMark company={company} size={58} />
          <div className="min-w-[240px] flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8fb3a4]">Recruiter workspace</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">{company} at {settings.shortName}</h2>
            <p className="mt-1 max-w-xl text-sm text-[#c9d8e4]">
              See only your drives and applicants. Shortlist, advance or reject — the student and the
              placement cell see the same status instantly.
            </p>
          </div>
          <button className="btn btn-brand px-5 py-3" onClick={() => go("candidates")}>
            Review candidates <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {myDrives.length === 0 && (
        <EmptyState title="No drives for your company yet"
          detail={`When ${settings.name} publishes a drive for ${company}, it will appear here with its applicants. Make sure the company name on the drive matches yours exactly.`}
          icon={<Building2 size={20} />} />
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Your drives" value={myDrives.length} sub={myDrives.map((d) => d.role).join(", ")} icon={<Building2 size={16} />} />
        <Kpi label="Applicants" value={myApps.length} sub="for your drives" icon={<Users size={16} />} />
        <Kpi label="In final rounds" value={myApps.filter((a) => ["Technical", "HR"].includes(a.stage)).length} sub="Technical + HR" icon={<Briefcase size={16} />} />
        <Kpi label="Offers" value={myOffers.length} sub={`${myOffers.filter((o) => o.status === "accepted").length} accepted`} icon={<Award size={16} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <SectionTitle title="Your applicant funnel" sub="How candidates move through your rounds" />
          <FunnelChart data={funnel(myApps)} />
        </section>
        <section className="card p-5 lg:col-span-2">
          <SectionTitle title="Top matched candidates" sub="Ranked by the same explainable match score"
            action={<button className="btn btn-ghost btn-sm" onClick={() => go("candidates")}>All <ChevronRight size={14} /></button>} />
          <ul className="space-y-2.5">
            {top.map(({ a, s, d }) => (
              <li key={a.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                <Avatar name={s.name} size={38} />
                <span className="min-w-0 flex-1">
                  <strong className="block truncate text-sm text-ink">{s.name}</strong>
                  <span className="text-xs text-muted">{s.branch} · CGPA {s.cgpa.toFixed(1)}</span>
                </span>
                <span className="chip bg-brand-soft text-brand-dark">{matchScore(s, d).total}% match</span>
                <StageChip stage={a.stage} />
              </li>
            ))}
          </ul>
          {myDrives.map((d) => (
            <p key={d.id} className="mt-3 flex items-center gap-2 rounded-xl bg-warn-soft px-3.5 py-2.5 text-[13px] font-semibold text-[#6b4d10]">
              <AlarmClock size={15} /> {d.company} applications {deadlineLabel(d.deadline).toLowerCase()} · drive {fmtDate(d.driveDate)}
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}

export function RecruiterCandidates() {
  const { drives, students, applications, setStage, user } = usePlacement();
  const company = user?.company ?? "your company";
  const [q, setQ] = useState("");
  const [stage, setStageFilter] = useState("all");
  const [profile, setProfile] = useState<Student | null>(null);
  const myDrives = drives;

  const rows = applications
    .filter((a) => myDrives.some((d) => d.id === a.driveId))
    .map((a) => ({
      a,
      s: students.find((x) => x.id === a.studentId)!,
      d: myDrives.find((x) => x.id === a.driveId)!,
    }))
    .filter((r) => r.s && r.d)
    .filter((r) => stage === "all" || r.a.stage === stage)
    .filter((r) => `${r.s.name} ${r.s.branch} ${r.s.skills.join(" ")}`.toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => matchScore(y.s, y.d).total - matchScore(x.s, x.d).total);

  const exportCsv = () => downloadCsv("placementos-candidates.csv",
    ["Candidate", "Branch", "CGPA", "Match %", "Stage", "Resume", "Skills"],
    rows.map(({ a, s, d }) => [s.name, s.branch, s.cgpa, matchScore(s, d).total, a.stage, a.resumeVersion, s.skills.join("; ")]));

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search candidates or skills…" value={q}
              onChange={(e) => setQ(e.target.value)} aria-label="Search candidates" />
          </label>
          <select className="input w-auto" value={stage} onChange={(e) => setStageFilter(e.target.value)} aria-label="Filter by stage">
            <option value="all">All stages</option>
            {[...STAGES, "Rejected" as const].map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-ghost" onClick={exportCsv}><Download size={15} /> Export CSV</button>
        </div>
        <p className="mt-2.5 text-[13px] text-muted">
          {rows.length} candidates for {company} · ranked by match score. Actions update the
          student and TPO views instantly.
        </p>
      </div>

      {rows.length === 0
        ? <EmptyState title="No candidates match" detail="Clear the search or stage filter." icon={<Users size={20} />} />
        : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ a, s, d }) => {
              const m = matchScore(s, d);
              const done = a.stage === "Offer" || a.stage === "Rejected";
              return (
                <article key={a.id} className="card card-hover flex flex-col p-5">
                  <div className="flex items-start gap-3">
                    <Avatar name={s.name} size={46} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display font-bold text-ink">{s.name}</h3>
                      <p className="text-[13px] text-muted">{s.branch} · CGPA {s.cgpa.toFixed(1)} · {s.backlogs} backlog(s)</p>
                    </div>
                    <span className="chip bg-brand-soft text-brand-dark">{m.total}% match</span>
                  </div>
                  <div className="mt-3"><Bar value={m.total} /></div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {d.skills.map((sk) => (
                      <span key={sk} className={`chip ${s.skills.includes(sk) ? "bg-brand-soft text-brand-dark" : "bg-[#efe9da] text-[#7a6a3d]"}`}>{sk}</span>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted">Resume: {a.resumeVersion} · Applied {fmtDate(a.appliedAt.slice(0, 10))}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    <StageChip stage={a.stage} />
                    <span className="ml-auto flex gap-1.5">
                      <button className="btn btn-ghost btn-sm" onClick={() => setProfile(s)}>Profile</button>
                      {!done && (
                        <>
                          <button className="btn btn-brand btn-sm" onClick={() => {
                            const next = STAGES[STAGES.indexOf(a.stage) + 1];
                            if (next) setStage(a.id, next);
                          }}>
                            {a.stage === "Applied" ? "Shortlist" : "Advance"} <ArrowRight size={13} />
                          </button>
                          <button className="btn btn-ghost btn-sm text-danger" onClick={() => setStage(a.id, "Rejected")}>
                            Reject
                          </button>
                        </>
                      )}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      {profile && <StudentProfile student={profile} onClose={() => setProfile(null)} />}
    </div>
  );
}

export function RecruiterDrives() {
  const { drives, students, applications, user } = usePlacement();
  const myDrives = drives;
  return (
    <div className="space-y-4">
      {myDrives.length === 0 && (
        <EmptyState title="No drives yet"
          detail={`Drives published for ${user?.company ?? "your company"} will appear here.`}
          icon={<Building2 size={20} />} />
      )}
      {myDrives.map((d) => {
        const apps = applications.filter((a) => a.driveId === d.id);
        const eligible = students.filter((s) => checkEligibility(s, d).eligible).length;
        return (
          <article key={d.id} className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start gap-4">
              <CompanyMark company={d.company} size={54} />
              <div className="min-w-[220px] flex-1">
                <h3 className="font-display text-lg font-extrabold text-ink">{d.company} — {d.role}</h3>
                <p className="text-sm text-muted">{d.location} · {d.workMode} · ₹{d.packageMin}–{d.packageMax} LPA · {d.openings} openings</p>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#3d4f63]">{d.about}</p>
              </div>
              <span className={`chip ${daysLeft(d.deadline) <= 3 ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn"}`}>
                <AlarmClock size={12} /> {deadlineLabel(d.deadline)}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {[["Eligible students", `${eligible}`], ["Applied", `${apps.length}`],
                ["Shortlisted+", `${apps.filter((a) => a.stage !== "Rejected" && STAGES.indexOf(a.stage) >= 1).length}`],
                ["Offers", `${apps.filter((a) => a.stage === "Offer").length}`]].map(([l, v]) => (
                <div key={l} className="rounded-2xl bg-[#faf6ea] p-3.5 text-center">
                  <p className="font-display text-xl font-extrabold text-ink">{v}</p>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{l}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-muted">
              Eligibility: CGPA ≥ {d.minCgpa.toFixed(1)} · {d.branches.join(", ")} · max {d.maxBacklogs} backlog(s) ·
              Rounds: {d.rounds.join(" → ")} · Drive {fmtDate(d.driveDate)}
            </p>
          </article>
        );
      })}
      <p className="text-[13px] text-muted">
        Recruiters see only their own drives and applicants — never other companies' data or the full student directory.
      </p>
    </div>
  );
}
