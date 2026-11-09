# Roadmap

| Phase | Scope                                                         | Status      |
| ----- | ------------------------------------------------------------- | ----------- |
| 1     | Foundation: tooling, i18n, design tokens, database, CI        | Done        |
| 2     | Public discovery: home, search, doctors, clinics, specialties | Not started |
| 3     | Accounts: registration, login, patient dashboard, favorites   | Not started |
| 4     | Booking: availability, reservations, cancel, reschedule       | Not started |
| 5     | Clinic management dashboard                                   | Not started |
| 6     | Platform administration                                       | Not started |
| 7     | Insurance, payments, reminders, reviews, map search           | Not started |
| 8     | Production hardening and deployment                           | Not started |

## Phase 1 acceptance

- Application starts locally: verified (`pnpm build`, `next start`).
- PostgreSQL starts locally and migrations run: verified with Docker Compose.
- All four locales work: verified by Playwright.
- Strict TypeScript, ESLint and Prettier clean: verified.
- Unit, integration and E2E baseline tests pass: verified.
- Production build succeeds: verified.

## Notes for later phases

- The reference designs include video consultations, secure messaging, test results, visit summaries with prescriptions, and stored payment cards. These exceed the approved MVP scope (no clinical data, no card data, no new health-data processing) and need a separate scope and privacy decision before being built.
- Lighthouse targets are measured in Phase 8 against representative pages, not assumed.
