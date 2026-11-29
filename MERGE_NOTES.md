# Merge notes (reports module)

## Stack
- Node + Express, ES Modules, Prisma 6, MySQL (port 3307 locally, database `nestcare`).
- Everything for reports lives in `src/modules/reports` and `src/modules/files`.
- Background jobs live in `src/jobs`. Docs live in `src/docs/openapi.yaml` (served at `/docs`).
- `src/app.js` builds the Express app. `src/index.js` only starts the server and the scheduler.
- Tests: `npm test` (67 tests, including permission tests and job tests that use the real database and need the seed to be run first).

## Temporary pieces that must be replaced when merging
| Mine (temporary) | Replace with |
|---|---|
| `src/common/middleware/devAuth.js` (reads `x-user-id`) | `authenticate` and `authorize(...)` from `src/middleware/auth.js`. It must set `req.user = { id, role }`. |
| `src/modules/notifications/notifier.js` (only logs) | Call `sendNotification(...)`. The jobs should use `sendNotificationOnce(...)`. |
| `src/config/db.js` (named export `prisma`) | Export both named and default so both import styles work. |
| Files stored in the local `uploads/` folder | Cloudinary or S3. `GET /files/:id` and the signed links stay the same. |
| `User`, `Family`, `Child` in my schema | Her models. Mine are simplified copies. |
| `tests/permissions.test.js` and `tests/jobs.test.js` rely on the seed emails (`family1@nestcare.test`, `worker@nestcare.test`...) and on `x-user-id` | Update them to use her login or token once `devAuth` is replaced. |

## Schema additions to check against her schema
- `Child.status` (`active` or `closed`), `Child.healthStatus`, `Child.medicalIntervalMonths`.
- `Report`: `submittedBy` is optional, because jobs create pending reports before anyone submits.
- `Report.periodMonth` is always the first day of the month.
- `FormType`: `under_6` and `six_plus` (stored in MySQL as `6_plus` through `@map`).
- Report columns I rely on: `formType`, `periodMonth`, `dueDate`, `status`, `remindersSent`, `needsAttention`, `formData`, `notes`, `submittedAt`.
- Vaccine reports are `type = medical`, `subtype = vaccine`, and keep `vaccine_code`, `vaccine_name` and `vaccine_date` inside `formData`.

## Business rules implemented
- The form for a monthly report is chosen by the child's age at `period_month`, not today. The cutoff age (6) is one constant in `src/common/constants/forms.js`.
- `needs_attention` is calculated only in the backend from the flagged answers in `forms.config.js`.
- If `safety_concern = yes`, `safety_details` is required (min 5 characters).
- A new `needs_attention` report notifies the child's social worker immediately.
- An incident report (`danger` or `death`) is submitted at once, flagged, and notifies the social worker.
- Only the family submits reports. The specialist and admin can review. Reports of type `specialist` are hidden from the family.
- A closed case (`child.status != active`) gets no new reports, no uploads and no reminders.
- Files are private. `GET /files/:id` checks ownership. `POST /files/:id/link` creates a signed temporary link (default 5 minutes) that can be opened without a header.

## Scheduler (daily, `SCHEDULER_CRON`, default 08:00 Africa/Cairo)
1. `createDueMonthlyReports`: monthly report, due on day 10.
2. `createDueMedicalReports`: checkup every 6 months, or every 3 for chronic or critical children.
3. `createDueSchoolReports`: by age and Egyptian school calendar (see `schedule.js` and `school.rules.js`).
4. `createDueVaccineReports`: calculated from the child's birth date using the routine immunization schedule in `vaccines.config.js` (copied from the UNICEF Egypt PDF, to be confirmed by the supervisor). One medical/vaccine report per age milestone. Only milestones due within the last 30 days or the next 7 are created, so an older child does not get a flood of old reports.
5. `processOverdueReports`: `reminders_sent` counts the steps: 0 -> 1 (family, day 1), 1 -> 2 (family, day 8), 2 -> 3 (specialist alert, day 15).
- New reports get at least 7 days to be filled (`NEW_REPORT_MIN_DAYS`), so a family that registers late is not chased on day one.
- Reminder messages name the report type (`reminders.messages.js`).
- Each job is safe to run twice. Run the scheduler in one instance only.
- Jobs accept an optional `{ childId }` so tests can run them on one test child only.

## Environment variables
`PORT`, `NODE_ENV`, `DATABASE_URL`, `SCHEDULER_ENABLED`, `SCHEDULER_CRON`, `SCHEDULER_TIMEZONE`, `FILE_URL_SECRET` (required in production), `FILE_URL_TTL_SECONDS`.

## Open questions
- Who can close a case, and can the family still upload after it is closed?
- Do we need `reviewed_at` and `last_reminder_at` columns?
- School reports: add an `education_stage` column on `children` instead of guessing from age.
- Vaccines: one report per vaccination visit (current) or one per vaccine? Confirm the names and ages with the supervisor.
- Not built yet: specialist report, specialist reminders, visit reminders (they need the `visits` table).