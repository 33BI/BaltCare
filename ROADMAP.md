# Roadmap

| Phase | Scope                                                         | Status                      |
| ----- | ------------------------------------------------------------- | --------------------------- |
| 1     | Foundation: tooling, i18n, design tokens, database, CI        | Done                        |
| 2     | Public discovery: home, search, doctors, clinics, specialties | Done (with deferrals below) |
| 3     | Accounts: registration, login, patient dashboard, favorites   | Done                        |
| 4     | Booking: availability, reservations, cancel, reschedule       | Done                        |
| 5     | Clinic management dashboard                                   | Done (with deferrals below) |
| 6     | Platform administration                                       | Done (with deferrals below) |
| 7     | Insurance, payments, reminders, reviews, map search           | Done (with deferrals below) |
| 8     | Production hardening and deployment                           | Done (with deferrals below) |

## Phase 1 acceptance

- Application starts locally: verified (`pnpm build`, `next start`).
- PostgreSQL starts locally and migrations run: verified with Docker Compose.
- All four locales work: verified by Playwright.
- Strict TypeScript, ESLint and Prettier clean: verified.
- Unit, integration and E2E baseline tests pass: verified.
- Production build succeeds: verified.

## Phase 2 acceptance

- Browse all three countries and switch four languages: verified by Playwright.
- Search seeded doctors with working filters, sorting and pagination: verified by integration and E2E tests.
- Mobile and desktop layouts, empty, loading and error states: verified (no horizontal overflow at tested widths, axe clean on seven page types).

### Deferred from Phase 2

- **Insurance filter**: no insurer data exists and none may be invented; arrives with Phase 7.
- **Available date filter, next-availability sort, appointment slots**: availability does not exist until Phase 4. Cards and profiles say so instead of showing invented times.
- **Map on the clinic profile**: MapLibre needs a licensed tile provider, which is a paid-service decision. The profile links to OpenStreetMap for now.
- **Ratings**: shown only from verified reviews (Phase 7); today every profile says there are none.
- **Content-Security-Policy**: still open, see SECURITY.md.

## Phase 3 acceptance

- Registration, email verification, sign in, sign out, password reset: verified (integration and Playwright, using real SMTP through Mailpit).
- Sessions: HttpOnly, SameSite=Lax cookies, seven-day expiry with daily refresh; password reset revokes other sessions. Verified by test.
- Private routes protected and users cannot reach each other's records: verified (anonymous redirects on every account route, favorites isolation between two patients, cascade on account deletion).

### Deferred from Phase 3

- **Google and Apple sign in**: need provider credentials; not implemented, and no buttons are shown.
- **Appointments in the account**: empty states only, with an honest explanation, until Phase 4.
- **Notification delivery tracking**: verification and reset emails are sent fire-and-forget; failures are not recorded until the notification module (Phase 7).
- **Data export**: account deletion exists in settings; the export workflow is not built.
- **Terms, privacy notice and consent text**: need legal review before they can be written; registration currently has no consent checkbox.

## Phase 4 acceptance

- All appointment data persists in PostgreSQL: verified.
- Time zones: slots are generated in clinic local time and stored in UTC; summer, winter and both clock-change days are tested.
- Simultaneous booking cannot create conflicting appointments: verified with parallel transactions and with direct inserts that bypass the service.
- Cancellation and rescheduling follow the 24 hour policy: verified, including foreign and already cancelled appointments.
- End to end booking, rescheduling, cancelling, anonymous sign in redirect and a two-patient race: verified in Playwright.

### Deferred from Phase 4

- **Available-date filter and next-availability sort in search**: cards now show the next available time (computed for the visible page), but filtering or sorting the whole result set by availability needs a precomputed index; planned for Phase 7.
- **Managing schedules, exceptions and appointment status in the UI**: Phase 5. Schedules come from the seed until then.
- **The `pending` status** exists in the model but bookings are confirmed immediately; clinics approving bookings is a product decision for Phase 5.
- **Confirmation and reminder emails**: Phase 7 (notification module). The confirmation is shown on screen after the server commits the booking.
- **Payments**: not part of the booking MVP.

## Phase 5 acceptance

