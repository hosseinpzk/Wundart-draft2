# Wundart redesign

## Run against the existing Wundart API

With Node 20+ and the original NestJS server running on port 3001, run **npm start** in this directory. Open http://127.0.0.1:4173/ and sign in with a test account. The local runner has no package dependencies. It serves the redesigned pages and proxies /api to the backend. It does not start NestJS or seed a database.

PowerShell example for an alternate local backend and PayPal sandbox

```powershell
$env:API_ORIGIN = "http://127.0.0.1:3001"
$env:PAYPAL_CLIENT_ID = "sandbox-public-client-id"
npm start
```

Use a test database, a mail sink and a sandbox merchant on the backend. Creating accounts, sending newsletters and approving payments reach the configured services. Keep database credentials, storage credentials, access tokens and PayPal secrets out of the web root and this repository.

## Deployment

- Static hosting with the checked-in js/config.js keeps the standalone sample site. API mode never switches to demo writes after an error.
- For staging, serve js/config.js with `window.wundartConfig = {api:'/api',paypalClientId:'YOUR_PUBLIC_CLIENT_ID'};`. Reverse proxy /api/* to the existing backend, stripping /api. Retain the query string, Authorization, cookies and multipart bodies. Serve the HTML pages from the root. The local runner is intended for loopback development.
- Set backend CLIENT_URL and cookie settings for that host. Redirect /auth/password-reset/:token to /login.html?reset=:token. The local server handles that redirect. Route validation links to the backend.
- The API must enforce roles, ownership, subscription eligibility, payment amounts, inventory and capture. Client-side checks are for navigation and form feedback. No changes to backend authorization, database schema, mail jobs, marketing feeds or scheduled tasks ship here.
- Use account.html for role-specific menus and admin.html for ADMIN. The profile overview links to administration for authorized users. Existing public URLs remain in use. Available exhibitions are under account.html#exhibitions.
- The language menu loads frontend translations for mapped navigation, homepage and about keys. Administrators can Alt-click those labels to edit. Unmapped redesign copy stays in English. Cookie choices are stored locally. No analytics or marketing scripts are installed.
- Journal editing uses the blogs API with localized plain text, tags and cover. Verify the article format and read permissions against staging. The original form did not implement publishing. Mail preview uses the backend template builder. A standalone test-email endpoint was not present. Verify newsletter filtering against the deployed template schema before any mailing.
- For uploads, confirm the backend generates GRID media and signed downloads. Creating a work, attaching its media and saving evaluations are multi-request operations. Check saved records before retrying after partial failure. Deleting a subscription record does not confirm cancellation of recurring billing.

## Verification

Run `npm test` for the proxy, script compilation, navigation, access checks, listings, cart, payment callbacks, evaluations and messaging. These tests use mock responses and small DOM doubles. Optional browser smoke tests use Python, Playwright and Chromium. Run `python tests/browser_smoke.py` from this directory after installing those tools. Set CHROMIUM_PATH for a locally installed executable. The smoke tests intercept requests and do not send mail or take payments.

Before deployment, verify real sign-in and recovery, each role, gallery affiliation, artwork uploads and moderation, report download, exhibition access, messaging, translations, shipping quotes, sandbox purchase and subscription capture. Compare the resulting records with the original client.
