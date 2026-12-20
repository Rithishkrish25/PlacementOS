# PlacementOS — HR Pitch (simple English, ready to speak)

**Live product:** https://placement-os-pheonix17.vercel.app — real accounts,
real PostgreSQL database, no sample data. A second frontend in Angular runs on
the same backend API.

## 1-minute pitch

"Good morning. My project is **PlacementOS** — a live platform that organises
campus placements for students, the placement cell and recruiters.

Today, placement drives come as WhatsApp forwards. Eligibility rules are
inside PDF files. Results are maintained in Excel sheets. Because of this,
eligible students miss deadlines, and the TPO cannot easily see how many
students are placed branch-wise.

In PlacementOS, each college gets its own private workspace. The TPO creates
it and shares a **join code** — students sign up with their branch, CGPA and
skills. When the TPO publishes a drive, only eligible students are notified,
and every student sees three things: **Am I eligible? What is my match score?
What should I prepare?** The match score is fully explainable — eligibility,
skill overlap and CGPA headroom, with exact points. There is also a
**What-If Simulator**: if a student improves CGPA or learns a skill, they see
which drives unlock.

When the TPO or recruiter updates a round result, the student is notified
instantly. The TPO dashboard shows branch-wise placement, the application
funnel, and at-risk students — like eligible students who have not applied
before a deadline. Reports print in one click with the college's own name.

Technically: **Next.js, React, TypeScript and Tailwind** on the frontend,
**REST API routes with Prisma and PostgreSQL (Neon)** on the backend,
**bcrypt + JWT authentication**, role-based access for student / TPO /
recruiter, and strict per-college data isolation. I also built a second
frontend in **Angular** against the same API — two frontends, one backend —
which taught me how real API contracts work.

What I learned: designing one source of truth so every screen shows the same
numbers, multi-tenant data scoping so one college can never see another's
data, and designing for three very different users in one product.

It is priced for real colleges: a free trial workspace, then **₹8,000 per
year** for the whole college. Future scope: email/WhatsApp reminders,
password reset, resume uploads and parsing, and online billing."

## 30-second college-sale pitch (for a TPO / principal)

"Sir/Ma'am, every placement season your team runs on WhatsApp forwards, PDF
notices and Excel sheets — and eligible students still miss drives.
PlacementOS puts the whole season in one place, **under your college's name
and colour**: students join with one code and see exactly which drives they
are eligible for and what to prepare; your placement cell sees branch-wise
placement and at-risk students live; recruiters see only their own drives;
and the report for management or NAAC prints in one click. Start with the
**free trial workspace** with your real students — the College Plan is
**₹8,000 for the full year for the whole college**, less than one season's
printing bill."

**Pitch trick:** create the workspace in front of them (one minute), show the
join code, then open College Settings and Reports — their name and colour are
already on everything.

## 2-minute live walkthrough (click in this order)

Use your own TPO account with a drive and a student already in it (prepare
before the interview — the product starts empty, by design).

1. **Landing page (15s)** — "This is the problem: WhatsApp forwards, PDFs,
   spreadsheets. Colleges create a workspace; students join with a code."
2. **Sign up as TPO (20s)** — Show the role picker: TPO creates a workspace,
   student and recruiter join with codes. "Real accounts, hashed passwords,
   JWT sessions."
3. **TPO dashboard (20s)** — Onboarding checklist, KPIs, branch chart,
   insights: "Eligible students who have not applied before a deadline — the
   TPO sees this without opening Excel."
4. **Drive builder (20s)** — Change the CGPA slider: "The eligible-student
   count updates live. Publishing notifies exactly those students."
5. **Student view (25s)** — Log in as the student: deadline radar, match-score
   breakdown ("40 eligibility, 40 skills, 20 CGPA — no black box"), skill gap,
   prep checklist. Apply to the drive.
6. **Back to TPO (15s)** — Pipeline: the application is already there.
   Advance it. "The student just got a notification — same data, both sides."
7. **Recruiter view (10s)** — "Recruiters see only their company's drives and
   applicants, ranked by the same match score."
8. **Reports + settings (15s)** — "One click prints the A4 report with the
   college name. Invite codes live here, and can be regenerated."
9. **Close (10s)** — "Three workspaces, one backend, two frontends — Next.js
   and Angular. Live on Vercel with PostgreSQL. Free trial, ₹8,000 a year per
   college."

## If HR asks…

- **"Is the data real?"** — "Yes. Real accounts in PostgreSQL. A new college
  workspace starts empty — everything you see was entered by its users. I
  removed all sample data when I made it a real product."
- **"How does security / isolation work?"** — "Passwords are bcrypt-hashed,
  sessions are JWTs, and every API query is scoped by college and role. I
  tested it: a second college's TPO and student see none of the first
  college's drives, students or announcements, and cross-college applications
  are rejected with 403."
- **"Why two frontends?"** — "Next.js is the main product. The Angular edition
  proves the backend is a real API, not page logic — it authenticates with
  Bearer tokens against the same endpoints, with CORS configured for it.
  Angular is also what many enterprise teams use, so I wanted hands-on proof."
- **"Why would a college pay for this?"** — "It replaces a season of WhatsApp
  forwards and Excel counting with one live system under their own name —
  including the management report they currently prepare by hand. ₹8,000 a
  year for the whole college is less than their printing bill."
- **"Did you use AI?"** — "The prep plan and match score are transparent
  rules, not AI claims. That is deliberate — students should see *why*."
- **"What was the hardest part?"** — "Multi-tenancy: making sure every single
  query — drives, applications, offers, announcements, notifications — is
  scoped to the right college and role, including recruiters who must only
  see their own company. And keeping every counter consistent, which I solved
  with one bootstrap bundle and derived selectors."
- **"What are the limits?"** — Honest answer: "Notifications are in-app only,
  billing is manual, there is no password-reset flow or resume upload yet,
  and the database is on Neon's free tier. Those are the next steps, in that
  order."
- **"Why this project?"** — "I am a student facing placements myself. I built
  the tool I wished my college had — and then made it real enough to sell."
