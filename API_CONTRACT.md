# PlacementOS Real API Contract (internal build contract)

Base: Next.js app. Prod API base for Angular: https://placement-os-pheonix17.vercel.app
Auth: JWT (jose, HS256, JWT_SECRET env). Login/signup set httpOnly cookie `pos_token`
AND return `{ token, user }` in body (Angular stores token, sends `Authorization: Bearer`).
All endpoints accept cookie OR Bearer. CORS: allow origin https://placement-os-angular-pheonix17.vercel.app
(+ localhost dev ports), methods GET/POST/PATCH/DELETE/OPTIONS, headers Content-Type, Authorization.
Errors: JSON `{ error: string }` with proper status (400 validation, 401 unauth, 403 wrong role/college, 404, 409 conflict).
All input Zod-validated server-side. Roles: "tpo" | "student" | "recruiter" (lowercase in API JSON).

## Shapes (match existing frontend types)
User: { id, name, email, role, collegeId, company? }  // company for recruiter
College/settings: { id, name, shortName, city, accent, season, academicYear, joinCode?, recruiterCode? }
  // joinCode/recruiterCode ONLY returned to TPO of that college.
Student: { id, userId?, name, branch, cgpa, backlogs, skills[], resumeVersions[], profileComplete,
  graduationYear, rollNo?, email?, phone?, imported?: boolean }
Drive: { id, company, role, location, workMode, packageMin, packageMax, deadline, driveDate,
  minCgpa, branches[], maxBacklogs, rounds[], skills[], openings, about, status }
Application: { id, studentId, driveId, stage, resumeVersion, appliedAt, history:[{stage,at,note?}] }
  stage: Applied|Shortlisted|Aptitude|Coding|Technical|HR|Offer|Rejected
Offer: { id, studentId, driveId, ctc, joining, bondYears, location, role, status: released|accepted|declined|pending }
Announcement: { id, title, body, audienceType: all|branch|drive, audienceValue?, priority, at, readBy: string[] }
Notification: { id, title, body, kind, at, read }
ActivityEvent: { id, at, actor, kind, message }
Experience: { id, companyType, role, round, topic, question, tip, difficulty, authorName?, at }

## Endpoints
GET  /api/health -> { ok:true }
POST /api/auth/signup
  TPO:       { name,email,password,role:"tpo", college:{name,shortName,city,accent,season,academicYear} }
  Student:   { name,email,password,role:"student", joinCode, profile:{branch,cgpa,backlogs,skills[],graduationYear,rollNo?,phone?,resumeVersions?} }
  Recruiter: { name,email,password,role:"recruiter", recruiterCode, company }
  -> 201 { token, user, college } ; 409 if email exists; 400 invalid join/recruiter code.
  Student signup claims ImportedStudent with same email in that college if present (merge profile).
POST /api/auth/login { email,password } -> { token, user, college } ; 401 wrong credentials.
POST /api/auth/logout -> { ok:true } (clears cookie)
GET  /api/me -> { user, college, profile? } ; 401 if no session.
GET  /api/bootstrap -> scoped bundle:
  { user, college, settings(=college), drives, students, applications, offers,
    announcements, notifications, activity, experiences, prepChecks: Record<`${driveId}:${itemId}`, boolean> }
  TPO: everything in own college (students = joined profiles + imported merged, imported flagged).
  Student: college drives; students=[own profile]; own applications/offers/prep; announcements targeted to them
           (all / own branch / drives they applied to); experiences of college; activity = own-relevant or empty-safe.
  Recruiter: drives of own college where company matches user.company (case-insensitive);
             applications+students+offers only for those drives.
POST /api/drives (TPO) body=Drive minus id -> { drive } ; notifies eligible students.
PATCH /api/drives/:id (TPO own college) partial -> { drive }
DELETE /api/drives/:id (TPO own college) -> { ok:true }
POST /api/applications (student) { driveId, resumeVersion } -> { application } ; 409 duplicate; 403 if drive not in college.
PATCH /api/applications/:id { stage } (TPO own college OR recruiter for own-company drive) -> { application, offer? }
  Stage=Offer auto-creates Offer (released, ctc=mid package) if none. Notifies student. History appended.
POST /api/applications/bulk { ids[], action:"advance" } (TPO/recruiter scoped) -> { moved }
POST /api/announcements (TPO) { title,body,audienceType,audienceValue?,priority } -> { announcement } ; notifies audience.
POST /api/announcements/:id/read (student) -> { ok:true }
POST /api/notifications/read-all -> { ok:true }
PATCH /api/offers/:id { status } (student own offer: accepted/declined; TPO: any status) -> { offer }
POST /api/prep (student) { driveId, itemId, done } -> { ok:true }
PATCH /api/settings (TPO) partial college fields -> { college }
PATCH /api/profile (student: profile fields; any role: name) -> { user, profile? }
POST /api/import/students (TPO) { rows: [{name,email?,branch,cgpa,backlogs,skills[],graduationYear,rollNo?}] }
  -> { imported, skipped } creates ImportedStudent records (skip duplicate email/name in college).
POST /api/experiences (student/TPO) { companyType,role,round,topic,question,tip,difficulty } -> { experience }

Notifications created server-side on: application submitted (to TPOs of college), stage change (to student),
announcement (to audience students), offer released/accepted (student/TPOs), new drive (eligible students).
ActivityLog rows for TPO-visible events in college.

Note (implemented): PATCH /api/settings also accepts { regenerateCodes: true }
to rotate both invite codes (TPO only). Response shape unchanged.
