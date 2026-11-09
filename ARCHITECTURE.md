# Architecture

BaltCare is a modular monolith: one Next.js App Router application, one PostgreSQL database, one TypeScript code base.

## Structure

```text
src/
  app/[locale]/        Routes. Every page lives under a locale segment.
  app/api/             Route handlers for infrastructure and external integrations.
  components/ui/       shadcn-style primitives (Radix + Tailwind).
  components/layout/   Shell, header, footer.
  features/<name>/     Feature modules. Each owns its components, services and repositories.
  server/db/           Drizzle client, schema, migrations, seeds. Server only.
  i18n/                Routing, navigation helpers, request config.
  lib/                 Cross-cutting pure helpers (env, countries, class names).
messages/              Translation dictionaries: en, lv, lt, et.
tests/                 unit, integration, e2e.
```

## Layering rules

- Routes and components render; they never query the database.
- Feature services hold business rules and depend on repository functions, not on SQL.
- Repositories are the only code that touches Drizzle. Public response types are separate from table types so private columns cannot leak.
- All untrusted input is parsed with Zod at the boundary (server actions, route handlers, search params).
- Server Components by default; Client Components only where interaction requires them: forms, the account navigation, the language switcher, sign out and the route error boundary.

## Internationalization

next-intl with `localePrefix: "always"`. `src/proxy.ts` (the Next.js 16 replacement for middleware) negotiates the locale. Messages are typed from `messages/en.json` through `src/types/next-intl.d.ts`, and a unit test enforces that all dictionaries have identical keys and ICU placeholders. Specialty names are stored localized in the database.

## Public discovery (Phase 2)

- `features/search/search-criteria.ts` parses URL query parameters with Zod. Invalid values are dropped, never rejected, so every URL renders.
- `features/doctors/doctor-search-repository.ts` runs one ranked, filtered, paginated query (aggregating the lowest matching price per doctor, with `count(*) over()` for the total) and then four batched queries to hydrate the page. There is no per-row querying.
- Text search uses `search_normalize()` (lowercase plus `unaccent`, declared immutable) with trigram GIN indexes on doctor, clinic and city names. `LIKE` wildcards in user input are escaped.
- Filters submit through a small client component (`filter-form.tsx`) that debounces input and pushes the URL. Everything else is a Server Component.
- Pages that read the database are rendered dynamically. HTTP caching for public pages is a Phase 8 task.

## Data flow

Request → proxy (locale) → Server Component → next-intl messages → HTML. The only dynamic endpoint is `/api/health`, which runs `select 1` and returns 503 when the database is unreachable.

## Authentication and authorization

Better Auth (`src/server/auth/auth.ts`, created lazily so builds need no environment) with the Drizzle adapter and Next.js cookie handling, mounted at `/api/auth/*`.

