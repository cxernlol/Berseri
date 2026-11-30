# Supabase Auth and role-based dashboards

## Goal

Replace the current Auth0 sign-in integration with Supabase Auth. Support email and password plus Google sign-in, direct allow-listed admin accounts, and distinct user and admin destinations.

## Current context

- The app already has Supabase database clients and a `supabase/schema.sql` file with an `admin_users` table.
- The current login and registration pages send users to Auth0. There are no existing Auth0 accounts to migrate.
- The admin route checks the Auth0 session and looks up a verified email in `admin_users`.
- The desired routes are `/dashboard` for regular users and `/admin` for allow-listed admins.
- Admin credentials are created in Supabase Auth. The `admin_users` table only grants the admin role; it must not store passwords.

## Design

### Supabase clients and sessions

Use `@supabase/ssr` with the existing Supabase URL and publishable key to create browser and server clients. Store user sessions in cookies. Update `proxy.ts` to refresh those sessions for Next.js 16. Keep the service key in a server-only client for the existing admin allow-list check; never expose it to client components.

Protect `/dashboard` and `/admin` in their server components by verifying the Supabase Auth user. The admin route also requires a confirmed email and an exact match in `admin_users`. The user dashboard redirects allow-listed admins to `/admin` and shows regular signed-in users their account email and a sign-out action.

### Sign-in and registration

Use one `/masuk` page for email/password and Google OAuth. Use `/daftar` for email sign-up and Google sign-up. Supabase handles credential storage and email confirmation. Add the OAuth callback route to exchange the PKCE code and route users through `/dashboard` for role selection. Add password reset request and completion flows.

Do not add a Facebook option. Admins use the same sign-in page as users; the admin account is pre-created in Supabase Auth and its email is listed in `admin_users`, so admin registration is unnecessary.

### Error handling

Show a clear form error when sign-in, sign-up, Google OAuth, or password reset fails. Keep unauthenticated dashboard requests on the login flow with a same-site return path. A signed-in non-admin who opens `/admin` sees an access-denied state.

### Provider setup

Google OAuth must be enabled in the Supabase project and configured with the local and production callback URLs. Email/password sign-up must follow the Supabase project's email confirmation setting. These provider settings are external to the repository and will be documented for deployment; they are not changed by the code PR.

## Files expected to change

- `package.json` and lockfile: add `@supabase/ssr` and remove Auth0 SDK if no references remain.
- `lib/supabase.ts` or small client/server modules: browser, server, and server-only admin clients.
- `proxy.ts`: refresh Supabase Auth cookie sessions.
- `app/masuk/page.tsx`, `app/daftar/page.tsx`: Supabase email/password and Google flows.
- `app/auth/callback/route.ts` and password reset routes: OAuth code exchange and recovery.
- `app/dashboard/page.tsx`, `app/admin/page.tsx`: server-side session and role routing.
- `components/common/Navbar.tsx`: replace Auth0 state and expose the dashboard/sign-out actions.
- `README.md`: document the Supabase Auth provider setup and admin provisioning steps.

## Verification

- Run the existing lint and production build checks.
- With the configured Supabase project, check email sign-in, email registration, Google OAuth callback, password reset, sign-out, user dashboard access, admin dashboard access, and denial for a non-admin.
- Do not add a new test framework for this change.

## Out of scope

- Migrating Auth0 accounts or passwords.
- Adding Facebook sign-in.
- Building new dashboard features beyond account identity and the existing admin users/notes view.
- Fixing the separate Vercel Marketplace Supabase Preview Branch provisioning error. That resource is configured outside the repository and requires disabling preview-branch provisioning or upgrading the Supabase plan.
