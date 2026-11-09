# Deployment

BaltCare ships as one Docker image (the Next.js server) plus PostgreSQL. Nothing here has been run against a real hosting provider; the image build, container start, health check and backup/restore were verified locally.

## Build the image

```bash
docker build -t baltcare:latest .
```

The build stage uses placeholder environment values only so pages that read configuration can prerender; they are not present in the final image. The runtime stage runs as the non-root `node` user and has a health check against `/api/health`.

## Configuration

Copy the variables from README.md (Environment) into your platform's secret store. Production requirements:

- `NEXT_PUBLIC_APP_URL` must be the public **https** URL (it controls the Secure cookie flag, canonical URLs and email links).
- `BETTER_AUTH_SECRET` must be a fresh random value of at least 32 characters; the development value is refused in production.
- `SMTP_URL` and `EMAIL_FROM` must point to a real mail provider that you have a data processing agreement with.
- `CRON_SECRET` (at least 24 characters) enables the reminder endpoint.
- `MAP_STYLE_URL` is optional and enables the map; choose a licensed tile provider first.

`deploy/docker-compose.production.yml` is a reference for a single-host setup. It refuses to start when a required value is missing, binds the app to `127.0.0.1` (put a TLS-terminating reverse proxy in front) and does not publish the database.

## First deployment and updates

```bash
docker compose -f deploy/docker-compose.production.yml up -d postgres
docker compose -f deploy/docker-compose.production.yml --profile tools run --rm migrate
docker compose -f deploy/docker-compose.production.yml up -d web
```

Run the `migrate` step before starting a new version. Migrations are forward only; take a backup first. Seeding demo data is for development only and must not be run in production.

Create the first operator accounts from inside the container:

```bash
docker compose -f deploy/docker-compose.production.yml run --rm web pnpm admin:grant <email>
```

## Scheduled work

Run the reminder job about once an hour with your platform's scheduler:

```bash
curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-host/api/jobs/reminders
```

## Monitoring

- `GET /api/health` returns 200 with `{"status":"ok","database":"up"}` or 503 when the database is unreachable. Use it for load balancer and uptime checks.
- Server errors are written to standard error as one JSON line each (method, path without query string, route, error class, digest). They never include messages, headers, cookies or personal data. Collect container logs and alert on `"event":"request_error"`.
- The administration overview shows failed notification emails from the last 24 hours.

## Backup and restore

```bash
bash scripts/backup-restore-check.sh
```

dumps the database with `pg_dump`, restores it into a scratch database, compares row counts of key tables and confirms the double-booking exclusion constraints survived, then removes the scratch database. Run it against a staging copy regularly. For production, schedule `pg_dump -Fc` to storage outside the database host, encrypt it, and rehearse a restore before relying on it. Define and test retention against your privacy policy.

## Release checklist

1. CI is green (format, lint, typecheck, migrations, tests, build, E2E, dependency audit, image build).
2. Back up the database.
3. Build and tag the image, run migrations, start the new container.
4. Check `/api/health`, sign in, open a doctor page and the administration area.
5. Roll back by redeploying the previous image; restore the backup only if a migration must be undone.