- Clinic users manage permitted resources (doctors, services and prices, hours, time off, appointments, profile): verified in integration and Playwright tests.
- Tenant isolation is tested: a second clinic gets not found or a refusal for every read and write by identifier, and the workspace is a 404 for patients and other clinics' administrators.
- Availability changes affect public booking results: verified for working hours, time off, price, duration and deactivating a service.

### Deferred from Phase 5

- **Clinic onboarding and verification** (Phase 6): administrators are granted by command (`pnpm clinic:grant`); new doctors and clinics show publicly as not yet verified.
- **Inviting more clinic administrators and a doctor role**: the `doctor` role (own schedule only) and member management are not built; the membership table is ready for them.
- **Removing a doctor from a clinic**: doctors can be edited and their services hidden, but not unlinked.
- **Rescheduling an appointment on the patient's behalf**: clinics can confirm, cancel and record outcomes; moving an appointment is still done by the patient.
- **Patient notification when a clinic blocks time**: Phase 7 notifies patients when a clinic cancels an appointment, but a time-off entry still sends nothing; the clinic sees how many existing appointments it overlaps and must contact them.
- **Audit log**: status history records the actor for appointment changes; a general audit log arrives with Phase 6.

## Phase 6 acceptance

- Platform authorization is enforced server side: verified for anonymous visitors, patients, clinic administrators and administrators without two-factor (every page and action).
- Unapproved providers are correctly labelled or excluded: verified for pending (labelled), verified (badge and filter) and rejected (removed from search, profiles and booking).
- Administrative actions are auditable: verified, including actor, previous and new state and filtering in the inspector.

### Deferred from Phase 6

- **Platform configuration beyond specialties and cities** (for example booking policy values) stays in code (`booking/policy.ts`); no settings editor.
- **QR code for the authenticator**: the secret key is shown for manual entry to avoid a dependency; a QR image can be added later.
- **Step-up authentication**: the administration gate checks that two-factor is enabled on the account, not that the current session passed it; a session opened before enrollment stays valid. Short administrator session lifetimes are a Phase 8 item.
- **Clinic-facing explanation of a rejection**: the reason is stored and audited; Phase 7 emails it to the clinic's administrators, but the clinic workspace still shows only the status.
- **Review submission and ratings on profiles**: done in Phase 7.
- **Existing appointments of a rejected provider** are left untouched; an operational process is needed.

## Phase 7 acceptance

- Notifications are created, delivered by email according to preferences, de-duplicated and failure-tracked: verified by integration tests (delivery to Mailpit, preferences off, duplicate keys, reminder window and idempotency, failure counting) and E2E tests (unread items, mark as read, settings persistence).
- Reviews: verified that only completed appointments of the signed-in patient can be reviewed, once, that reviews are public only after moderation, and that the rating appears on search cards and profiles.
- Insurance: verified filtering by declared insurer (fixtures and seed), clinic-side declaration with audit entry, administrator catalogue management, and the coverage disclaimer on profiles and in the filter.
- Search by date and earliest availability: verified against generated slots, including a date outside the booking horizon.
- Map: verified with an intercepted style for open, marker links, and the failure message; hidden when `MAP_STYLE_URL` is unset.
- Payments: status machine and disabled provider are unit tested; nothing is connected.

### Deferred from Phase 7

- **Payment provider integration:** only the architecture exists. A provider, fee model, refund policy and compliance review (PCI scope is avoided by hosted checkout only) must be decided first; no card data will ever be stored by BaltCare.
- **Map tiles:** no provider is bundled. Choosing one (licensing, cost, privacy: tile requests reveal visitor IPs to the provider) is a decision for the operator.
- **Map clustering and keyboard map interaction:** nearby clinics can have overlapping markers; the results list is the equivalent accessible way to reach every clinic. Clustering is a later improvement.
- **Russian and other languages (improved localization):** the four launch languages are complete. Adding Russian needs professional translation and a decision about which surfaces to cover; the doctor language filter already lists it.
- **Automatic email retries and a scheduler:** failures are recorded and counted, not retried; the reminder job must be scheduled by the deployment.
- **Reminders for clinic-side events and SMS/push:** only email and in-app for patients.
- **Review replies, editing and reporting:** not built; reviews cannot be edited after submission.
- **Search beyond 300 candidates for date/availability queries** (see ARCHITECTURE.md).
- **Verified insurance coverage:** insurer data is declared by clinics only.

