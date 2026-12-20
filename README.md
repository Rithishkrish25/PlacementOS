# PlacementOS — Campus placements, finally organised

PlacementOS is a live, multi-college placement platform. Each college gets its
own private workspace: the placement cell (TPO) publishes drives, students join
with a code and apply, recruiters see only their company's drives and
applicants, and every round change notifies the student instantly.

**Live:** https://placement-os-pheonix17.vercel.app
**Pricing:** free trial workspace · College Plan **₹8,000/year** per college
(manual billing — see [OWNER_GUIDE.md](OWNER_GUIDE.md)).

There is no sample data anywhere. A new workspace starts empty and fills with
the college's real students, drives, applications and offers.

## How it works

1. **TPO creates the workspace** — college name, short name, city, season,
   academic year and accent colour. The workspace gets a **student join code**
   and a **recruiter code**.
2. **Students join with the code** — branch, CGPA, backlogs, skills and
   graduation year become their profile. If the TPO imported the batch by CSV
   first, the record is claimed automatically when the student joins with the
   same email.
3. **Recruiters join with the recruiter code** + company name. They only see
   drives published for that exact company and the students who applied.
4. **Drives run in one place** — eligibility checks, explainable match scores,
   applications, round tracking, offers, announcements, a placement calendar,
   analytics and printable A4 reports.

## Workspaces

- **Student** — dashboard with deadline radar and readiness score, drives
  ranked by match score, application timeline, offer comparison, prep
  checklists and day-wise prep plans, interview experience bank (shared by
  students in the same college), what-if eligibility simulator, announcements,
  calendar, editable profile.
- **Placement Cell (TPO)** — onboarding checklist, KPIs, branch placement,
  computed insights (e.g. eligible students who have not applied before a
  deadline), drive builder with live eligible count, student pipeline with bulk
  advance and CSV export, student directory, offer tracker, targeted
  announcements with read tracking, CSV import with validation, analytics,
  printable reports, activity/audit log, college settings with invite codes.
- **Recruiter** — own-company drives, applicant funnel, candidates ranked by
  match score, shortlist/advance/reject, CSV export.

"Placed" means one thing everywhere: an **accepted** offer.

## Architecture

Two frontends, one backend:

- **Next.js app** (this repo) — landing, auth, the three workspaces, and the
  REST API under `src/app/api/**`.
- **Angular app** (separate project) — consumes the same API with Bearer
  tokens. The contract both sides build against is
  [API_CONTRACT.md](API_CONTRACT.md).

```
Browser (Next.js UI) ──cookie──┐
                               ├──> Next.js API routes ──> Prisma ──> PostgreSQL (Neon)
Browser (Angular UI) ──Bearer──┘         │
                                         └─ Zod validation, role + college scoping,
                                            notifications + activity log writes
```

### Stack

- Next.js 16, React 19, TypeScript, Tailwind CSS v4
- Zustand (client store fed by `/api/bootstrap`), Recharts, Motion,
  React Hook Form + Zod, Lucide icons
- Prisma 7 + `@prisma/adapter-pg` on PostgreSQL (Neon, via Vercel Marketplace)
- Auth: bcrypt password hashing + JWT (jose, HS256). Login/signup set an
  httpOnly `pos_token` cookie **and** return `{ token, user }` for the
  Angular frontend. Every endpoint accepts cookie or `Authorization: Bearer`.
- CORS allows the Angular origin and localhost dev ports.

### Data model

One `College` = one tenant. Every query is scoped by `collegeId` (directly or
through its parent), and invite codes are only ever returned to that college's
TPO.

| Model | Purpose |
|---|---|
| `College` | Tenant workspace: branding, season, `joinCode`, `recruiterCode` |
| `User` | Account with role `TPO` / `STUDENT` / `RECRUITER` (+ company for recruiters) |
| `StudentProfile` | Branch, CGPA, backlogs, skills, resume versions, roll no, phone |
| `Drive` | Company drive with eligibility rules, rounds, package, deadlines |
| `Application` + `ApplicationEvent` | One per student+drive, full stage history |
| `Offer` | Released on reaching Offer stage; accepted = confirmed placement |
| `Announcement` | Targeted all / branch / drive, with `readBy` tracking |
| `Notification` | Per-user in-app notifications |
| `ActivityLog` | College audit trail |
| `PrepProgress` | Student prep checklist ticks per drive |
| `Experience` | Interview experiences shared inside the college |
| `ImportedStudent` | CSV-imported records, claimed on student signup by email |

Schema: [prisma/schema.prisma](prisma/schema.prisma). Cascade deletes are set
so removing a college removes its whole workspace.

### API

All endpoints, shapes and error semantics are documented in
[API_CONTRACT.md](API_CONTRACT.md). Highlights: `POST /api/auth/signup`
(role-specific payloads), `POST /api/auth/login`, `GET /api/me`,
`GET /api/bootstrap` (role-scoped bundle), drives/applications/announcements/
offers/prep/settings/profile/import/experiences. Errors are
`{ error: string }` with 400/401/403/404/409 as appropriate. One
contract-compatible addition: `PATCH /api/settings { regenerateCodes: true }`
rotates both invite codes.

Notifications are created server-side on: new drive (eligible students),
application submitted (TPOs), stage change (student), announcement (audience),
offer released/accepted/declined.

### Match score & prep (transparent rules, not AI)

- Match score = eligibility (40) + skill overlap (40) + CGPA headroom (20),
  with the exact reasons shown when a student is not eligible.
- Prep checklists and day-wise plans are generated by rules from the drive's
  rounds, days left and the student's skill gaps.

## Environment variables (names only)

| Name | Used for |
|---|---|
| `DATABASE_URL` | Pooled PostgreSQL connection (runtime) |
| `DATABASE_URL_UNPOOLED` | Direct connection (schema push / migrations) |
| `JWT_SECRET` | Signing auth tokens |

The Neon integration also provides the standard `PG*` / `POSTGRES_*` aliases.
Never commit values; `.env*.local` is gitignored.

## Local development

```bash
npm install          # postinstall runs prisma generate
npx prisma db push   # sync schema to the database in .env.local
npm run dev
```

`prisma.config.ts` reads `.env.local` for CLI commands; on Vercel the
variables come from the project environment. Deploys are
`vercel deploy --prod` from this directory.

## Honest limits

- **Notifications are in-app only.** No email, SMS or WhatsApp sending yet —
  students must check the app during drive season.
- **Billing is manual.** No payment gateway; the College Plan is activated by
  the owner after UPI/bank payment (see OWNER_GUIDE.md). Trial and paid
  workspaces currently have the same features.
- **No password reset flow yet.** A locked-out user needs owner help.
- **Resume versions are labels**, not uploaded files. No resume parsing.
- **Neon free tier** database (Singapore region) and Vercel hosting — fine for
  early colleges; expect cold-start latency on first request after idle.
- One TPO account per workspace is the norm today (the model allows more, but
  there is no invite flow for a second TPO).
- Recruiter visibility depends on the company name matching the drive's
  company exactly (case-insensitive).
