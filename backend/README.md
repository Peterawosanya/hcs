# Heritage account service

See [the connected deployment runbook](../docs/deployment.md) and [the acceptance record](../docs/execution-09-11.md).

## Deployment split

Keep a single Git repository. The frontend and backend have independent package manifests and builds. They are separate trust boundaries. No server secret belongs in React, Vite variables or a static hosting dashboard.

| Service | Root | Install | Build | Start / output |
| --- | --- | --- | --- | --- |
| Public Board preview | repository root | npm ci | npm run build on staging | dist |
| Account web app | repository root | npm ci | npm run build:platform | platform.local served by Fastify |
| Node 24 API | backend | npm ci --omit=dev | none | npm start |
| Database | Private managed PostgreSQL | separate migration credentials | npm run migrate in backend | private TLS endpoint |

Use the combined Fastify deployment by default. Do not change the staging project. The API starts a long-running Node server on PORT (default 3000). Serve the account UI and API under one external HTTPS origin. Route /api/* to the Node process with the path unchanged BEFORE the SPA catch-all. The repository vercel.json currently only supports the static preview. For a separate Vercel account project the equivalent rewrite order is as follows, with your actual API origin substituted.

```json
{"rewrites":[
  {"source":"/api/:path*","destination":"https://api.example.invalid/api/:path*"},
  {"source":"/(.*)","destination":"/index.html"}
]}
```

A reverse proxy must preserve the browser Origin and Set-Cookie headers, disable API caching and enforce public TLS. Restrict direct API ingress to the gateway. Configure request limits per client at the edge. The app deliberately ignores untrusted forwarding headers. With a shared proxy, tune the process-level limiter and configure validated proxy hops before scaling. Set the final login domain before passkey enrollment. Use GET /api/health for readiness. Never run board.mjs or the sandbox service on a public host.

## Server-only settings

- HCS_ORIGIN is the exact public HTTPS frontend origin without a trailing slash.
- DATABASE_URL is the PostgreSQL connection URI with no SSL query overrides. Certificate validation stays enabled. PG_CA can contain the provider CA in PEM form.
- HCS_MASTER_KEY is 32 random bytes encoded as 64 hex characters. Generate it in the server secret manager. Keep a versioned recovery copy outside the database. Losing it renders records unreadable. Rotation requires re-encryption and rebuilding lookup indexes with an explicit migration.
- OTP_RELAY_URL and OTP_RELAY_TOKEN identify a trusted HTTPS delivery service. It accepts bearer-authorized JSON with kind, phone and sms. Without a configured Resend sender it also handles email and mail for signup and recovery. A successful 2xx means accepted for delivery. Disable payload logging, set expiry and verify delivery in staging. No provider contract has been configured or verified.
- PORT is supplied by the host. HCS_ENABLE_PLATFORM must be yes for a reviewed environment. BYTID_LIVE_KEY enables hosted verification. Do not reuse the Board database, generated secret or contacts.

## Data and controls

Apply migrations with a dedicated migration role before starting. The runtime role needs CRUD on operational tables, SELECT and INSERT on audit, and sequence usage. Deny audit updates and deletes to the runtime role. Schedule npm run maintenance every five minutes. Review operational retention requirements separately. Expired challenges and sessions cannot be used even if maintenance is delayed.

Contacts and challenge details are encrypted. Phone and email lookup keys are keyed digests, Passwords and legacy PINs use a slow salted hash with a separate keyed input. Cookies are HTTP-only and same-site strict, secure in production. Idle expiry is 20 minutes, maximum session length eight hours. Codes expire in five minutes and allow five attempts. Sign-in requires email, password and SMS code or verified passkey. Recovery requires both codes and revokes sessions and passkeys. High-risk account recovery policy needs partner review.

New profiles receive customer permissions only. A restricted operator may grant reviewer access through a controlled database change after approving staff identity. Revoke active sessions during any role change. GET /api/staff/audit checks the server-side role and returns the last 50 security events. Reviewers can decide submitted onboarding cases once. Viewing authorized credit summaries requires credit_access. This is separate from the prototype admin portal and its sandbox queue.

## Production acceptance

- Provision a separate database for each environment. Enable encryption at rest, restricted network access, encrypted automated backups and point-in-time recovery. Restore to a new isolated instance and test login and record decryption with the matching secret version before cutover. Record recovery time and retention with operations.
- Test migrations and server queries on the actual PostgreSQL host. Run npm test inside backend for embedded PostgreSQL tests. Run node --test server/*.test.mjs in the repository root for BytID tests.
- Confirm TLS, public origin, gateway forwarding, code delivery, revocation, physical-device passkeys, staff provisioning, monitoring, data retention and incident handling. Require independent security review and recovery abuse tests before public use.
- Bank account opening, credit decisions and money movement remain separate integrations. BytID sandbox matches do not authorize banking access.

## Local presentation

Follow ../BOARD-ACCOUNT.md. The embedded PostgreSQL data directory and test-only secret are under the current user's .heritage-board folder. The local server binds to 127.0.0.1 and refuses production mode. Test codes are visible locally. Anyone with local access could recover a test profile. Never use real data.