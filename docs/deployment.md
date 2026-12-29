# Connected environment handoff

The development branch contains the application and deployment files. It does not create hosting, DNS, a database, paid services or a public endpoint.

## Build and isolate

Use a dedicated non-production hosting account, PostgreSQL instance and secret set first. Run the tests and migrations with the same revision as the app. Use a private release artifact. Build from the repository root with `docker build -t heritage-review .`. The two-stage image builds the React portal and serves platform.local with Fastify on port 3000 as an unprivileged user. No Docker daemon was available for local verification. Without Docker use Node 24, `npm ci`, `npm --prefix backend ci` and `npm run build:platform` from the root.

The main `npm run build` emits the connected frontend to dist. Vercel uses api/heritage.js and the API-first rewrites in vercel.json. The install step must install backend dependencies. A static-only deployment cannot serve its API. The staging Git ref and HCS_BOARD_DEMO=1 retain the simulated Board site. The prototype is accessible via npm run dev. Keep pilot and Board environments independent. Do not use a Vite variable for any secret.

## Server configuration

Use backend/production.env.example for variable names only. Configure the following through a secret manager.

- HCS_ORIGIN is the final HTTPS origin without a trailing slash. Terminate TLS at a trusted ingress. Route the full site to the backend with the correct Host and Origin. Block direct public access to port 3000. Use the same hostname for passkey registration and login. Do not log request bodies, cookies, secrets or verification links.
- DATABASE_URL is the PostgreSQL connection URI without TLS overrides. Set PG_CA to PEM content for a private CA. Allow private network access only and require certificate verification. Separate migration and runtime roles. Use encrypted storage and point-in-time recovery. The runtime needs no DDL. Keep role changes and grants restricted to operators.
- HCS_MASTER_KEY is a random 32-byte value encoded as 64 hex characters. Back it up in a separate secret vault. Never replace it without re-encrypting data and rebuilding keyed lookup indexes.
- OTP_RELAY_URL and OTP_RELAY_TOKEN supply a trusted HTTPS relay. It accepts a bearer-authenticated JSON POST containing kind, phone and sms. Without Resend it must also deliver email and mail when supplied. With both RESEND_API_KEY and HCS_FROM_EMAIL set, Resend handles email from a verified sender and the relay receives only the SMS payload. Return success only for accepted delivery. Do not send live codes in staging.
- BYTID_LIVE_KEY is optional. Leave it unset during infrastructure checks. Enable it only on an approved environment for paid hosted checks. The production portal does not use the test key or read local pilot secret files.
- Keep HCS_ENABLE_PLATFORM disabled until the target is approved for private testing. Set to yes for the intended environment only. Restrict ingress independently. The setting is not a public launch approval.

## Database and operations

1. Take a verified backup before schema changes. Run `npm --prefix backend run migrate` with the migration role on an empty test database. Repeat to verify idempotence. Check the user, profile, identity, credit review, session and audit tables and their grants. Do not grant the service authority to change role or credit_access. Give the service select and insert access to audit records without update or delete.
2. Start the application via `npm --prefix backend start`. Probe /api/health and verify registration, resend, recovery, session expiry, access denial and impersonation resistance with controlled data. Review the correct forwarding of client addresses and rate limits at the gateway. Run `npm --prefix backend run maintenance` periodically to expire OTPs, sessions, old links and credit summaries. Monitor job failures.
3. A separate verified staff login must have no customer profile. Confirm the person's identity and approval outside the app. Use the operator credential to run `node backend/reviewer.mjs USER_UUID reviewer`. The alternatives are credit-reviewer and revoke. This invalidates existing sessions and passkeys and records a role event. Retain the operator identity in the privileged job log. No customer-facing role switch exists.
4. Use a separate backup runner with matching PostgreSQL tools, age, GNU checksum tools, libpq environment credentials, PGHOST, PGDATABASE, PGSSLROOTCERT, HCS_BACKUP_DIR and HCS_BACKUP_RECIPIENT. Schedule `bash backend/backup.sh` daily and before upgrades. Copy the encrypted artifact and checksum to restricted off-host storage with a reviewed retention policy. Alert on stale backups.
5. For a drill use a separate isolated server, an empty database named heritage_drill_ followed by a unique suffix, and a private HCS_RESTORE_IDENTITY path. Run `bash backend/restore-drill.sh BACKUP_DIRECTORY` on a trusted backup. Check schema and counts, decrypt a known fixture with the matching key version, disable outbound calls and invalidate restored sessions and challenges before testing sign-in. Record recovery time and data loss. Never restore over the running service. Shell syntax was checked locally. Database restore and failover remain untested.
6. Roll back by routing traffic to the last compatible image and preserving the database. Test incompatible schema rollback on an isolated restored copy before cutover. The pilot tag is a source recovery point only.

## HCS on Vercel

Use the repository root and Node 24, Vite build command npm run build and output dist. Remove conflicting dashboard overrides of the install command. A branch preview does not automatically change the production alias. Staging is explicitly a simulated Board environment. Never promote a staging build for real onboarding.

Use a separate, stable HTTPS origin for each connected environment. Set HCS_ORIGIN to the exact origin without a trailing slash. Scope the values in backend/production.env.example to the intended deployment. DATABASE_URL or POSTGRES_URL must point to a database with migrations 001 through 003 applied. A require or verify-full sslmode is normalized to driver-enforced certificate verification. Prefer a pooled endpoint for the runtime and a direct connection for controlled migrations.

The Vercel function requires BYTID_LIVE_KEY and HCS_ENABLE_PLATFORM=yes. Do not copy production secrets into untrusted branch previews. OTP_RELAY_URL and OTP_RELAY_TOKEN require a compatible relay, not just an SMS provider API key. Verify SMS and email delivery, migration privileges, the maintenance scheduler, retention and backup restoration in a controlled environment before launch. The API returns JSON with HTTP 503 when disabled or unavailable. Check /api/health for HTTP 200 and JSON with board false before using /signup. Keep public ingress closed pending review. No database changes occur during a build.

New registrations proceed from /signup to /signup?step=identity after both codes and password setup. The only provider requests during onboarding are identity and face checks. Staff review does not trigger a bureau inquiry. A synthetic credit sharing exercise is available separately after approval in the local walkthrough only.

## Supabase connection

Check the integration belongs to the intended development project before running migrations. Use a direct connection or the session pooler for migrations. The migration runner prefers MIGRATION_DATABASE_URL, then POSTGRES_URL_NON_POOLING, DATABASE_URL and POSTGRES_URL. Keep all database URLs server-only. Public Vite variables do not provide PostgreSQL access.

On a Supabase database migration 003 enables row-level security and removes default Data API grants from the ten application tables and audit sequence in the same transaction as schema creation. Run migrations as a schema owner, never as a browser role. For a separate least-privilege backend role, provision reviewed grants and explicit role-specific RLS policies before starting the API. Never grant browser roles access. Validate with an actual application session and a negative Data API access test before activation. Neither a successful build nor an integration link confirms those checks.