## Phase 8 acceptance

- Content-Security-Policy with nonces: verified by unit tests of the policy builder and E2E tests that read the header, check the nonce on scripts and assert no policy violations on key pages in every language, including the map.
- Administrator sessions are limited to 12 hours: unit and E2E tested (an aged session is revoked and redirected to sign in; a recent one is kept).
- Dependency audit: `pnpm audit` reports two moderate advisories in development-only tooling; CI now fails on high or critical findings in production dependencies.
- Performance and accessibility (Lighthouse 12, production build, desktop emulation, run locally against the Docker image or `next start`): accessibility 100 and best practices 100 on the home, search, profile and specialties pages; performance 91 to 94; SEO 100 on indexable pages. Demo doctor and clinic pages score 66 on SEO because they are deliberately `noindex`. The home page layout shift was traced to streamed sections and fixed with reserved space. Scores vary by machine; they are measurements, not guarantees.
- Regression: the full Vitest and Playwright suites (desktop and mobile, with axe checks) pass.
- Backup and restore: `scripts/backup-restore-check.sh` restores a dump into a scratch database and verifies row counts and exclusion constraints; run successfully against the local database.
- Deployment: the Docker image builds, starts as a non-root user and serves `/api/health`; deployment, monitoring and release steps are in DEPLOYMENT.md.
- Links: a crawl of 400 internal URLs across all four languages found no broken links.

### Deferred from Phase 8

- **A real hosting target, TLS, DNS and a log or alert service:** not chosen, so none of it was exercised.
- **Per-session two-factor step-up for administrators:** the 12 hour cap bounds exposure but a session opened before enrolment is not re-challenged. Revoking other sessions on enrolment is a follow-up.
- **Rate limiting beyond sign in and related routes** (for example search and booking endpoints) and bot protection.
- **Caching:** pages are dynamic by design (personalised header, live availability). HTTP caching for public pages needs a decision on freshness of availability.
- **Automated off-site backups and a documented recovery time objective.**
- **Lighthouse in CI:** measured manually; adding a budgeted CI job needs a stable runner.
- **Privacy and legal pages** (privacy notice, terms, cookie statement): need legal review and are not linked because they do not exist.
- **Real clinicians and real data:** all providers are fictional demo data, labelled as such.

## After Phase 8: product and interface additions

Phase 8 is the last phase in the master prompt. The following were added afterwards at the owner's request and are covered by the same test suites:

- **Interface:** consistent type scale (Plus Jakarta Sans headings, Inter body), dark mode, system default and a high-contrast mode (cookie driven, no flash, axe-checked in every combination), section dropdown menus, mobile bottom tab bar, collapsible mobile filters, illustrated demo doctor portraits, redesigned booking panel (radio-style services, date grid, morning/afternoon/evening times), skeleton loading and restrained motion that respects reduced-motion settings.
- **Discovery:** word-start search (so "riga" finds Rīga but not "Grigas"), clinic directory, near-you map with prices and distance (schematic map that works without a provider; optional Google Maps when `GOOGLE_MAPS_API_KEY` is set).
- **Booking and calendar:** "Add to calendar" (Google Calendar link and `.ics` download), patient month calendar, directions links.
- **Support and company:** help panel with an automated FAQ assistant (not a live agent), FAQ page, contact page with offices in Rīga, Vilnius and Tallinn, for-professionals page, careers page with example roles, toast notifications and a header bell with unread count.

### Open items after Phase 8

- **Google Maps** is implemented but has not been exercised against a real key (billing and referrer restrictions are the owner's to set up).
- **Live human chat** needs staff and a provider; the current assistant only answers from the FAQ and links to real contact options.
- **Legal pages** (privacy notice, terms, cookies), a real hosting target, a payment provider and a scheduler for reminders remain decisions for the owner.

## Notes for later phases

- The reference designs include video consultations, secure messaging, test results, visit summaries with prescriptions, and stored payment cards. These exceed the approved MVP scope (no clinical data, no card data, no new health-data processing) and need a separate scope and privacy decision before being built.
- Lighthouse targets are measured in Phase 8 against representative pages, not assumed.
