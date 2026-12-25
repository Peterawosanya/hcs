# Heritage board demonstration

The Vite build enables the simulation when Vercel supplies the Git ref `staging`.
Other hosted refs retain the restricted customer screens. To disable it on staging,
set the boardDemo constant in vite.config.ts to false and redeploy.
Local production-build QA uses `HCS_BOARD_DEMO=1 npm run build` followed by
`npm run preview`. A plain local build should redirect / to /login.

Open / and choose the customer app. Leave the sample number unchanged.
Login PIN is 1. Transfer PIN is 1234. Use Fill test code during signup.
The admin portal is a synthetic walkthrough. Its simulated decisions do not
update customer records. Reload to reset the simulation. Theme preference persists.

The board build blocks browser connections and form submissions through a
Content Security Policy. BytID, camera, passkeys, SMS and financial services
remain disconnected. Only use sample values. Never configure real accounts here.
