# Admin console

Staff manage the **software**, not a claimant's filing. The claimant stays the filer.

## Company HQ

Open `/admin/hq` from **Company HQ** in the staff navigation. You play Chairman Miguel A. Fernandez. Michael Scott is CEO; department chiefs report to him, with a director, supervisor, and employee beneath each chief. Click or tap an office to walk there, or focus the map and use the arrow keys. Use the elevator to change floors, or search by name, role, team, or URL ending.

Choose **Full screen** on the office map to use the whole display. The vector floor art scales to 4K displays. On iPhone and iPad, the map fits in portrait or landscape, and browsers without native page fullscreen use the full browser viewport. Tap a character to walk over and see their role, reporting line, and available dashboard counts. In full screen, **More info** expands the card in place with team members, website paths and access notes, and dashboard sources and follow-ups for that office. Website paths and dashboard counts are read-only in this view. **Refresh counts** checks the shared live snapshot without leaving the map. On touch displays, the card sits outside the map so other characters stay tappable. Use **Exit full screen** or Escape to return to regular HQ, where **Open desk** and the source links are available.

**Floor 1 → Website Operations** brings key website pages to life as seven staffed offices: Claim Outreach, Clinic Demos, the 14-day Ad Campaign, Admin Console (`/admin`), Pricing & Checkout, Learning Center, and Website Reception. Each desk links to the real pages it represents. Links open in a new tab; staff pages still require their usual access.

Open **URL directory** below the Floor 1 elevator for the full page inventory, grouped by office. Filter by URL, title, or access (for example `owner` or `clinic staff`). The directory includes short links, redirects, localized pages, and checklist downloads. Invite and record templates, checkout and verification steps, and the development preview are listed for reference only. API endpoints and build assets are not included.

Choose **Live analysis** in the HQ navbar for a fresh snapshot and rule-based follow-ups. **CEO brief → Live operations** and the relevant desks use that same snapshot. Opening the CEO brief first also loads it. **Refresh** in either view updates the shared counts and timestamp. Switching views does not restart a check in progress. Staff see the counts their roles allow: seven-day leads and signups, unclosed tickets, unfinished deletion requests, and for owners, pilots without a signed BAA and pilots in the conversion window. Unavailable counts are shown separately from zero, and every finding links to its source dashboard. Refreshing does not change source records.

The staff and reporting lines are fictional. Desk chat helps you find the right role or URL; it doesn’t invent operational updates or answer with AI. The **Task board** starts empty and shows only tasks you create in the session. You can manually pass a task between desks and add your result to a separate section of the CEO brief. Tasks and conversations stay in memory while HQ is open; they do not notify staff, change records, or survive a reload. For a local walkthrough without a staff login, start `npm run dev` and open `/hq-preview`. The preview route is development-only and does not fetch live data.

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

Open `/admin/hq`, or choose **Staff sign-in** on `/login`. Staff sign-in defaults to **Email link**. Enter your existing staff email and open the latest link from your inbox. If the link is no longer valid, request a new one from the sign-in page. **Password** is still available.

After either sign-in method, `/admin/mfa` emails a 6-digit verification code to the staff inbox and can also send it to the configured admin phone. Codes expire in 10 minutes and are stored hashed. Use the newest email if more than one arrives. After verification, staff can return to the requested admin page.

Direct return from an email link requires the updated Magic Link template in hosted Supabase Auth. With the older template, staff land on Admin Overview and can open **Company HQ** from there.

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
