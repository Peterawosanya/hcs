# Heritage | Board walkthrough

Use the local account build on the presentation laptop. Keep the existing public staging link available for the simulated banking screens.

## Before the meeting

From the repository root, install once with Node.js 24 or newer.

```powershell
npm ci
npm ci --prefix backend
npm run board:account
```

Open [local registration](http://localhost:4190/signup). Use localhost exactly. The API only accepts this browser origin. Restart the command if the computer has restarted. Keep the terminal open. The local walkthrough needs the internet for BytID. The presentation can continue with registration and sign-in if the sandbox is unavailable.

The optional ignored .env.bytid.local file accepts BYTID_SANDBOX_KEY only. A live key will prevent startup. Never show the file, the terminal environment, a real PIN or a customer record during a presentation.

## Three-minute presentation

1. **Register a test profile.** Use the prefilled contacts. For a second profile change the last four digits of 08000000123 and use another address ending in @example.test. Use only a made-up PIN.
2. **Confirm both contacts.** Request codes, then enter the two local test codes shown. They expire after five minutes. Choose six digits and confirm. No SMS or email leaves the test environment.
3. **Run an identity check.** Select BVN or NIN, acknowledge the synthetic check and press Check with BytID. The backend calls the provider sandbox, simulates liveness and records the result against this test profile. Show the timestamp and matched status. No actual identity was verified.
4. **Show security.** Add a passkey on a supported test device if desired. Sign out and sign in using the phone number, test PIN and fresh SMS code, or the passkey. Show the prior check after signing back in. Use two browser profiles to demonstrate revoking a second session.
5. **Show recovery only at the end.** Forgot PIN requires both contact codes and a new PIN. Reset invalidates all prior sessions and removes enrolled passkeys from the server. Sign in again and re-enroll if needed.

## What to tell the Board

Heritage has working account registration, dual contact challenges, session controls and a BytID sandbox integration. The sign-in flow and database operate locally. The codes are test values, and the face match uses provider simulation. The core banking partners will implement actual sending and receiving of funds, core accounts and settlement. No bank account is opened by this presentation.

The separate npm run bytid:onboarding walkthrough on 4180 includes the hosted camera handoff and a temporary staff queue. It has a separate data store. Activity on 4190 does not appear there. Do not mix the two demonstrations. The original staging board demo remains synthetic and makes no provider calls.
