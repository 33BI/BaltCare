# Roadmap

| Phase | Scope                                                         | Status                      |
| ----- | ------------------------------------------------------------- | --------------------------- |
| 1     | Foundation: tooling, i18n, design tokens, database, CI        | Done                        |
| 2     | Public discovery: home, search, doctors, clinics, specialties | Done (with deferrals below) |
| 3     | Accounts: registration, login, patient dashboard, favorites   | Not started                 |
| 4     | Booking: availability, reservations, cancel, reschedule       | Not started                 |
| 5     | Clinic management dashboard                                   | Not started                 |
| 6     | Platform administration                                       | Not started                 |
| 7     | Insurance, payments, reminders, reviews, map search           | Not started                 |
| 8     | Production hardening and deployment                           | Not started                 |

## Phase 1 acceptance

- Application starts locally: verified (`pnpm build`, `next start`).
- PostgreSQL starts locally and migrations run: verified with Docker Compose.
- All four locales work: verified by Playwright.
- Strict TypeScript, ESLint and Prettier clean: verified.
- Unit, integration and E2E baseline tests pass: verified.
- Production build succeeds: verified.

## Phase 2 acceptance

- Browse all three countries and switch four languages: verified by Playwright.
- Search seeded doctors with working filters, sorting and pagination: verified by integration and E2E tests.
- Mobile and desktop layouts, empty, loading and error states: verified (no horizontal overflow at tested widths, axe clean on seven page types).

### Deferred from Phase 2

- **Insurance filter**: no insurer data exists and none may be invented; arrives with Phase 7.
- **Available date filter, next-availability sort, appointment slots**: availability does not exist until Phase 4. Cards and profiles say so instead of showing invented times.
- **Map on the clinic profile**: MapLibre needs a licensed tile provider, which is a paid-service decision. The profile links to OpenStreetMap for now.
- **Ratings**: shown only from verified reviews (Phase 7); today every profile says there are none.
- **Content-Security-Policy**: still open, see SECURITY.md.

## Notes for later phases

- The reference designs include video consultations, secure messaging, test results, visit summaries with prescriptions, and stored payment cards. These exceed the approved MVP scope (no clinical data, no card data, no new health-data processing) and need a separate scope and privacy decision before being built.
- Lighthouse targets are measured in Phase 8 against representative pages, not assumed.
