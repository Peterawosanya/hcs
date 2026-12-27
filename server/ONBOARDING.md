# Local BytID onboarding sandbox

Run npm run bytid:onboarding with Node 24 and the ignored .env.bytid.local file. Use http://127.0.0.1:4180/signup or /verify. Only this separate build connects to the local sandbox. The standalone 4179 test page must be restarted after adapter changes. Staging remains simulated.

Choose a synthetic BVN or NIN and consent. Simulated outcomes use BytID sandbox calls. Hosted mode requests separate consent before handing off to the camera page. Keep the initial tab open while the server polls. The hosted URL is a private capability. Never paste it into a public QR generator. Closing or refreshing the page loses polling state. Stop waiting only stops local polling. Pending attempts expire after 30 minutes.

Open /admin/verifications on the same server. The local staff code rotates on startup. In Windows PowerShell run Get-Content -Raw (Join-Path $env:TEMP hcs-verification-staff.local) | Set-Clipboard, then paste into the staff field. Lock the queue after reviewing. The in-memory list expires after an hour or restart. Only the sandbox queue has this access control. It cannot approve accounts or replace staff authentication.

No real identifiers, account activation or financial operations. Phone verification and PIN setup are illustrative. The hosted camera requires separate manual testing with an authorized tester. Run node --test server/*.test.mjs for offline tests.

# Heritage customer access

The standalone screens live at /login, /signup, /recover and /verify. /access and /app/access remain compatible with earlier links. Production starts at /login. npm run dev uses masked examples, with no authentication, SMS, identity submission or camera access. The browser state has no authorization value. Existing /app and /admin routes still need server enforcement before deployment.

## Server handoff

The Node module bytid.mjs is isolated from the browser bundle. Run node --test server/bytid.test.mjs from the project root. Tests inject a fake transport and never use a provider key. The implementation follows the [Bytid API reference](https://www.bytid.com/docs). Hosted verification origin and response fields must be confirmed in the partner sandbox.

1. Implement Fastify pre-authentication sessions, phone ownership verification, PIN enrollment, login throttling, recovery checks and revocation. Bind passkey challenges to a session and verify assertions on the server. A face match during onboarding does not authorize a subsequent login.
2. After phone confirmation, POST /v1/onboarding/identity should validate the selected method, identifier and consent. Record consent text version and timestamp. Create an opaque random reference bound to the onboarding session. Keep identifiers out of URLs, browser storage, analytics and request logs. Agree retention and deletion rules before collecting data.
3. Instantiate createSandbox with a server-side test key. Never use a VITE_ variable. Call begin with method bvn or nin, reference and consent. Persist the returned id against the attempt. Give only the hosted launch URL to the same user. Treat that URL as sensitive. No redirect is requested. Use authenticated status polling on return.
4. The status handler loads the stored attempt by session and ownership. Call finish with those same fields, id and the synthetic 11-digit number. Poll with backoff while pending. Serialize completion per attempt, persist terminal outcomes, and reconcile duplicate or uncertain results by the same reference before retrying. Do not trust callback parameters.
5. Only a passed, usable liveness session followed by a verified identity and matched face produces matched. Map failed, expired, not_found, mismatch and review to separate support or retry states. A match alone does not approve an account. Apply partner policy, name and DOB checks and any required additional identity checks before activation.

## Outstanding

No production HTTP handlers, persistence, secrets, production provider requests, real credentials, native camera integration or enrollment are included. Test end-to-end in the provider sandbox with synthetic identifiers only. Confirm the partner's BVN and NIN requirements, recovery factors, consent copy and face-check fallback before release.

## Run the local BytID sandbox

Use Node 24. From the HCS repo root, create `.env.bytid.local` (ignored by Git)
and add `BYTID_SANDBOX_KEY=uvk_test_...` with your own sandbox key. Run
`npm run bytid:sandbox`, then open <http://127.0.0.1:4179/>. The local page runs
documented BVN/NIN fixtures and exercises BytID's sandbox liveness simulation
before face match, without asking for an identity number or using a camera.
Results are status-only and are not stored.

The server listens on loopback and is separate from the Vite app and Vercel
board demo. This developer page is independent of the integrated registration server on port 4180. Credit history remains separate.
