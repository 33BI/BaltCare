# Security

Reference: OWASP ASVS 5. Nothing here is a claim of legal or GDPR compliance; see "Needs legal review".

## Current controls (Phase 1)

- Security headers on all routes: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`. Verified by an E2E test.
- `X-Powered-By` disabled.
- Environment variables validated at first use; error messages list field names only, never values.
- `.env*` files are git-ignored; only `.env.example` with local development values is committed.
- No analytics, logging or monitoring services receive any data.
- Health endpoint returns no internals and is never cached.
- All search parameters are validated with Zod; SQL is built with parameterized Drizzle queries and `LIKE` wildcards in user text are escaped (tested).
- Demo profiles are marked noindex.
- Public pages expose only public provider fields; repositories return dedicated response types, not table rows.
- No analytics or third-party requests on public pages; the only external link is the user-initiated OpenStreetMap link, opened with `noopener noreferrer`.

## Account security (Phase 3)

- Passwords: Better Auth (scrypt hashing), 10 to 128 characters, never logged. Sign in requires a verified email.
- Sessions: random tokens in HttpOnly SameSite=Lax cookies; the Secure flag is applied when the base URL is https. Password reset and password change revoke other sessions.
- Enumeration: sign in returns one generic error for unknown email or wrong password; password reset and registration responses do not reveal whether an address exists.
- Rate limits on sign in, sign up, reset and verification resend (database backed).
- `role` and `status` cannot be set by clients; suspended accounts cannot start sessions.
- Post-login redirects accept only same-site relative paths.
- Account deletion requires the password and an explicit confirmation, and cascades to all personal rows.
- Secrets come only from the environment; production refuses the development secret.

## Booking security (Phase 4)

- Every booking, cancellation, reschedule and appointment read is scoped to the authenticated patient's profile in the query itself; another patient's appointment returns not found.
- Booking input is validated with Zod (UUIDs, ISO instants); the server recomputes availability and never trusts a time sent by the browser.
- Success is only displayed after the transaction commits; notices on the detail page are shown only if the stored status matches.
- Idempotency keys make double submits safe; overlap constraints make races safe.
- Appointment pages are `noindex`, and URLs contain only opaque identifiers.

## Data handling

The MVP stores no diagnoses, prescriptions, clinical notes or documents. Appointment context can still reveal health information, so notification subjects and logs must not contain it. Development uses fictional data only.

## Checklist for upcoming phases

- Content-Security-Policy with nonces (moved to Phase 8; requires dynamic rendering of every page, which public pages now mostly have).
- Stronger authentication for administrators (Phase 6).
- Server-side authorization on every query and mutation; tenant isolation tests (Phase 5).
- Audit log for sensitive operations (Phase 6).
- Dependency audit, backup and restore test, incident response notes (Phase 8).

## Unresolved risks

- No second factor yet; required for administrators before Phase 6.
- Email failures are not recorded or retried (see DECISIONS.md).
- Consent, terms and privacy notice pages do not exist; they need legal review.
- The session cookie is only Secure when the configured base URL is https; production must use https.
- Content-Security-Policy is not set yet.
- `pnpm audit` reports two moderate advisories in development-only tooling (esbuild via drizzle-kit, minimatch via ESLint). Neither is part of the production bundle; re-check when upstream releases patched versions.
- Local PostgreSQL credentials in `docker-compose.yml` are for development only and must never be reused elsewhere.

## Needs legal or privacy review

Consent and privacy notice wording at registration, lawful basis and special-category health data handling, data processing agreements with clinics, retention periods, cross-border data transfers between the three countries, account deletion and export workflows, and consent wording.
