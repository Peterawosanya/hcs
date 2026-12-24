# Heritage | Execution 01 review

Run npm ci and npm run dev in project. Open /access for guided previews, /app for the customer workspace and /admin for staff. All routes are public. Keep this build isolated from production.

## Current boundaries

- Vite serves one React 18 and TypeScript SPA. src/App.tsx defines React Router routes with lazy feature pages. Admin uses Shell, customer uses CustomerFrame. Tailwind and shared UI primitives support existing screens. Customer CSS uses theme variables with a browser preference. Google fonts require network access.
- src/data/mock.ts supplies fixtures. customerDemo.ts selects the first customer, filters transactions, loans and savings, and estimates repayment using the first qualifying loan. The sample weekly series is illustrative. No lending rules changed.
- AppContext holds transient balance and toast state. Deposits, withdrawals, transfers, bill payments, savings, lending actions and staff approvals simulate outcomes. Reloading resets memory. Lists, totals and account movements can disagree. Never reconcile against these values.
- No server or database layer found in this project. Supabase SDK is declared but no source integration was found. Portal switching provides no authorization. Access previews use fixed examples, with no OTP delivery, credential creation, camera capture or identity lookup.

## Proposed shared service

Use one Node.js Fastify application with PostgreSQL migrations and typed request and response schemas. Generate a shared TypeScript client from OpenAPI. Separate customer /v1/me resources from /v1/staff resources. Resolve ownership from server sessions, check staff permissions on each operation and audit privileged access. Never trust a client-selected customer or role.

| Module | Proposed records and responsibilities |
| --- | --- |
| Access | users, role assignments, sessions, passkey public keys, expiring single-use challenges and recovery events |
| Identity | consent, provider reference, verification status and review history. Keep identity numbers and face images out of logs and browser storage |
| Banking | partner account links, balance snapshots with timestamps, transaction references and reconciliation events. Partner is authoritative for balances and settlement |
| Credit | applications, decision versions, loan terms, schedules and repayments. Characterize existing calculations with tests before migrating |
| Operations | approvals, immutable audit events, outbox and deduplicated provider callbacks |

Store money as integer minor units plus currency. Use explicit state transitions and unique idempotency keys. Record pending requests and outbox entries atomically. Reconcile ambiguous provider outcomes before retrying. Keep partner adapters disabled pending contract review. Inject secrets only into server processes.

## Delivery gates

1. Execution 02 introduces migrations, health checks, session cookies, CSRF controls, throttling, WebAuthn registration and assertion ceremonies, recovery and revocation. Test expired challenges, account isolation and staff denial. Replace preview routes only after server enforcement.
2. Execution 03 connects consent and BVN or NIN selection to a Bytid sandbox adapter. Confirm provider contracts, retention, callback validation and failure handling. Test mismatch, timeout, duplicate callbacks and manual review using synthetic fixtures.
3. Execution 04 runs contract, accessibility, mobile and desktop regression tests, including legacy theme contrast, permission boundaries and loan fixtures. Require separate approval before enabling any live provider.

Review captures are desktop.png and mobile.png. Build checks use npm run build, npm run lint and npm run typecheck.

## Approved customer UI

This section supersedes the earlier customer preview notes. Run npm run dev and open /app to inspect the synthetic customer workspace. Home, Loans, Move, Invest and Profile share navigation. Savings, accounts and activity are also linked from Home. The shared customer context keeps sample movements and repayments in memory until refresh.

In npm run build, / redirects to /login. The standalone access pages are documented in [the onboarding handoff](server/ONBOARDING.md). Customer screens that depend on account data show unavailable states. The investment calculator illustrates a target of 4% once over four calendar months before fees and taxes. It cannot accept funds. The provider, terms and product disclosures still need confirmation. The existing staff prototype remains separate at /admin and is unauthenticated. Keep this build internal.

The development planner uses estimated instalment slots for the first qualifying sample loan. No verified interest split, payoff quote or mandate exists. Reminder and schedule downloads are local files. Repeat shortcuts are illustrative. Replace fixture narration matching with verified recipient IDs before any banking integration.

Review captures are mobile.png, desktop.png, loans.png and invest.png. Calendar now appears inline in Loans.

