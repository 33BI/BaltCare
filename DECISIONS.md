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
