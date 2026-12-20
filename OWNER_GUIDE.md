# PlacementOS — Owner Guide (for Rithish)

Live site: **https://placement-os-pheonix17.vercel.app**
(also answers at https://placement-os-cyan.vercel.app — same deployment.)
Angular edition: https://placement-os-angular-pheonix17.vercel.app — same
backend and database; accounts work on both.

## 1. Create your own TPO account + college workspace

Nobody has created an account for you. Do this yourself:

1. Open the live site → **Create workspace**.
2. Keep **Placement Cell (TPO)** selected.
3. Enter your name, email and a password (8+ characters). Use an email you
   control — this is your admin identity for the workspace.
4. Fill your college: name, short name (e.g. RIT), city, placement season,
   academic year, accent colour.
5. Submit. You land on the TPO dashboard with an onboarding checklist.

There is **no password reset flow yet** — store the password safely (password
manager). If you lose it, it has to be reset directly in the database.

## 2. Where the codes live, and sharing them

- **TPO dashboard** onboarding card shows the student join code.
- **College Settings** (sidebar) → *Invite codes* card shows both codes with
  **Copy** buttons:
  - **Student join code** — share with your batch (class group is fine).
    Students pick *Student* on the signup page and enter it with their
    profile.
  - **Recruiter code** — share only with recruiters. They pick *Recruiter*,
    enter the code and their **exact company name**. They only see drives
    whose company matches that name (case-insensitive), so publish drives
    with the same spelling.
- Codes are only ever shown to the college's TPO. Students and recruiters
  never receive them from the API.
- If a code leaks: College Settings → **Regenerate codes**. Old codes stop
  working immediately; existing accounts are unaffected.

## 3. Onboarding a paying college

1. Send them the live link. They create their own TPO workspace (free trial)
   — you never create accounts or passwords for a college.
2. They share their join code with students, or import the batch first:
   **Import Students** accepts CSV (`name,email,branch,cgpa,backlogs,skills,
   rollNo,graduationYear`). Include student emails — when a student joins
   with the same email, their imported record links automatically.
3. They publish drives from **Drives & Builder**. Eligible students get an
   in-app notification immediately.
4. Remind them honestly: notifications are **in-app only** (no email/SMS/
   WhatsApp yet), so students should check PlacementOS during drive season.

## 4. Activating the College Plan (₹8,000/year, manual billing)

There is no payment gateway and no plan flag in the database yet — trial and
paid workspaces have identical features today. So "activation" is a business
step, not a technical one:

1. College enquires (WhatsApp button on the landing page pricing section, or
   directly).
2. Agree the plan, take payment by UPI/bank transfer, send a receipt.
3. Record it yourself (college name, TPO email, amount, date, renewal date)
   in your own tracker — the product does not store billing state.
4. Tell the college their plan is active for the year and give priority
   support during their drive season.

Do not promise feature gates that do not exist. If a college asks what
changes after payment, say: continued use for the full year, priority
support, and their season's data stays live — the trial is for evaluation.

## 5. Day-to-day owner tasks

- **Deploy an update:** from `~/workspace/projects/placement-os`,
  `npx -y vercel@latest deploy --prod --yes`.
- **Schema change:** edit `prisma/schema.prisma`, then
  `npx prisma generate` and `npx prisma db push` (uses
  `DATABASE_URL_UNPOOLED` from `.env.local`), then deploy.
- **Environment variables** live in Vercel project `placement-os`
  (production/preview/development): `DATABASE_URL`,
  `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, plus Neon aliases. Never print or
  commit values.
- **Database:** Neon free tier (`placementos-db`, Singapore) connected via
  Vercel Marketplace. Watch free-tier limits as colleges grow; upgrade Neon
  before it becomes a problem, not after.
- **Deleting a college/test data:** deleting the `College` row cascades to
  its users, students, drives, applications, offers, announcements,
  notifications, activity, experiences and imports.

## 6. Known limits to say out loud

- In-app notifications only; no email/SMS/WhatsApp sending.
- Manual billing; no online payments, no plan enforcement in code.
- No password reset, no resume file uploads (resume versions are labels).
- One TPO per workspace in practice (no second-TPO invite flow yet).
- Free-tier database/hosting: first request after idle can be slow.
