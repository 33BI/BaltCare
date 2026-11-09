# BaltCare

Multilingual healthcare appointment marketplace for Latvia, Lithuania and Estonia. Patients find providers, compare prices and book appointments; clinics manage doctors, schedules and bookings; platform administrators verify clinics.

Status: **Phase 6 (Administration) complete.** Platform administrators (with mandatory two-factor authentication) approve and reject clinics and doctors, manage users and clinic administrators, specialties and cities, moderate reviews and inspect an audit log. Reviews cannot be submitted by patients yet. See [ROADMAP.md](ROADMAP.md).

## Requirements

- Node.js 22.12 or newer
- pnpm 12 (`npm i -g pnpm@12`)
- Docker with Compose (for local PostgreSQL)

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The app is served at `http://localhost:3000` and redirects to `/en`. Locales: `en`, `lv`, `lt`, `et`.

`pnpm db:up` starts PostgreSQL and Mailpit. PostgreSQL is published on host port **5433** to avoid clashing with a native PostgreSQL on 5432. Mailpit catches all outgoing email: SMTP on 1025, inbox at http://localhost:8025 (verification and password reset links appear there).

## Clinic administrators

There is no clinic sign-up yet (Phase 6). To give a registered, email-verified user access to a clinic:

```bash
pnpm clinic:grant <email> <clinic-slug>
```

The user then signs in as usual and lands in `/clinic`. No credentials are seeded.

## Platform administrators

```bash
pnpm admin:grant <email>
```

promotes a registered, email-verified account to platform administrator (and writes an audit entry). The administrator must then open `/admin`, which redirects to `/admin/security` until two-factor authentication is enabled with an authenticator app. After that every sign in asks for a code. Clinic administrators can be added and removed in the administration area (Users) or with `pnpm clinic:grant`.

## Environment

| Variable                  | Purpose                                                           |
| ------------------------- | ----------------------------------------------------------------- |
| `DATABASE_URL`            | PostgreSQL connection string                                      |
| `NEXT_PUBLIC_APP_URL`     | Public base URL; also the Better Auth base URL and trusted origin |
| `BETTER_AUTH_SECRET`      | At least 32 random characters (`openssl rand -base64 32`)         |
| `SMTP_URL`                | SMTP connection, for example `smtp://127.0.0.1:1025` for Mailpit  |
| `EMAIL_FROM`              | Sender address                                                    |
| `AUTH_RATE_LIMIT_ENABLED` | `true` by default; E2E runs disable it                            |

Variables are validated with Zod in `src/lib/env.ts`. Never commit `.env.local`.

## Database

- Schema: `src/server/db/schema`
- Generate a migration after schema changes: `pnpm db:generate`
- Apply migrations: `pnpm db:migrate`
- Seed reference data and fictional demo providers (18 doctors, 9 clinics, 25 services), idempotent: `pnpm db:seed`
- Demo providers are flagged `is_demo`, are never marked verified, and are excluded from search engine indexing
- Search needs the `unaccent` and `pg_trgm` extensions, created by migration `0002_search_extensions`

## Commands

| Command                             | Description                      |
| ----------------------------------- | -------------------------------- |
| `pnpm dev`                          | Development server               |
| `pnpm build` / `pnpm start`         | Production build and server      |
| `pnpm lint`                         | ESLint                           |
| `pnpm typecheck`                    | TypeScript strict check          |
| `pnpm format` / `pnpm format:check` | Prettier                         |
| `pnpm test`                         | Vitest unit and integration      |
| `pnpm test:e2e`                     | Playwright (needs a prior build) |
| `pnpm db:up` / `pnpm db:down`       | Start or stop local PostgreSQL   |

Integration tests need PostgreSQL and Mailpit running and the database migrated. E2E tests run against `next start` on port 3100, so run `pnpm build` first and `pnpm exec playwright install chromium` once.

## Deployment

Not yet documented; scheduled for Phase 8. CI (`.github/workflows/ci.yml`) runs format, lint, typecheck, migrations, tests, build and E2E on every push and pull request.

## Design reference

Visual reference screens are in `docs/design-reference`: `reference-01` home, search, filters and results; `reference-02` appointments; `reference-03` onboarding and sign-up; `reference-04` messages, insurance and payment, notifications and profile.
