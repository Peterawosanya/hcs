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

No HTTP handlers, persistence, secrets, provider requests, real credentials, camera integration or enrollment are included. Test end-to-end in the provider sandbox with synthetic identifiers only. Confirm the partner's BVN and NIN requirements, recovery factors, consent copy and face-check fallback before release.
