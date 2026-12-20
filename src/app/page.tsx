"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight, Award, BarChart3, BellRing, Building2, CalendarDays, Check,
  CheckCircle2, ChevronDown, FileBarChart, FileSpreadsheet, GraduationCap,
  KeyRound, ListChecks, Megaphone, MessageCircle, MessageCircleWarning,
  Palette, Search, ShieldCheck, SlidersHorizontal, Sparkles, Target, Upload,
  Users, Wallet,
} from "lucide-react";
import { Logo } from "@/components/shell";
import { Bar, Reveal, StageChip, Toasts } from "@/components/ui";
import { usePlacement } from "@/lib/store";

const WHATSAPP =
  "https://wa.me/918072392551?text=" +
  encodeURIComponent("Hi, I want to know more about PlacementOS for my college (College Plan ₹8,000/year).");

export default function Landing() {
  const { user, bootstrap } = usePlacement();
  useEffect(() => { void bootstrap(); }, [bootstrap]);

  return (
    <div className="min-h-screen bg-ivory">
      <header className="sticky top-0 z-40 border-b border-line bg-ivory/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-4 py-3.5 sm:px-6">
          <Logo />
          <nav className="ml-4 hidden items-center gap-6 text-sm font-semibold text-[#3d4f63] md:flex" aria-label="Sections">
            <a href="#problem" className="hover:text-brand-dark">Problem</a>
            <a href="#how" className="hover:text-brand-dark">How it works</a>
            <a href="#features" className="hover:text-brand-dark">Features</a>
            <a href="#pricing" className="hover:text-brand-dark">Pricing</a>
            <a href="#faq" className="hover:text-brand-dark">FAQ</a>
          </nav>
          <div className="ml-auto flex gap-2">
            {user ? (
              <Link href={`/${user.role}`} className="btn btn-brand btn-sm">
                Open my workspace <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm hidden min-[480px]:inline-flex">Log in</Link>
                <Link href="/signup" className="btn btn-brand btn-sm whitespace-nowrap">
                  Create workspace <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mesh relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -right-24 top-16 hidden size-[380px] rounded-full border-[26px] border-brand-soft/70 lg:block" />
        <div className="relative mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-2 lg:pb-28 lg:pt-20">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: "easeOut" }}>
            <span className="chip bg-white px-3 py-1.5 text-brand-dark shadow-sm ring-1 ring-line">
              <Sparkles size={13} /> For students, the placement cell & recruiters
            </span>
            <h1 className="mt-5 font-display text-[36px] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-[58px]">
              Campus placements,<br />
              <span className="grad-text">finally organised.</span>
            </h1>
            <p className="mt-5 max-w-[540px] text-[16px] leading-relaxed text-[#3d4f63] sm:text-lg">
              No more drives buried in WhatsApp forwards, eligibility hidden in PDFs, or results
              tracked in spreadsheets. PlacementOS gives every college its own workspace — students
              see a clear pipeline, and the placement cell sees the whole batch live, under the
              college's own name.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="btn btn-brand px-6 py-3.5 text-[15px]">
                <Building2 size={18} /> Create your college workspace
              </Link>
              <Link href="/login" className="btn btn-ink px-6 py-3.5 text-[15px]">
                <GraduationCap size={18} /> Log in
              </Link>
            </div>
            <p className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand" /> Free trial workspace</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand" /> Students join with one code</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand" /> College Plan ₹8,000/year</span>
            </p>
            <dl className="mt-10 grid max-w-[560px] grid-cols-3 gap-4">
              {[
                ["3", "workspaces — student, TPO, recruiter"],
                ["1", "join code for the whole batch"],
                ["₹8,000", "per year for the full college plan"],
              ].map(([v, l]) => (
                <div key={l} className="border-l-2 border-brand pl-3">
                  <dd className="font-display text-[22px] font-extrabold leading-none text-ink sm:text-2xl">{v}</dd>
                  <dd className="mt-1 text-[11px] leading-tight text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          {/* Product visual: the real workflow, no invented numbers */}
          <motion.div initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: "easeOut" }} className="relative pb-8">
            <div aria-hidden className="absolute inset-x-8 -bottom-2 top-10 rounded-[28px] bg-ink/10 blur-2xl" />
            <div className="card relative overflow-hidden shadow-2xl">
              <div className="flex items-center gap-2 border-b border-line bg-[#fdfbf6] px-4 py-3">
                <span className="size-2.5 rounded-full bg-danger/70" /><span className="size-2.5 rounded-full bg-warn/70" /><span className="size-2.5 rounded-full bg-brand/80" />
                <span className="ml-2 truncate text-xs font-semibold text-muted">
                  placementos · your college workspace
                </span>
                <span className="chip ml-auto bg-brand-soft text-brand-dark">Live product</span>
              </div>
              <div className="space-y-3 p-4 sm:p-5">
                {[
                  { icon: <Building2 size={17} />, title: "TPO publishes a drive", body: "Package, eligibility rules, rounds and deadline — set once.", chip: "Drive live" },
                  { icon: <BellRing size={17} />, title: "Eligible students are notified", body: "Only students who meet the CGPA, branch and backlog rules.", chip: "In-app alert" },
                  { icon: <ListChecks size={17} />, title: "Rounds tracked together", body: "Student, placement cell and recruiter see the same status.", chip: "One pipeline" },
                  { icon: <Award size={17} />, title: "Offer released & accepted", body: "Accepted offers become confirmed placements in reports.", chip: "Placed" },
                ].map((row) => (
                  <div key={row.title} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-3 shadow-sm">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-dark">{row.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{row.title}</p>
                      <p className="truncate text-xs text-muted">{row.body}</p>
                    </div>
                    <span className="chip shrink-0 bg-[#efe9da] text-[#7a6a3d]">{row.chip}</span>
                  </div>
                ))}
                <div className="rounded-2xl bg-ink px-4 py-3.5 text-[#e9f0e9]">
                  <div className="relative flex items-center justify-between text-[9px] font-bold uppercase tracking-wide sm:text-[10px]">
                    <span aria-hidden className="absolute left-0 right-0 top-1/2 h-[3px] -translate-y-1/2 rounded bg-white/15" />
                    <span aria-hidden className="pipeline-dot absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-[#5fd3a5] shadow-[0_0_12px_#5fd3a5]" />
                    {["Applied", "Shortlist", "Coding", "Technical", "HR", "Offer"].map((s, i) => (
                      <span key={s} className={`relative z-10 rounded-full px-1.5 py-0.5 ${i === 5 ? "bg-brand text-white" : "bg-ink text-[#a9bfd2]"}`}>{s}</span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-soft px-3.5 py-3 text-[13px] font-semibold text-brand-dark">
                  <KeyRound size={15} /> Students join with one code from the placement cell — no admin approval queue.
                </div>
              </div>
            </div>
            <div className="card floaty absolute -bottom-1 -left-2 flex items-center gap-2.5 px-4 py-3 shadow-xl sm:-left-6">
              <span className="grid size-9 place-items-center rounded-xl bg-brand text-white"><Target size={17} /></span>
              <span className="text-[13px] leading-tight">
                <strong className="block text-ink">Explainable match score</strong>
                <span className="text-muted">eligibility · skills · CGPA</span>
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Problem */}
      <section id="problem" className="border-b border-line bg-white">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-dark">The real problem</p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-ink sm:text-[40px] sm:leading-[1.12]">
              Placements run on forwards, PDFs and spreadsheets. <span className="text-brand">Students pay the price.</span>
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { icon: <MessageCircleWarning size={20} />, title: "Drives get buried", body: "A drive notice arrives as a WhatsApp forward between 200 other messages. Eligible students simply never see it — and the deadline passes.", stat: "Eligible students miss drives they never saw" },
              { icon: <FileSpreadsheet size={20} />, title: "Results live in spreadsheets", body: "Shortlists are Excel files passed around by email. Nobody can answer “how many AI & DS students are placed?” without an hour of manual counting.", stat: "Management reports take days to prepare" },
              { icon: <Search size={20} />, title: "Students are lost", body: "“Am I eligible? Which round am I in? What should I prepare?” Today the answer is: ask the CR, ask the TPO, or guess.", stat: "The same questions, asked 200 times" },
            ].map((c, i) => (
              <Reveal key={c.title} delay={i * 0.08}>
                <article className="card card-hover h-full p-6">
                  <span className="grid size-11 place-items-center rounded-[13px] bg-danger-soft text-danger">{c.icon}</span>
                  <h3 className="mt-4 font-display text-lg font-bold text-ink">{c.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3d4f63]">{c.body}</p>
                  <p className="mt-4 border-t border-dashed border-line pt-3 text-[13px] font-bold text-danger">{c.stat}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <Reveal>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-dark">How it works</p>
          <h2 className="mt-2 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-ink sm:text-[40px] sm:leading-[1.12]">
            Live for your college in <span className="text-brand">four steps.</span>
          </h2>
        </Reveal>
        <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: <Building2 size={20} />, title: "TPO creates the workspace", body: "Sign up with your college name, city and season. Your branding, your accent colour, your workspace." },
            { icon: <KeyRound size={20} />, title: "Share the join code", body: "Students sign up with the student code and their profile. Recruiters get a separate code and see only their company's drives." },
            { icon: <Users size={20} />, title: "Students join & apply", body: "Every drive shows eligibility and a match score. Eligible students are notified the moment a drive is published." },
            { icon: <BarChart3 size={20} />, title: "Drives in one place", body: "Shortlists, rounds, offers, announcements, analytics and printable reports — one source of truth for the whole season." },
          ].map((s, i) => (
            <Reveal key={s.title} delay={i * 0.07}>
              <li className="card card-hover relative h-full p-6">
                <span className="absolute right-5 top-5 font-display text-4xl font-extrabold text-brand-soft">{i + 1}</span>
                <span className="grid size-11 place-items-center rounded-[13px] bg-brand-soft text-brand-dark">{s.icon}</span>
                <h3 className="mt-4 font-display text-lg font-bold text-ink">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#3d4f63]">{s.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section id="features" className="border-y border-line bg-white">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-dark">What PlacementOS does</p>
            <h2 className="mt-2 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-ink sm:text-[40px] sm:leading-[1.12]">
              One pipeline for students. <span className="text-brand">One live picture</span> for the TPO.
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            <Reveal className="md:col-span-2">
              <article className="card card-hover grid h-full gap-5 p-6 sm:grid-cols-2 sm:p-7">
                <div>
                  <span className="grid size-11 place-items-center rounded-[13px] bg-brand-soft text-brand-dark"><Target size={20} /></span>
                  <h3 className="mt-4 font-display text-xl font-bold text-ink">Explainable match score</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3d4f63]">
                    Every drive shows why it matches — eligibility, skill overlap and CGPA headroom,
                    with the exact points and the exact reason when a student is not eligible. No black box.
                  </p>
                  <Link href="/signup" className="btn btn-ghost btn-sm mt-4">Try it in your workspace <ArrowRight size={14} /></Link>
                </div>
                <div className="space-y-3 self-center rounded-2xl bg-[#faf6ea] p-4 text-[13px]">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-muted">How the score is built</p>
                  {[["Eligibility rules", 40, 40], ["Skill overlap", 40, 40], ["CGPA headroom", 20, 20]].map(([l, v, max]) => (
                    <div key={l as string}>
                      <div className="mb-1 flex justify-between"><span className="text-muted">{l}</span><strong className="text-ink">up to {v} pts</strong></div>
                      <Bar value={((v as number) / (max as number)) * 100} />
                    </div>
                  ))}
                  <p className="pt-1 text-[13px] font-semibold text-brand-dark">Computed from the student's real profile, per drive.</p>
                </div>
              </article>
            </Reveal>
            <Reveal delay={0.08}>
              <article className="card card-hover h-full p-6">
                <span className="grid size-11 place-items-center rounded-[13px] bg-brand-soft text-brand-dark"><SlidersHorizontal size={20} /></span>
                <h3 className="mt-4 font-display text-lg font-bold text-ink">What-if simulator</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#3d4f63]">
                  “If my CGPA improves, which drives unlock?” Students move sliders and see instantly —
                  motivation before the drive, not after a rejection.
                </p>
              </article>
            </Reveal>
            {[
              { icon: <BellRing size={20} />, title: "Notifications that reach", body: "New drives, shortlists, round results, offers and announcements — in-app notifications for exactly the right students, targeted by branch or drive." },
              { icon: <CalendarDays size={20} />, title: "Placement calendar", body: "Deadlines, drive days and round dates derived automatically from every drive. Students see only what is relevant to them." },
              { icon: <Upload size={20} />, title: "CSV student import", body: "Import the whole batch with validation and duplicate checks. Students claim their record when they join with the same email." },
              { icon: <Megaphone size={20} />, title: "Targeted announcements", body: "Post to all students, one branch, or everyone eligible for a drive — with read tracking, so the TPO knows who saw it." },
              { icon: <Award size={20} />, title: "Offer comparison", body: "Students compare offers on CTC, bond and location with a transparent score. Accepting confirms the placement everywhere instantly." },
              { icon: <FileBarChart size={20} />, title: "Reports without Excel", body: "Branch placement, round drop-off, package distribution and a printable A4 summary with your college name — for management and accreditation." },
              { icon: <Palette size={20} />, title: "Your college, your brand", body: "College name, short name, city, season and accent colour across student workspaces, recruiter views and printed reports." },
              { icon: <ShieldCheck size={20} />, title: "Private by college", body: "Every record belongs to one college workspace. Recruiters see only their company's drives and applicants — never another college's data." },
            ].map((c, i) => (
              <Reveal key={c.title} delay={(i % 3) * 0.06}>
                <article className="card card-hover h-full p-6">
                  <span className="grid size-11 place-items-center rounded-[13px] bg-brand-soft text-brand-dark">{c.icon}</span>
                  <h3 className="mt-4 font-display text-lg font-bold text-ink">{c.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3d4f63]">{c.body}</p>
                </article>
              </Reveal>
            ))}
          </div>

          {/* Role strip */}
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { role: "Student", icon: <GraduationCap size={20} />, points: ["Drives ranked by match score", "Round-by-round application tracking", "Prep checklists & interview experiences"] },
              { role: "Placement Cell (TPO)", icon: <Building2 size={20} />, points: ["Drive builder with live eligibility count", "Pipeline, directory, offers & analytics", "Announcements, calendar & printable reports"] },
              { role: "Recruiter", icon: <Users size={20} />, points: ["Only your company's drives", "Candidates ranked by match score", "Shortlist or advance in one click"] },
            ].map((r) => (
              <article key={r.role} className="rounded-[18px] bg-ink p-6 text-[#e9f0e9]">
                <span className="grid size-11 place-items-center rounded-[13px] bg-white/10 text-[#5fd3a5]">{r.icon}</span>
                <h3 className="mt-4 font-display text-lg font-bold">{r.role} workspace</h3>
                <ul className="mt-2.5 space-y-1.5 text-sm text-[#c9d8e4]">
                  {r.points.map((pt) => (
                    <li key={pt} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-[#5fd3a5]" /> {pt}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-24">
        <Reveal>
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.12em] text-brand-dark">Pricing</p>
          <h2 className="mx-auto mt-2 max-w-2xl text-center font-display text-3xl font-extrabold tracking-tight text-ink sm:text-[40px] sm:leading-[1.12]">
            Start free. <span className="text-brand">One simple college plan.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-[15px] text-muted">
            No per-student pricing, no setup fee. Billing is manual for now — talk to us on
            WhatsApp and we activate your college plan.
          </p>
        </Reveal>
        <div className="mx-auto mt-10 grid max-w-[880px] grid-cols-1 gap-4 md:grid-cols-2">
          <Reveal>
            <article className="card flex h-full flex-col p-7">
              <h3 className="font-display text-lg font-bold text-ink">Free Trial Workspace</h3>
              <p className="mt-1 text-sm text-muted">Create your college workspace and run it with your real students.</p>
              <p className="mt-5 font-display text-4xl font-extrabold text-ink">₹0</p>
              <p className="text-[13px] text-muted">to get started</p>
              <ul className="mt-5 space-y-2.5 text-sm text-[#3d4f63]">
                {[
                  "College workspace with join + recruiter codes",
                  "Student, TPO and recruiter accounts",
                  "Drives, applications, rounds and offers",
                  "Announcements and in-app notifications",
                ].map((f) => (
                  <li key={f} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand" /> {f}</li>
                ))}
              </ul>
              <Link href="/signup" className="btn btn-ghost mt-7 w-full py-3">
                Create free workspace
              </Link>
            </article>
          </Reveal>
          <Reveal delay={0.08}>
            <article className="relative flex h-full flex-col overflow-hidden rounded-[18px] bg-ink p-7 text-[#e9f0e9] shadow-2xl">
              <span className="chip absolute right-5 top-5 bg-brand text-white">For colleges</span>
              <h3 className="font-display text-lg font-bold">College Plan</h3>
              <p className="mt-1 text-sm text-[#b9c9d8]">The full placement season, under your college's name.</p>
              <p className="mt-5 font-display text-4xl font-extrabold">₹8,000<span className="text-base font-semibold text-[#b9c9d8]"> / year</span></p>
              <p className="text-[13px] text-[#b9c9d8]">one college · all students, TPO & recruiters</p>
              <ul className="mt-5 space-y-2.5 text-sm text-[#d7e4ee]">
                {[
                  "Everything in the trial workspace",
                  "Analytics, insights and printable A4 reports",
                  "CSV import for the whole batch",
                  "White-label branding for your college",
                  "Priority support during drive season",
                ].map((f) => (
                  <li key={f} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#5fd3a5]" /> {f}</li>
                ))}
              </ul>
              <Link href="/signup" className="btn btn-brand mt-7 w-full py-3.5 text-[15px]">
                Create workspace <ArrowRight size={16} />
              </Link>
              <a href={WHATSAPP} target="_blank" rel="noreferrer"
                className="btn mt-2.5 w-full bg-white py-3 font-semibold text-ink hover:bg-brand-soft">
                <MessageCircle size={16} className="text-brand-dark" /> Enquire on WhatsApp
              </a>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[12px] text-[#8fb3a4]">
                <Wallet size={13} /> Manual billing — UPI / bank transfer, activated by us.
              </p>
            </article>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-line bg-white">
        <div className="mx-auto max-w-[880px] px-4 py-16 sm:px-6 lg:py-24">
          <Reveal>
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.12em] text-brand-dark">FAQ</p>
            <h2 className="mt-2 text-center font-display text-3xl font-extrabold tracking-tight text-ink sm:text-[36px]">
              Honest answers
            </h2>
          </Reveal>
          <div className="mt-10 space-y-3">
            {[
              ["How do students join our college workspace?",
               "The placement cell creates the workspace and gets a student join code. Students sign up with that code plus their branch, CGPA, backlogs and skills — they are in immediately, no approval queue. If the TPO imported the batch by CSV first, the student's record links automatically when they join with the same email."],
              ["How do recruiters get access?",
               "Recruiters sign up with a separate recruiter code and their company name. They only see drives published for that exact company and the students who applied to them — never other companies or other colleges."],
              ["How are students notified?",
               "In-app notifications inside PlacementOS: new eligible drives, shortlists, round results, offers and announcements. There is no email, SMS or WhatsApp sending built in yet — students should check the app during drive season."],
              ["Is our college data private?",
               "Yes. Every student, drive, application and offer belongs to exactly one college workspace, and every screen is scoped to it. Passwords are hashed, and invite codes are only visible to your placement cell."],
              ["How does billing work?",
               "The trial workspace is free. The College Plan is ₹8,000 per year per college, billed manually (UPI or bank transfer) — message us on WhatsApp and we activate it. There is no online payment gateway yet, and no per-student charges."],
              ["What does the match score actually compute?",
               "Three transparent parts: eligibility rules (40 points), skill overlap with the drive (40), and CGPA headroom above the minimum (20). Students see the exact breakdown and the exact reason if they are not eligible. It is a rule-based score, not AI."],
            ].map(([q, a]) => (
              <FaqItem key={q} q={q} a={a} />
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 lg:py-20">
        <div className="relative overflow-hidden rounded-[24px] bg-ink px-6 py-12 text-center text-[#e9f0e9] sm:px-10">
          <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 size-[320px] rounded-full border-[24px] border-white/5" />
          <div aria-hidden className="pointer-events-none absolute -bottom-28 -right-16 size-[320px] rounded-full border-[24px] border-brand/20" />
          <h2 className="relative mx-auto max-w-2xl font-display text-3xl font-extrabold leading-tight sm:text-[40px]">
            Your next placement season can run from <span className="text-[#5fd3a5]">one place.</span>
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-[15px] text-[#b9c9d8]">
            Create your college workspace, share the join code with your batch, and publish
            your first drive today.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn btn-brand px-6 py-3.5 text-[15px]">
              <Building2 size={18} /> Create workspace
            </Link>
            <a href={WHATSAPP} target="_blank" rel="noreferrer"
              className="btn bg-white px-6 py-3.5 text-[15px] font-semibold text-ink hover:bg-brand-soft">
              <MessageCircle size={18} className="text-brand-dark" /> Talk to us on WhatsApp
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-ink text-[#b9c9d8]">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <Logo light />
            <p className="mt-3 max-w-xs text-sm leading-relaxed">
              Campus placements, finally organised — drives, eligibility, applications, rounds
              and offers in one workspace per college.
            </p>
          </div>
          <nav aria-label="Product">
            <p className="font-display text-sm font-bold text-white">Product</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a href="#how" className="hover:text-white">How it works</a></li>
              <li><a href="#features" className="hover:text-white">Features</a></li>
              <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
              <li><a href="#faq" className="hover:text-white">FAQ</a></li>
            </ul>
          </nav>
          <nav aria-label="Account">
            <p className="font-display text-sm font-bold text-white">Get started</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/signup" className="hover:text-white">Create college workspace</Link></li>
              <li><Link href="/signup" className="hover:text-white">Join as student / recruiter</Link></li>
              <li><Link href="/login" className="hover:text-white">Log in</Link></li>
              <li>
                <a href={WHATSAPP} target="_blank" rel="noreferrer" className="hover:text-white">
                  WhatsApp enquiry
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-[1240px] px-4 py-4 text-xs text-[#8fb3a4] sm:px-6">
            PlacementOS · College Plan ₹8,000/year · In-app notifications · Manual billing
          </p>
        </div>
      </footer>
      <Toasts />
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card overflow-hidden">
      <button className="flex w-full items-center gap-3 px-5 py-4 text-left" aria-expanded={open}
        onClick={() => setOpen(!open)}>
        <span className="flex-1 font-display font-bold text-ink">{q}</span>
        <ChevronDown size={18} className={`shrink-0 text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <p className="px-5 pb-5 text-sm leading-relaxed text-[#3d4f63]">{a}</p>}
    </div>
  );
}
