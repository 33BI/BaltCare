# Decisions

## TypeScript 6, not 7

TypeScript 7 is current on npm, but typescript-eslint 8 supports TypeScript below 6.1. TypeScript 6.0 is pinned (`~6.0.3`) so type-aware linting works. Revisit when typescript-eslint supports 7.

## Next.js 16 `proxy.ts`

Next.js 16 deprecates `middleware.ts` in favor of `proxy.ts`. The next-intl locale negotiation runs there.

## Geist through the `geist` package

Fonts are bundled locally so builds do not need network access to Google Fonts and no visitor data goes to a third party.

## Hand-written shadcn-style components

`components.json` is present for the shadcn CLI, but components are added only when a screen uses them, to avoid dead code.

## Environment validation with Zod directly

One small `parseEnvironment` function replaces an extra env library.

## Host port 5433 for PostgreSQL

Native PostgreSQL commonly occupies 5432 on developer machines. The container publishes on 5433.

## Comment policy

Code has no comments. ESLint enforces no inline comments, no TODO-style markers and no `@ts-*` directives; a repository scan is part of review. Prose belongs in documentation.

## Reference data in Phase 1 only

Only country, city and specialty tables exist now. Other entities arrive with the phase that uses them, so every migration is exercised by working code. The Better Auth tables and the user entity are added together in Phase 3 to match the library's schema.

## pnpm build scripts disabled

`pnpm-workspace.yaml` sets `allowBuilds` to false for `@parcel/watcher`, `@swc/core` and `esbuild`. They run with prebuilt binaries; nothing executes install scripts.

## Demo providers are never verified

All seeded doctors and clinics are fictional, flagged `is_demo`, labelled "Demo profile" in every language, excluded from indexing, and have status `pending`. The "verified only" filter therefore returns nothing until real, verified providers exist. That is the accurate result.

## Search with PostgreSQL only

`unaccent` plus `pg_trgm` give accent-insensitive substring search that is index-backed (so "berzina" finds "Bērziņa"), without an external search service. Relevance orders verified providers first, then trigram similarity of the name. Revisit if result sets grow beyond what trigram indexes handle well.

## One result per doctor

Search returns doctors, not doctor-clinic pairs. The card shows the clinic with the cheapest service inside the active location filter, and the price is the lowest matching service price.

## Dynamic rendering for database pages

Pages that read the database use dynamic rendering so builds do not need a database and data is never frozen at build time. Shared caching is deferred to Phase 8.

## Filters are uncontrolled form fields

The filter form syncs to the URL on submit and after a 350 ms debounce. Browser back and forward update results but do not reset the form fields; acceptable for now.

## loading.tsx must not use next-intl

A `loading.tsx` that calls `getTranslations()` runs before the layout has set the request locale and makes the whole request render in the default language. Loading skeletons are therefore text-free. Verified by an E2E test.

## Clinic map deferred

MapLibre needs a licensed tile provider. Choosing one is a cost and licensing decision, so the clinic profile links to OpenStreetMap until that decision is made.

## Better Auth with a lazy instance

`getAuth()` builds the instance on first use so builds and tooling never need secrets. Additional user fields (`role`, `status`) are declared with `input: false` so clients cannot set them; a test posts a raw sign-up with `role: platform_admin` and checks the result.

## Mailpit and SMTP for email

Development and tests send real SMTP to Mailpit, so the production path (nodemailer over `SMTP_URL`) is exercised and tests read the actual verification and reset links. Production needs a transactional email provider's SMTP credentials; choosing one is a paid-service decision.

## Email is sent fire and forget

Better Auth recommends not awaiting email delivery, to avoid response-time differences that reveal whether an account exists. Failures are currently swallowed. Delivery status tracking arrives with the notification module.

## Forms use POST and shared Zod schemas

Client forms declare `method="post"` so a submit before hydration can never place a password in the URL. The same Zod schema factory runs in the browser with localized messages and again on the server.

## Rate limits in PostgreSQL

Database storage keeps limits consistent across instances without adding Redis. Local E2E runs disable limiting through `AUTH_RATE_LIMIT_ENABLED`; an integration test proves the 429 behavior with it enabled.

## Every page checks the session

`requirePatient()` runs in the account layout and again in each page and action. Pages that touch the session are rendered dynamically.

## Bookings are confirmed immediately

A booking is `confirmed` as soon as the transaction commits. `pending` stays in the state machine for a future clinic-approval option, but nothing creates it yet.

## Slots on a grid anchored at the rule start

Slots start at the beginning of each availability window and advance by the service duration, so a 20 minute video visit and a 30 minute in-person visit for the same doctor have different grids. Overlap checks are doctor-wide, so a booking in either removes any overlapping slot in the other.

## The doctor, not the clinic, is the scarce resource

The overlap constraint is per doctor across all clinics, and per patient across all doctors. Availability exceptions are per clinic.

## Free-change window of 24 hours

Cancelling and rescheduling are free up to 24 hours before the start. Inside the window the patient is told to contact the clinic; there are no cancellation charges because there are no payments yet. Minimum notice is 2 hours and the booking horizon is 60 days. All three values live in `booking/policy.ts`.

## Time zone code without a date library

`Intl.DateTimeFormat` is enough for clinic-local to UTC conversion in the three Baltic zones and avoids a dependency. The gap and overlap behavior is covered by unit tests; revisit if Temporal becomes available in the supported Node version.

