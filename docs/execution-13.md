# Execution 13 | AZMI operator review

Review dev/execution-13-functional-pilot only. No deployment or external test is authorized by this handoff. Keep the existing Render synthetic service, its database and the Vercel board demo unchanged. Never repoint their branches. The new branch disables Vercel Git deployments and its Vercel gateway fails closed.

## Setup after separate approval

1. Use a new protected, free test service with automatic deployment off, a separate empty database, and no inherited secrets. Stop if payment, a trial, real personal information or broader access is required. Verify TLS termination, Host preservation, sanitized forwarding headers, no direct origin access, and a TCP health check. All application paths require HTTPS and individual HTTP Basic credentials.
2. As an isolated database operator apply backend/migrations/001.sql, 002.sql, 003.sql, 004-runtime.sql, pilot-only.sql and functional-only.sql in that order on the new database only. The last step renames the empty pilot marker and issues a new UUID. Never run it on the working pilot. Provision hcs_runtime privately without additional grants. No owner URI, service-role key or shared environment group belongs on the host.
3. Node 24+, repository root. Build with `npm ci && npm ci --prefix backend --omit=dev && npm run build:platform`. Start with `node backend/private-pilot.mjs`. The repository includes server/bytid.mjs. For a portable release run `npm run package:customer` then install production backend dependencies inside the generated directory.
4. Required settings
   - HCS_PRIVATE_PILOT set to sandbox. The existing synthetic mode has its own database marker and uses no network. Live mode is rejected by the private entry.
   - HCS_ENABLE_PLATFORM and HCS_ENABLE_TERMII both set to no.
   - HCS_ORIGIN exact HTTPS origin without trailing slash. PORT supplied by host. PG_CA only if needed for certificate trust.
   - HCS_RUNTIME_DATABASE_URL restricted TLS connection, HCS_PILOT_DATABASE_ID final marker UUID, HCS_MASTER_KEY independent random 32-byte lowercase hex secret backed up privately.
   - HCS_PILOT_USERS private JSON object mapping each four-digit invitation ID to its own random 32-byte lowercase hex password. Use separate browser profiles, never reuse identifiers, and remove access after testing.
   - BYTID_SANDBOX_KEY test credential only. HCS_SANDBOX_BVN and HCS_SANDBOX_NIN must be BytID-approved 11-digit synthetic fixtures. Never use customer numbers. These are server-assigned and must stay fixed during pending attempts.
5. Keep delivery offline. Codes are displayed only behind the invitation gate. The separately tested approvedTestDelivery adapter requires a trusted invitation ID, fixed server-side HCS_OTP_TEST_DESTINATIONS mapping to phone/email pairs, an explicit transport, HCS_SMS_PROVIDER, HCS_ENABLE_TERMII, TERMII_BASE_URL, TERMII_API_KEY, TERMII_SENDER_ID, RESEND_API_KEY and HCS_FROM_EMAIL. Do not set delivery credentials or the destination map on this pilot. The adapter is intentionally disconnected. Connecting it requires separate approval, removal of test-code display and a delivery review.

## Acceptance after explicit hosted and sandbox approval

- Confirm revision, isolated marker, runtime role, closed public access, no real delivery credentials and no privileged environment variables. Anonymous requests must receive 401, invalid origin or protocol 403. Invalid configuration must prevent startup. Never record Basic headers, tokens, identity numbers, full URLs, QR codes or passwords.
- Admit one reviewer invitation first. After registration verify its exact synthetic UUID in the isolated audit log and have the database operator assign only that account reviewer with credit_access false. No runtime role escalation. Add separate customer invitations.
- Test signup, login, recovery, old session rejection, restart and profile persistence. Confirm customer denial from staff routes and rejection of another invitation's cookie.
- After consent, correlate the BytID sandbox lookup reference R, liveness R-face, returned session UUID and match R-match with the stored attempt. Open only the approved sandbox experience, using provider-approved synthetic methods. Stop if asked for real biometrics or a charge. Refresh pending status without posting browser-supplied outcomes. Both checks must verify before submission. Verify reviewer decision and customer-visible status after restart.
- Use separate fresh attempts for negative provider scenarios. Confirm mismatches, expired sessions, wrong references or uncertain outcomes cannot authorize submission or approval. Check the audit subject against the original reference, terminal URL removal, duplicate refresh denial and zero credit records. Never replay a real match to force a different outcome. Offline tests compare opposite responses on one fixed reference and session using a mock transport only.
- The app limits pending links to 15 minutes. Investigate interrupted starting/checking states and review results manually before retrying. No automatic provider retries. Stop on ambiguous evidence. Do not enable live identity, financial operations, credit or public signup.
