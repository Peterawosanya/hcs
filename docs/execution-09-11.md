# Heritage | Executions 09–11

29 December 2026 · Development review · No public deployment

## Evidence and recovery

The [pilot recovery tag](https://github.com/Peterawosanya/hcs/tree/pilot-tested-855dc9d) identifies commit 855dc9d5d23dfe38ffac064b89578638141daaf0. The tag and branch were verified against GitHub. It preserves source only. Pilot keys, databases and customer reports stay off GitHub. To reproduce the source in another directory run `git worktree add --detach ../heritage-pilot pilot-tested-855dc9d`. Use a separate OS user and isolated settings when reproducing a pilot. Never point it at production.

| Pilot evidence | Result and boundary |
| --- | --- |
| Email | Operator received a Resend code. The local profile recorded verified email. |
| Identity | Local status sync confirmed verified BVN and NIN for the test profile. The provider flow checked liveness and face matching for each ID. |
| Credit | Operator reported seeing their own live bureau result. A repeated request was blocked. The report was temporary. No personal details were copied into this record or staff screens. |
| Authentication | Local password sign-in was used. Automated passkey tests used a virtual authenticator. Physical-device usability still needs acceptance. |

Successful individual checks do not prove that the profile holder completed both transferable links. Do not equate onboarding approval with bank account activation, credit approval or cross-ID matching.

## Review on this PC

Use Node.js 24 and run `npm ci`, `npm --prefix backend ci` and `npm run walkthrough` from the repository root. The walkthrough uses loopback only, a separate local PGlite database under ~/.heritage-integration and generated test codes. Use synthetic data only. Never tunnel this port.

1. Open http://localhost:4193/signup and use a unique number starting 0800000 and ending in four digits, with a unique @example.test email. Enter the displayed test codes and a unique test password of at least 15 characters.
2. Signup continues directly to verification. Save a sample full name, start each simulation and complete it. Submit for staff review. Save no real IDs.
3. Sign out. Open http://localhost:4193/login as reviewer@example.test with the local-only sample password `local-reviewer-only` and the displayed SMS code. No network delivery occurs. The server role selects the staff screen. Use Customers for recent records and Security for the access log. Approve or decline only the synthetic application you created.
4. Sign back in as the sample customer. Refresh to see the outcome. Only after approval can the customer separately share a synthetic credit summary from Home for 24 hours. No credit check runs during signup. Test recovery at /recover. Browser back navigation after logout must not restore a signed-in session.

![Mobile customer review](customer-mobile.png)

![Staff review with synthetic data](staff-desktop.png)

## Implementation

- **09** uses the connected React entry in the main production build. Email and password sign-in requires an SMS code. Signup and recovery require both SMS and email. Recovery invalidates sessions and passkeys. The same dashboard layout, theme and account styling show real profile progress and unavailable financial data. Prototype screens remain available through the development and Board paths only. No pilot users are imported.
- **10** serves browser assets and Fastify on one origin. Migrations 001 and 002 use PostgreSQL. Contact fields, profile names, pending hosted links and review summaries are sealed. Status, references, timestamps, role and application events remain searchable. Session cookies and origin checks are server-side. The database, key escrow, sender infrastructure and external HTTPS termination require operator configuration.
- **11** restricts customer search, audit and onboarding decisions to staff. The queue displays the most recent 200 profiles with submitted profiles prioritized. The access log shows the last 50 events. Decisions apply once to submitted profiles only. Credit summary access additionally requires a credit permission and an unexpired summary. Only the local walkthrough creates sample summaries. Live staff access requires a separately approved borrower consent, lawful purpose, verified binding and ingestion workflow. No personal pilot report or automatic bureau lookup is used.
- Both identity checks are required for submission in this review build. Confirm this rule with the board. The dashboard does not display sample balances. The existing loan engine is unchanged. Account opening, transfers, receipts, settlement and transaction processing belong to the core banking partners.

## Acceptance and gaps

Automated tests cover recovery and session revocation, provider response mismatches, missing consent, repeated submissions, role denials, approval conflicts, and separate SMS/email delivery payloads. Browser testing used mobile customer and desktop staff views, sample credit access and customer sign-in after approval. No new live verification or credit request was submitted.

Before launch, confirm cross-ID and profile-holder binding, manual exception handling for mismatches and timeouts, staff evidence review, retention and deletion, reviewer MFA policy, application monitoring, abuse controls, real handset acceptance, and the backup restore drill. Financial controls remain unavailable. Read [deployment instructions](deployment.md) before configuring any service.