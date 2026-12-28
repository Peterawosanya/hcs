# Heritage private identity pilot

Use only on a trusted single-user PC. The server listens on loopback. Anyone with access to this PC can register a pilot profile and initiate paid checks while the server is running. Stop it with Ctrl+C after testing. Do not tunnel or deploy it.

1. Save BYTID_LIVE_KEY in .heritage-bytid.env in your Windows home directory, outside Git. This is a plain-text file. Restrict access to your Windows user. Never use a VITE_ variable or share the file.
2. Run `npm run pilot:live` in the project directory. Startup authenticates via GET /balance and discards wallet data. The ordinary pilot on 4191 and the board app do not load this file.
3. On the same PC open http://localhost:4192, choose Create an email profile and use a unique password of at least 15 characters, then sign in. Alternatively create and use a new passkey. The live pilot has its own local database.
4. Choose BVN or NIN within five minutes of sign-in. Read the notice and authorize the paid check only for yourself. BytID charges can apply to failed lookups too. Scan the code privately on your phone. The link can be used by whoever holds it. Never share it or record the screen.
5. Complete the ID and camera steps with BytID. Click Refresh status in Heritage. Only a matching live request with verified ID, passed liveness and matched face is accepted. BVN and NIN have separate checks on the same profile. Each requires consent and may incur charges. The pilot does not cross-match the two identities.
6. If interrupted, sign back in and refresh. Links are held only in server memory and cannot be recovered after restart. Check the BytID dashboard for ambiguous creation errors before considering another request. Only use the latest link for each ID type.
7. Delete the local profile and remove its passkey separately after testing. Deleting a profile does not cancel a hosted link or erase provider records. Stop the server. Remove the key file when no longer needed.

The local database under ~/.heritage-identity-pilot stores passkey registration, consent timestamp, request identifiers, method and status. Heritage does not persist ID numbers, registry images or face video. Hosted links are transferable. Results describe the person completing the link and cannot independently bind them to a passkey holder. No bank account, contact verification, funds transfer or public onboarding is enabled.

Provider reference [BytID API](https://www.bytid.com/docs).

Email verification is independent of BytID. For a real inbox test use the address registered with Resend. Create a sending-only key and run `.\backend\setup-mail.ps1` from PowerShell in the project directory. This saves the key in plain text in ~/.heritage-mail.env outside Git. Restrict access and delete it when done. Refresh, enter the same email, request a code and enter it within five minutes. No public sender domain or password recovery is configured.

Email profiles store a keyed email digest, salted password hash and verification status. Keep the corresponding local secret file in your home directory private. Losing it prevents password login. Password and passkey profiles are separate.