## Contrast fix

The success color was darkened from #168568 to #0e6a50 because automated accessibility checks measured 4.0:1 on the mint background; the new value passes AA.

## Clinic administrators are granted by command

Until Phase 6 adds onboarding, `pnpm clinic:grant <email> <clinic-slug>` promotes an existing verified account. This avoids seeded credentials and gives operators a deliberate step.

## 404 instead of 403 for other tenants

A clinic URL the user has no membership for, and the workspace for patients, return not found so clinic existence is not disclosed.

## Clinics edit only doctors they alone own

Doctors are global records and may work at several clinics. Letting one clinic edit a shared profile would affect another tenant, so editing is allowed only when the doctor is linked to a single clinic. Resolving shared profiles needs an owner model, which belongs with provider verification in Phase 6.

## Time off is clinic specific; booking conflicts are doctor wide

An exception blocks slots at one clinic. A doctor still cannot be booked twice at the same time anywhere, because the overlap constraint is per doctor.

## Clinic cancellation has no notice window

Clinics can cancel an active appointment at any time; the patient sees it as cancelled. The notice window protects patients from late changes, not clinics.

## Server-validated forms with codes

Clinic forms are validated only on the server (Zod) and return codes the client translates. This keeps one source of truth for rules like price format and avoids duplicating schemas for a rarely used workspace. The patient-facing forms keep React Hook Form.

## A separate E2E phase for fixture data

Clinic tests create fixture clinics and doctors, which would change the exact counts that discovery tests assert. The clinic projects therefore declare the other projects as dependencies and run afterwards.

## TOTP two-factor for administrators

Better Auth's two-factor plugin provides TOTP, backup codes and the sign in challenge. Administrators cannot use the area without it. Email OTP is not offered because there is no email provider yet.

## Manual key entry instead of a QR code

The authenticator secret is shown as text. This avoids adding a QR library for a small group of users and keeps the secret out of an image; it works with every authenticator app.

## Platform administrators are never created in the interface

Granting `platform_admin` is an operator command with an audit entry. An administrator account being compromised therefore cannot mint new administrators.

## Pending providers are labelled, not hidden

The product needs supply before verification can keep up, so pending providers remain discoverable with a clear label and are filterable by verified status. Rejected providers are removed everywhere.

## Audit entries in the same transaction

Each administrative change writes its audit row in the same transaction, so a change cannot exist without its record or the reverse.

## Shared form kit

The server-validated `ActionForm` moved to `components/forms` with a shared set of message codes (`Forms.codes`) so clinic and administration screens behave identically.

## Notifications are written, then delivered

Every email has a row before it is sent and ends as `sent` or `failed`. This gives idempotency (unique key), an operational signal (failed count on the overview) and a place to add retries later, without a queue service.

## Reminders by an authenticated job endpoint, not an in-process timer

A timer inside a web process runs zero or many times depending on deployment. A POST route protected by a bearer secret (404 when unset, constant-time comparison) and a CLI command can be driven by any scheduler, and the unique key makes repeated runs harmless.

## Generic email subjects

Subjects never name a doctor, specialty or reason, and bodies stay to doctor, clinic and time. Appointment context can still hint at health information, so this is documented as a risk rather than claimed to be solved.

## Reviews are moderated and tied to completed appointments

Only patients with a completed appointment can review, once, so ratings cannot be inflated without visits. Reviews are hidden until approved, display an abbreviated name, and the form asks patients not to write health information.

## Insurance is declared, not verified

Clinics declare insurers and the product says coverage is not guaranteed wherever it is shown. Verifying coverage would require contracts with insurers and is out of scope.

## Date and availability search computed in memory

Slots are derived from rules, exceptions and bookings, so SQL cannot filter them. Candidates are narrowed in SQL, capped at 300, and slots are generated in batches. This is simple and correct at demo scale; a stored availability index is the next step if the cap is reached.

## Map is opt-in and provider-neutral

MapLibre is open source and needs a style URL, so the product does not commit to a tile vendor, and no map request is made until a visitor asks for the map. A map is hidden when no style is configured rather than showing a broken control.

## Payments prepared without a provider

The status machine, interface and table are defined and tested, and the provider is explicitly disabled. This keeps the architecture ready while the provider, fee and compliance decisions are made by people. Hosted checkout would keep card data out of BaltCare.

## Nonce-based CSP with relaxed style attributes

Scripts are the XSS-relevant surface, so they get a strict nonce policy. React renders inline `style` attributes that cannot carry a nonce, so only `style-src-attr` allows inline. The map needs HTTPS access to whichever tile host the operator's style names, which cannot be listed in advance, so HTTPS is opened only when a style is configured.

## Administrator session cap instead of full step-up

A fixed 12 hour maximum is simple, enforced in one place (`getCurrentUser`) and bounds the exposure of a stolen session. Proper step-up (a fresh second factor for sensitive actions) is better and is listed as a follow-up.

## Error logging without content

Server errors are logged as one JSON line with class, route and digest. Messages, headers and query strings are excluded because they can contain personal data or tokens.

## No service worker

The site is installable through a manifest, but offline caching would risk serving stale appointments or signed-in pages. It can be added later with an explicit cache policy.

## Motion is decorative, transform-only and optional

Animations never carry information, respect reduced motion and avoid opacity changes during load so accessibility checks and layout stay stable. Illustrations are original SVG rather than stock photos, which avoids licensing and third-party requests.
