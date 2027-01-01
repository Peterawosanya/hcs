# Heritage Execution 12 | Free-only application isolation

## Scope

This release runs on an existing computer with Node 24+ and npm. No commercial hosting plan, trial, hosted database, card, live delivery or identity provider is needed. Keep the existing board deployment, production, DNS and shared secrets unchanged. [Vercel Hobby terms](https://vercel.com/legal/terms) limit usage to personal or non-commercial use. Do not trigger a business deployment on that plan.

## Reproduce the closed customer application

From the checkout run `npm ci`, then `npm run package:customer` in a clean environment. The command builds the connected frontend and writes a unique release under customer-releases.local. Only the listed server modules, manifests and compiled customer assets are copied. Keep Vite variables free of secrets. Never publish the release directory as a static website.

From the printed release directory in PowerShell run

```powershell
npm ci --prefix backend --omit=dev --ignore-scripts
$env:HCS_ENABLE_PLATFORM='no'
$env:HCS_BIND_HOST='127.0.0.1'
$env:PORT='4212'
node backend/index.mjs
```

Check GET /healthz for HTTP 200 process health. GET /api/health returns 503 PLATFORM_CLOSED by design. The server has no account handlers in this mode. POST requests return 403. A functioning closed welcome page cannot accept registrations or prove a database connection.

## Validation

Install development dependencies with `npm ci --prefix backend` in the checkout. Run `node --test --test-concurrency=1 backend/test/*.test.mjs server/*.test.mjs` and `npm --prefix backend run test:runtime:hosted`. The latter runs locally with synchronous ESM require disabled. The disk test creates temporary PGlite storage, reopens committed records, restores an independent snapshot and removes the fixtures. It uses an ephemeral encryption key and mocked contact and identity verification. It covers staff denial, two customer decisions, session invalidation and no signup credit request. It does not validate remote disaster recovery or real providers.

The production install excludes @fastify/static and its glob dependency. Those dependencies still exist in development for the earlier local board and pilot tools. Keep those tools local. Recheck with `npm --prefix backend audit --omit=dev` before release.

## Hosted work still outstanding

- Confirm access to a bank-controlled host permitted for the intended use, with no subscription, trial, paid add-on, automatic overage or card commitment. Do not assume that a free development offer supports public banking.
- Check [Supabase free project eligibility](https://supabase.com/docs/guides/platform/billing-on-supabase) across organizations. If an unused free slot exists, isolate synthetic testing in an empty database. Do not repurpose the current shared integration or expose it to customers.
- Separate migration and owner credentials from the web environment. The application requires HCS_RUNTIME_DATABASE_URL on every host and rejects known privileged variable names at activation. This check does not remove privileged credentials from existing deployments. Inspect inherited variables and prior snapshots separately.
- Keep keys in bank-controlled storage. Generate a distinct master key only for a fresh environment with a documented recovery plan. Verify TLS, role grants, browser persistence and access boundaries on the isolated host.
- Validate real delivery and identity separately with approval for any charges. Require security and release review before public enrollment. Core banking partners handle live transfers and receipts. Do not add credit checks to registration.
