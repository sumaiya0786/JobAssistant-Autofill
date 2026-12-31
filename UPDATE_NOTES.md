# JobAssist — performance and reliability update (1.1)

This is the original React + Express + MongoDB + Chrome MV3 project, not a replacement
dashboard. The existing dark navy/teal dashboard, cards, routes, profile, tracker,
resume management and AI integration are preserved. The login/register screen was
restyled to match the dashboard.

## What changed

- Lazy-loaded protected routes and removed unnecessary external visual-edit/session
  recording scripts and a full-screen decorative grain filter.
- Dashboard loads three independent requests rather than four; application analytics
  are calculated from its application list. Short-lived in-memory read caching and
  in-flight request deduplication avoid repeated loads, with invalidation on writes
  and sign-out. Expired tokens are distinguished from temporary connection errors.
- Search and Ctrl/Cmd+K now open filtered tracked applications. Dashboard chart
  distributions reflect the actual scored records instead of fixed proportions.
- Sidebar navigation scrolls correctly; mobile menu added; the nonfunctional
  Upgrade card now links to the existing Chrome extension guide.
- Fixed comma-separated profile editing and added recoverable loading errors,
  operation locks, optimistic status updates, and direct resume list updates.
- Backend context lookups run concurrently, exclude resume binary data when it is
  not needed, and use compound indexes for common per-user sorting queries.
  A bounded, user-scoped, five-minute exact-input analysis cache avoids repeating
  equivalent AI analysis. Model/provider settings remain unchanged.
- Extension fills confident local fields immediately, uses bounded backend fallback
  only for unresolved labels, does not overwrite existing values or autofill
  login/password forms or sensitive questions, and never submits applications.
  Lazy, debounced scanning reduces work on dynamic pages. Added an explicit
  Autofill current tab action and repaired production dashboard quick links.
- The website now includes the updated extension ZIP. Load the extracted folder in
  Chrome developer mode; current extension permissions are preserved.

## Run on your computer (PowerShell / VS Code)

Retain your existing environment files privately. The supplied archive has no
real environment files or API keys. Keep backend .env in server/, and keep
the existing frontend REACT_APP_BACKEND_URL configuration pointing to your backend.

In terminal 1:

    cd server
    npm ci
    npm start

In a separate terminal from the project root:

    cd frontend
    npm ci --legacy-peer-deps
    npm start

Frontend builds with npm run build; run the regression tests at the project root
after installing both dependency sets:

    node --test tests/autofill.test.cjs tests/backend.test.cjs

The source package was built successfully and all five local automated tests passed.
The Gemini test uses the mock provider; no live MongoDB or paid AI credentials were
used. Full browser/Chrome extension installation, actual employer forms, and
production deployment still need verification. Custom widgets, cross-origin iframes,
and unsupported controls can require manual entry.

## Existing Render deployment

Update the existing Git repository connected to Render rather than creating a new
application or changing its database. Keep the existing backend and frontend
environment variables in Render; do not commit .env to Git. Deploy the server
and frontend from the updated commit using their existing service settings. The
frontend build must retain REACT_APP_BACKEND_URL and SPA history routing; the
backend accepts Render's PORT or NODE_PORT. The upgraded extension is available as
frontend/public/job-assistant-extension.zip, which is intentionally included in
source control as a release artifact. If modifying the extension later, repackage
its contents (manifest.json at ZIP root) before building the frontend.

Actual speed on Render also depends on plan, region, database, and AI response
latency; no production performance measurement was made.

## Optional Google sign-in

Google sign-in is disabled unless configured. Create a Web application OAuth
client in Google Cloud, adding the actual frontend origin (including your
Render frontend URL) as an authorized JavaScript origin. Set the same OAuth
client ID, not the Gemini key, as `GOOGLE_CLIENT_ID` on the backend and
`REACT_APP_GOOGLE_CLIENT_ID` on the frontend. Rebuild both services.
No Google client secret is required for the Google Identity Services ID-token
popup flow. The server verifies the signed ID token and audience. Existing
accounts can connect their Google identity only by confirming their original
JobAssist password. Google sign-in has not been tested with a real OAuth client.