- Email and password only. Verification is required before sign in; verification and reset emails go through `server/email` (nodemailer over SMTP, localized from the user's preferred language).
- `user` carries `role`, `status`, `phone`, `preferredLanguage`, `country`. `role` and `status` are not client-writable. A suspended account cannot create a session.
- A `patient_profile` row is created with every user. Favorites reference the patient profile; deleting a user cascades to sessions, accounts, the profile and favorites.
- Rate limiting is stored in PostgreSQL (`rate_limit`), with tighter limits on sign in, sign up, password reset and verification resend.
- Authorization is server side only. `getCurrentUser()` reads the session cookie and the database on every request; `requirePatient()` is called by the account layout and by every account page and server action, because layouts alone do not protect nested navigations.
- Client forms (React Hook Form and Zod, localized messages) call Better Auth or a server action; schemas are shared and re-validated on the server. Post-login redirects accept only same-site relative paths (`safeRedirectPath`).

## Database design

Reference data: `country` (check-constrained to LV, LT, EE, with IANA time zone), `city` (unique per country slug, coordinate range checks) and `specialty` (localized names as JSONB). Booking: `availability_rule` (weekday 1 to 7, local times, effective dates), `availability_exception` (time off or blocked ranges), `appointment` and `appointment_status_history`.

Accounts: Better Auth tables (`user`, `session`, `account`, `verification`, `rate_limit`) plus `patient_profile` and `favorite`.

Provider data: `doctor`, `clinic`, `doctor_clinic`, `doctor_specialty`, `doctor_language` and `service` (price in integer cents, EUR only, one row per clinic, doctor, specialty and consultation type). Verification status is an enum; rejected providers are never shown.

Appointment timestamps will be stored as `timestamptz` in UTC; money as integer cents.

## Administration

`features/admin` and the `(admin)` route group, under `/[locale]/admin`.

- **Access:** only `platform_admin` users; everyone else gets a 404. Administrators must have two-factor authentication enabled (Better Auth TOTP plugin): without it every page redirects to `/admin/security`, and every server action refuses (`authorizeAdmin`). Roles and the two-factor flag are read from the database on each request. `platform_admin` is only ever granted by `pnpm admin:grant`, never through the interface.
- **Verification:** clinics and doctors have a status (pending, verified, rejected) and a note. Pending providers stay visible and are labelled "not yet verified"; rejected providers disappear from search, profiles and booking (their services cannot be booked), and approval makes the "verified" filter and badge apply. Decisions lock the row, require a reason to reject, and are audited with the previous and new status.
- **Users and permissions:** suspension ends the user's sessions immediately and blocks new ones; administrators cannot suspend themselves or other platform administrators. Adding or removing a clinic administrator keeps `user.role` consistent with the memberships and never lowers a platform administrator.
- **Catalog:** specialties (localized names, display order) and cities (coordinates) are editable; identifiers are immutable.
- **Review moderation:** the `review` table and moderation queue exist; patients can submit reviews in Phase 7, so the queue is empty until then.
- **Audit log:** `server/audit` writes an `audit_log` row inside the same transaction as each administrative change (actor, action, resource, metadata). The inspector filters by action and resource and paginates. Entries survive deletion of the actor.

## Clinic workspace

`features/clinic-admin` and the `(clinic)` route group, under `/[locale]/clinic/[slug]`.

- **Tenancy:** `clinic_member` links users to clinics. `requireClinicAccess` resolves the clinic from the URL slug only through the signed-in user's membership; anything else is a 404 (not a 403, so existence is not revealed). The workspace layout checks access, and every server action checks it again from a hidden slug field, so a forged form post cannot reach another clinic.
- **Scoping by construction:** every repository function takes the `clinicId` obtained from that check, and writes constrain by it in SQL (`WHERE id = ? AND clinic_id = ?`, or a join through `doctor_clinic`). Doctor, service, rule, exception and appointment identifiers from the browser are never trusted on their own.
- **Shared doctors:** a doctor linked to more than one clinic is read-only for every clinic; clinics edit only doctors that belong to them alone.
- **Forms:** Zod schemas return message codes; the client translates them. `ActionForm` submits through a transition (so React does not wipe the user's input after a failed validation) and resets only on success.
- **Status changes:** the clinic uses the same state machine as patients (`booking/status.ts`) inside a row-locked transaction. Outcomes (completed, no show) are only accepted after the start time; clinics may cancel at any time. Every change is written to the status history with the acting user.
- **Public effect:** schedules, services and prices are read live by the booking engine, so a change in the workspace is visible on the doctor page immediately; tests prove this for hours, time off, price, duration and deactivation.

## Booking

`features/booking` is split into pure logic and persistence.

- `time-zone.ts`: local clinic time to UTC using `Intl`, with DST handled explicitly. A local time that does not exist (spring forward) yields no slot; a repeated local time (autumn) resolves to the earlier instant and is never offered twice.
- `slots.ts`: generates slots from weekly rules (clinic local time, optional effective dates), minus availability exceptions and existing bookings, inside the minimum notice and maximum advance window. Pure and unit tested.
- `policy.ts`, `status.ts`: notice, horizon and 24 hour free-change window; the appointment state machine (pending, confirmed, cancelled, completed, no show).
- `booking-repository.ts` and `availability-service.ts`: load rules, exceptions and bookings, produce availability, and compute next availability for many doctors with four queries.
- `booking-service.ts`: book, cancel, reschedule and list. Every operation is scoped to the authenticated patient and returns a typed result.

Appointment times are stored as `timestamptz` (UTC), the price is snapshotted at booking, and every change writes `appointment_status_history`.

### Concurrency strategy

Double booking is prevented by PostgreSQL, not by application checks. Two exclusion constraints (`btree_gist`) reject overlapping `[starts_at, ends_at)` ranges for active appointments: one per doctor and one per patient. The service validates the slot inside a transaction for good error messages, and the constraint is the final authority: a concurrent loser receives SQLSTATE 23P01 and is mapped to `slot_unavailable` or `patient_overlap`.

Submissions are idempotent: each confirmation form carries a UUID key, unique per patient. A replay returns the original appointment; a concurrent duplicate resolves to the same row; reusing a key for a different slot is rejected. Cancel and reschedule lock the appointment row (`FOR UPDATE`) before checking ownership, status and the change window.

Tests cover ten simultaneous attempts on one slot (exactly one succeeds), adjacent-slot races, identical concurrent submissions, and inserts that bypass the service layer.
