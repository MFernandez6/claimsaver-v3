# Admin console

Staff manage the **software**, not a claimant's filing. The claimant stays the filer.

## Company HQ

Open `/admin/hq` from **Company HQ** in the staff navigation. You play Chairman Miguel A. Fernandez. Michael Scott is CEO; department chiefs report to him, with a director, supervisor, and employee beneath each chief. Click or tap an office to walk there, or focus the map and use the arrow keys. Use the elevator to change floors, or search by name, role, team, or URL ending.

**Floor 1 → Website Operations** brings key website pages to life as seven staffed offices: Claim Outreach, Clinic Demos, the 14-day Ad Campaign, Admin Console (`/admin`), Pricing & Checkout, Learning Center, and Website Reception. Each desk links to the real pages it represents. Links open in a new tab; staff pages still require their usual access.

Open **URL directory** below the Floor 1 elevator for the full page inventory, grouped by office. Filter by URL, title, or access (for example `owner` or `clinic staff`). The directory includes short links, redirects, localized pages, and checklist downloads. Invite and record templates, checkout and verification steps, and the development preview are listed for reference only. API endpoints and build assets are not included.

Choose **Live analysis** in the HQ navbar for a fresh snapshot and rule-based follow-ups. **CEO brief → Live operations** uses that same snapshot, including its findings and timestamp. Opening the CEO brief first also loads the snapshot. **Refresh** in either view updates both, and switching views does not restart a check in progress. Staff can see seven-day leads and signups, unclosed support tickets, and unfinished deletion requests. Owners also see pilots without a signed BAA and pilots in the conversion window. Unavailable counts are shown separately from zero, and every finding links to its source dashboard. This is on demand: it neither changes source records nor rewrites the simulation brief.

**Simulation brief** contains the fictional department updates and task results. Choose **Assign a task**, pick an employee, and follow the task from Michael’s desk. Each desk can pass it to the next person or report the result back to its manager. The **Task board** shows all simulation tasks. Instructions and conversations stay in memory while HQ is open; they do not notify staff, change records, or survive a reload. For a local walkthrough without a staff login, start `npm run dev` and open `/hq-preview`. The preview route is development-only and shows only the simulation.

## Roles

| Role | Console |
| --- | --- |
| OWNER | `/admin` — software operations, clinics, deletion schedule, audit, emergency revoke |
| SUPPORT | `/admin` — users, tickets, consented impersonation. No role changes, no deletion approve |
| CLINIC_ADMIN / CLINIC_STAFF | `/clinic` only — enrolled patients’ checklist **progress**, not contents |
| CLAIMANT | Own claim + optional self-enroll at `/enroll/[code]` |

## Prohibited (never)

- Edit claim content or worksheet JSON
- Advise a claimant, or send claim-substance messages
- Write notes onto a specific claim
- Patient brokering (staff do not assign claimants to clinics)
- Bulk export of personal information (the user’s own export is the exception)
- Share data with BLACKLINE or sister companies
- Silent impersonation
- Show medical details by default

Handle health information as if HIPAA applies. Treat personal information under Florida FIPA §501.171.

## Clinics / BAA

A clinic cannot open enrollment until `baa_status = SIGNED` and `is_active`. Patients enroll themselves with the clinic’s link. Clinic dashboards select `status` and `worksheet_step` only.

## Impersonation

OWNER/SUPPORT request a session from a user page with a **ticket + reason**. The claimant approves on the dashboard. Session is 30 minutes and **read-only** (middleware blocks mutations). Snapshot APIs never return worksheet JSON.

## Staff login (email link and verification code)

On `/login`, choose **Sign in with an email link**, enter your existing staff email, and open the link from your inbox. You can also sign in with a password.

After either sign-in method, `/admin/mfa` emails a 6-digit verification code to the staff inbox and can also send it to the configured admin phone. Codes expire in 10 minutes and are stored hashed. Use the newest email if more than one arrives. After verification, open **Company HQ** from the admin console.

An email sign-in link does not reset your password. Changing a password still requires any MFA already enrolled on the account.

## Privacy

- OWNER schedules deletion: account disabled now, hard-delete after 30 days (`/api/cron/retention`).
- Users can download their own JSON export (24 hours, re-login). Staff cannot download that payload.
- `RETENTION_YEARS` defaults to 7; counsel must confirm.

## Env

`OWNER_SEED_EMAIL`, `ADMIN_MFA_PHONE`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `RETENTION_YEARS`, `RESEND_API_KEY`, `LEAD_IP_SALT`

## Cron

Vercel daily: `GET /api/cron/retention` with `Authorization: Bearer $CRON_SECRET`.

See `docs/data-map.md` and `docs/incident-response.md`.
