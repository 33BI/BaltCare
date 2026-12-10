<div align="center">

# 🩺 BaltCare

### Book trusted healthcare across **Latvia 🇱🇻 · Lithuania 🇱🇹 · Estonia 🇪🇪**

A multilingual appointment marketplace: patients find providers, compare prices and book in minutes; clinics run their schedules; administrators verify who is on the platform.

<br />

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)

[Quick start](#-quick-start) · [Features](#-features) · [Commands](#-commands) · [Deployment](DEPLOYMENT.md) · [Roadmap](ROADMAP.md) · [Security](SECURITY.md)

<br />

<img src="docs/design-reference/reference-01.png" alt="BaltCare home, search and results" width="820" />

</div>

<br />

> **Status:** Phase 8 (production hardening) is complete for what can be done without a hosting target. See the [roadmap](ROADMAP.md).

## ✨ Features

|                           |                                                                                               |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| 🔎 **Discovery**          | Search by specialty, name, date and availability, with price comparison and insurance filters |
| 🗓️ **Booking**            | Appointment booking, calendar, reminders and notifications                                    |
| 🌍 **Four languages**     | English, Latvian, Lithuanian and Estonian                                                     |
| 🗺️ **Near-you map**       | Optional MapLibre or Google Maps view, loaded only when asked for                             |
| 🏥 **Clinic workspace**   | Doctors, schedules and bookings managed by clinic staff                                       |
| 🛡️ **Administration**     | Clinic verification, audit log and mandatory two-factor sign in for admins                    |
| ⭐ **Reviews**            | Patient reviews and ratings for providers                                                     |
| 🎨 **Polished interface** | Responsive, dark and high-contrast modes, motion that respects reduced-motion settings        |
| 📲 **Production ready**   | Web app manifest, strict Content-Security-Policy, Docker image, tested backup and restore     |

## 🖼️ Screens

<table>
  <tr>
    <td><img src="docs/design-reference/reference-02.png" alt="Appointments" /></td>
    <td><img src="docs/design-reference/reference-03.png" alt="Onboarding and sign-up" /></td>
    <td><img src="docs/design-reference/reference-04.png" alt="Messages, insurance, notifications and profile" /></td>
  </tr>
  <tr align="center">
    <td>Appointments</td>
    <td>Onboarding</td>
    <td>Profile and insurance</td>
  </tr>
</table>

## 🚀 Quick start

```bash
pnpm install
cp .env.example .env.local
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open <http://localhost:3000>; it redirects to `/en`. Locales: `en`, `lv`, `lt`, `et`.

**Requirements:** Node.js 22.12+, pnpm 12 (`npm i -g pnpm@12`), Docker with Compose.

`pnpm db:up` starts PostgreSQL and Mailpit. PostgreSQL is published on host port **5433** to avoid clashing with a native PostgreSQL on 5432. Mailpit catches all outgoing email: SMTP on 1025, inbox at http://localhost:8025 (verification and password reset links appear there).

## 🏥 Clinic administrators

There is no clinic sign-up yet (Phase 6). To give a registered, email-verified user access to a clinic:

```bash
pnpm clinic:grant <email> <clinic-slug>
```

The user then signs in as usual and lands in `/clinic`. No credentials are seeded.

## 🛡️ Platform administrators

```bash
pnpm admin:grant <email>
```

promotes a registered, email-verified account to platform administrator (and writes an audit entry). The administrator must then open `/admin`, which redirects to `/admin/security` until two-factor authentication is enabled with an authenticator app. After that every sign in asks for a code. Clinic administrators can be added and removed in the administration area (Users) or with `pnpm clinic:grant`.

## ⏰ Reminders and scheduled jobs

Appointment reminders are sent for confirmed appointments that start 20 to 28 hours from now. Each reminder is recorded with a unique key, so running the job more often than needed never sends a second one. Run it about once an hour with either:

```bash
pnpm jobs:reminders
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-host/api/jobs/reminders
```

The HTTP route answers 404 when `CRON_SECRET` is not set and 401 for a wrong secret. Nothing schedules the job by itself; choose a scheduler when deploying (Phase 8).

## 🗺️ Map

The map uses MapLibre GL and is only offered when `MAP_STYLE_URL` is set. BaltCare does not ship a tile provider: choose one whose terms and pricing fit your use (the public OpenStreetMap tile servers do not permit production traffic) and put its style URL in the variable. Without it, clinic pages keep the OpenStreetMap link and search shows no map toggle. The map library loads only after a visitor presses Show map.

## ⚙️ Environment

| Variable                  | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `DATABASE_URL`            | PostgreSQL connection string                                         |
| `NEXT_PUBLIC_APP_URL`     | Public base URL; also the Better Auth base URL and trusted origin    |
| `BETTER_AUTH_SECRET`      | At least 32 random characters (`openssl rand -base64 32`)            |
| `SMTP_URL`                | SMTP connection, for example `smtp://127.0.0.1:1025` for Mailpit     |
| `EMAIL_FROM`              | Sender address                                                       |
| `AUTH_RATE_LIMIT_ENABLED` | `true` by default; E2E runs disable it                               |
| `CRON_SECRET`             | Optional, at least 24 characters; enables the reminder job route     |
| `MAP_STYLE_URL`           | Optional MapLibre style URL; the map is hidden when unset            |
| `GOOGLE_MAPS_API_KEY`     | Optional Google Maps JavaScript API browser key for the near-you map |

Variables are validated with Zod in `src/lib/env.ts`. Never commit `.env.local`.

## 🗄️ Database

- Schema: `src/server/db/schema`
- Generate a migration after schema changes: `pnpm db:generate`
- Apply migrations: `pnpm db:migrate`
- Seed reference data and fictional demo providers (18 doctors, 9 clinics, 25 services), idempotent: `pnpm db:seed`
- Demo providers are flagged `is_demo`, are never marked verified, and are excluded from search engine indexing
- Search needs the `unaccent` and `pg_trgm` extensions, created by migration `0002_search_extensions`

## 🧰 Commands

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
| `pnpm jobs:reminders`               | Send due appointment reminders   |

Integration tests need PostgreSQL and Mailpit running and the database migrated. E2E tests run against `next start` on port 3100, so run `pnpm build` first and `pnpm exec playwright install chromium` once.

## 📦 Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md). CI (`.github/workflows/ci.yml`) runs format, lint, typecheck, migrations, tests, build and E2E on every push and pull request.

## 🎨 Design reference

Visual reference screens are in `docs/design-reference`: `reference-01` home, search, filters and results; `reference-02` appointments; `reference-03` onboarding and sign-up; `reference-04` messages, insurance and payment, notifications and profile.

---

<div align="center">

Made with care for patients and clinics in the Baltics · See [ARCHITECTURE](ARCHITECTURE.md) and [DECISIONS](DECISIONS.md)

</div>
