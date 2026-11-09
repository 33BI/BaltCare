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
- Server Components by default; Client Components only where interaction requires them: the route error boundary, the language switcher and the filter form.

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

Planned for Phase 3 with Better Auth. Rules fixed now: roles are resolved server-side from the session, every query and mutation checks identity and resource scope, and the client never supplies a role.

## Database design

Reference data: `country` (check-constrained to LV, LT, EE, with IANA time zone), `city` (unique per country slug, coordinate range checks) and `specialty` (localized names as JSONB). Provider data: `doctor`, `clinic`, `doctor_clinic`, `doctor_specialty`, `doctor_language` and `service` (price in integer cents, EUR only, one row per clinic, doctor, specialty and consultation type). Verification status is an enum; rejected providers are never shown.

Appointment timestamps will be stored as `timestamptz` in UTC; money as integer cents.

## Booking concurrency strategy (planned, Phase 4)

Double booking is prevented in the database, not in the application: appointments get an exclusion constraint over `(doctor_id, tstzrange(starts_at, ends_at))` for active statuses, created inside a transaction, plus an idempotency key per submission. Concurrent-attempt tests are part of Phase 4 acceptance.
