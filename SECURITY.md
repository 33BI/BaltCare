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

## Data handling

The MVP stores no diagnoses, prescriptions, clinical notes or documents. Appointment context can still reveal health information, so notification subjects and logs must not contain it. Development uses fictional data only.

## Checklist for upcoming phases

- Content-Security-Policy with nonces (moved to Phase 8; requires dynamic rendering of every page, which public pages now mostly have).
- Better Auth with secure cookies, email verification, rate limiting, and stronger authentication for administrators (Phase 3, 6).
- Server-side authorization on every query and mutation; tenant isolation tests (Phase 5).
- Audit log for sensitive operations (Phase 6).
- Dependency audit, backup and restore test, incident response notes (Phase 8).

## Unresolved risks

- No authentication or rate limiting exists yet because no private functionality exists.
- Content-Security-Policy is not set yet.
- `pnpm audit` reports two moderate advisories in development-only tooling (esbuild via drizzle-kit, minimatch via ESLint). Neither is part of the production bundle; re-check when upstream releases patched versions.
- Local PostgreSQL credentials in `docker-compose.yml` are for development only and must never be reused elsewhere.

## Needs legal or privacy review

Lawful basis and special-category health data handling, data processing agreements with clinics, retention periods, cross-border data transfers between the three countries, account deletion and export workflows, and consent wording.
