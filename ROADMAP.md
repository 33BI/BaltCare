# Roadmap

| Phase | Scope                                                         | Status                      |
| ----- | ------------------------------------------------------------- | --------------------------- |
| 1     | Foundation: tooling, i18n, design tokens, database, CI        | Done                        |
| 2     | Public discovery: home, search, doctors, clinics, specialties | Done (with deferrals below) |
| 3     | Accounts: registration, login, patient dashboard, favorites   | Not started                 |
| 4     | Booking: availability, reservations, cancel, reschedule       | Not started                 |
| 5     | Clinic management dashboard                                   | Not started                 |
| 6     | Platform administration                                       | Not started                 |
| 7     | Insurance, payments, reminders, reviews, map search           | Not started                 |
| 8     | Production hardening and deployment                           | Not started                 |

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
- **Patient notification when a clinic cancels or blocks time**: Phase 7; the clinic sees how many existing appointments a time-off entry overlaps and must contact them.
- **Audit log**: status history records the actor for appointment changes; a general audit log arrives with Phase 6.

## Phase 6 acceptance

- Platform authorization is enforced server side: verified for anonymous visitors, patients, clinic administrators and administrators without two-factor (every page and action).
- Unapproved providers are correctly labelled or excluded: verified for pending (labelled), verified (badge and filter) and rejected (removed from search, profiles and booking).
- Administrative actions are auditable: verified, including actor, previous and new state and filtering in the inspector.

### Deferred from Phase 6

- **Platform configuration beyond specialties and cities** (for example booking policy values) stays in code (`booking/policy.ts`); no settings editor.
- **QR code for the authenticator**: the secret key is shown for manual entry to avoid a dependency; a QR image can be added later.
- **Step-up authentication**: the administration gate checks that two-factor is enabled on the account, not that the current session passed it; a session opened before enrollment stays valid. Short administrator session lifetimes are a Phase 8 item.
- **Clinic-facing explanation of a rejection**: the reason is stored and audited, but the clinic workspace shows only the status; notifications about decisions arrive with Phase 7.
- **Review submission and ratings on profiles**: Phase 7.
- **Existing appointments of a rejected provider** are left untouched; an operational process is needed.

## Notes for later phases

- The reference designs include video consultations, secure messaging, test results, visit summaries with prescriptions, and stored payment cards. These exceed the approved MVP scope (no clinical data, no card data, no new health-data processing) and need a separate scope and privacy decision before being built.
- Lighthouse targets are measured in Phase 8 against representative pages, not assumed.
