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
