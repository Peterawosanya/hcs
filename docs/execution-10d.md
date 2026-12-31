# Execution 10D | Authentication and database review

Baseline for hosted checks is b770e46 on dev/execution-09-11. The 1 January 2027 infrastructure receipt reports migration 004 installed and the restricted URL saved. Neither a successful build nor a disabled response proves database connectivity.

## Reproducible local evidence

Run `node --test backend/test/runtime.test.mjs` from the repository root with backend dependencies installed. The test uses synthetic values, an ephemeral encryption secret and isolated PGlite. It never connects to Supabase or delivery services.

- Commit signup and profile creation. Close Fastify, export the database, close it and restore the snapshot into a new instance. Restore the restricted role and restart Fastify with the same secret.
- Read the profile with the existing session. Check encrypted contact recovery and rejection with a different key. Recover using a different password, reject the old session and password, then log in with a fresh cookie.
- Simulate both identity checks and submit. Restart again, provision a synthetic reviewer using the local fixture owner, then list and approve through the restricted application. Verify the customer sees approval and the credit review table is empty.

This covers backend sessions and committed data across local restarts. Browser cookie persistence, hosted commits, provider delivery and live customer onboarding remain separate checks.

## Hosted checkpoints

1. Verify the Vercel team, project, exact Preview commit and branch-only scope without displaying values. Keep HCS_ENABLE_PLATFORM and HCS_ENABLE_TERMII set to no. Follow [10C](execution-10c.md) for the authenticated probe and then the optional rollback test. Record only deployment IDs, status codes and pass/fail flags. Confirm both stable and original temporary deployment hosts deny access after cleanup. Distinguish platform redirects from application denials.
2. The rollback test cannot demonstrate committed hosted data. Use a separate disposable database with no customer records for a persistent run. The local reviewer privilege fixture must never be copied into a shared database. Use an individually provisioned test reviewer. Verify fresh login, session revocation, queue visibility, review and zero credit checks before any live pilot.
3. Inventory owner credentials across Preview and Production. Runtime validates the role, but credentials injected into the process remain accessible to other code. Review integration ownership and dependencies before changing shared scopes. Keep migration, maintenance and reviewer jobs out of request handling. Never reuse an owner URL for the server.
4. Confirm a backed-up server-only master key and recovery procedure before persisting any hosted data. Do not replace existing keys. Live SMS, email and BytID calls remain disabled. No public activation or production promotion is part of these checks.
