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

## Clinic workspace security (Phase 5)

- Membership is checked on every page render and every server action; roles are read from the database, never from the browser.
- All reads and writes are scoped by the clinic resolved from the session; identifiers in forms are verified in SQL against that clinic. Isolation is covered by integration and end to end tests.
- Patients' data visible to a clinic is limited to name and phone for its own appointments.
- Inputs are validated with Zod on the server (price strings are parsed without floating point, times are converted using the clinic time zone).
- Appointment status changes are transactional, follow the state machine and record the acting user.
- Granting clinic access is an operator command, not an endpoint.

## Administration security (Phase 6)

- Administrators must use TOTP two-factor authentication; pages redirect to enrollment and every server action refuses without it. Backup codes are shown once at enrollment.
- Administration is invisible to others (404). Privileged roles are granted only by operator command.
- Suspension revokes sessions immediately; administrators cannot suspend themselves or each other.
- Every administrative mutation is audited transactionally with the actor and the before and after state.
- Search input in the user list is escaped for wildcard characters and length limited.

## Data handling

The MVP stores no diagnoses, prescriptions, clinical notes or documents. Appointment context can still reveal health information, so notification subjects and logs must not contain it. Development uses fictional data only.

## Phase 7 controls

- The reminder endpoint is disabled (404) without `CRON_SECRET`, compares the bearer token in constant time and returns no body on failure.
- Notification email subjects and bodies contain no health information; delivery failures record only the error class, never addresses or message text.
- Reviews: only the owner of a completed appointment can submit (row-locked, unique per appointment); output is escaped; the public name is abbreviated; nothing is public before moderation.
- Insurer and notification-setting changes are validated with Zod and authorized server side (clinic membership or platform administrator with two-factor); declarations are audited.
- The map requests tiles only after the visitor opens it, from the operator-chosen style URL; no third-party request happens without it.
- The payment provider is disabled; no card data is accepted or stored.

## Phase 8 controls

- Content-Security-Policy with a per-request nonce, no inline or eval scripts in production, no framing, same-origin forms; verified by tests in every language.
- Platform administrator sessions expire after 12 hours (revoked server side).
- Server errors are logged without messages, headers, cookies or query strings.
- The production image runs as a non-root user with a health check; deployment secrets come only from the environment and the compose reference refuses to start without them.
- CI fails on high or critical vulnerabilities in production dependencies.

## Additions after Phase 8

- **Google Maps (optional):** when a key is configured, the browser loads Google's script and tiles, which shares the visitor's IP address with Google; the page says so. The key must be a browser key restricted by HTTP referrer and API. The CSP is widened only when a key is set.
- **Location:** the near-you page uses the browser's location only after a click; it is never sent to or stored by BaltCare.
- **Calendar files** contain doctor, clinic, address and time only, never a reason for the visit; the `.ics` endpoint requires the signed-in patient who owns the appointment.
- **Help assistant** runs entirely in the browser and sends nothing.

## Checklist for upcoming phases

- Content-Security-Policy with nonces (moved to Phase 8; requires dynamic rendering of every page, which public pages now mostly have).
- Stronger authentication for administrators (Phase 6).
- Server-side authorization on every query and mutation; tenant isolation tests (Phase 5).
- Audit log for sensitive operations (Phase 6).
- Dependency audit, backup and restore test, incident response notes (Phase 8).

## Unresolved risks

- Two-factor is enforced for platform administrators only; clinic administrators still use email and password, and the administration gate does not re-verify the second factor per session (see ROADMAP).
- Clinic administrators can see patient names and phone numbers for their appointments; the legal basis and retention for this need privacy review.
- Email failures are recorded and counted but not retried automatically; a patient may miss a reminder if SMTP is down.
- Email bodies include doctor, clinic and time, which can indirectly suggest health context; recipients' mailboxes are outside our control.
- Tile requests expose visitor IP addresses to the chosen map provider; choose one under a suitable data processing agreement.
- Map markers can overlap for nearby clinics (WCAG target size); the results list is the accessible equivalent.
- Consent, terms and privacy notice pages do not exist; they need legal review.
- The session cookie is only Secure when the configured base URL is https; production must use https.
- Style attributes are allowed inline by the policy; scripts are not.
- Administrators are not re-challenged for a second factor per session (12 hour cap only).
- `pnpm audit` reports two moderate advisories in development-only tooling (esbuild via drizzle-kit, minimatch via ESLint). Neither is part of the production bundle; re-check when upstream releases patched versions.
- Local PostgreSQL credentials in `docker-compose.yml` are for development only and must never be reused elsewhere.

## Needs legal or privacy review

Consent and privacy notice wording at registration, lawful basis and special-category health data handling, data processing agreements with clinics, retention periods, cross-border data transfers between the three countries, account deletion and export workflows, and consent wording.
