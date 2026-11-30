# Supabase Auth and role-based dashboards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Auth0 sign-in with Supabase Auth and route signed-in users to the correct protected dashboard.

**Architecture:** Use `@supabase/ssr` for cookie-backed browser/server sessions and a Next.js 16 proxy to refresh session cookies. Use Supabase Auth for email/password and Google identity; use the existing `admin_users` table as a server-only admin allow-list.

**Tech Stack:** Next.js 16.4.3 App Router, React 19, TypeScript, `@supabase/supabase-js`, `@supabase/ssr`, Bun.

## Global Constraints

- Use the existing `NEXT_PUBLIC_SANDBOX_SUPABASE_URL` and `NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY` variables for public clients.
- Keep `SANDBOX_SUPABASE_SECRET_KEY` in server-only code; never import the admin client into a client component.
- Require a confirmed Supabase Auth email and an `admin_users` allow-list match for `/admin`.
- Support email/password and Google sign-in only; do not add Facebook.
- Create admin identities in Supabase Auth; store admin role emails in `admin_users`, never passwords.
- Use `/dashboard` for regular users and `/admin` for allow-listed admins.
- Do not add a test framework. Verify behavior with the existing lint/build scripts and configured Supabase account flows.
- Supabase Google provider credentials and redirect allow-list settings are external dashboard configuration.

---

## File map

- `lib/supabase/client.ts`: browser client backed by Supabase Auth cookies.
- `lib/supabase/server.ts`: request-scoped server client with Next.js cookies.
- `lib/supabase/admin.ts`: server-only service-key client for the admin allow-list.
- `lib/auth/roles.ts`: verified server-side admin lookup shared by both dashboards.
- `proxy.ts`: refresh Supabase session cookies on requests.
- `app/masuk/page.tsx`: email/password sign-in, Google sign-in, password-reset request.
- `app/daftar/page.tsx`: email/password and Google registration.
- `app/auth/callback/route.ts`: PKCE code exchange and safe redirect.
- `app/reset-password/page.tsx`: set a new password after email recovery.
- `app/dashboard/page.tsx`: require sign-in, route admins to `/admin`, show the user account and sign-out.
- `app/admin/page.tsx`: require a confirmed user and allow-listed email before querying admin data.
- `components/common/Navbar.tsx`: remove Auth0 hook usage and link the account control to `/dashboard`.
- `package.json`, `bun.lock`: add SSR helper and remove Auth0 dependency after all imports are gone.
- `README.md`: document local Auth variables, Google provider setup, and pre-created admin provisioning.

## Interfaces

Use these shared server/client helpers throughout the implementation:

```ts
// lib/supabase/client.ts
export function createSupabaseBrowserClient(): SupabaseClient;

// lib/supabase/server.ts
export async function createSupabaseServerClient(): Promise<SupabaseClient>;

// lib/supabase/admin.ts
export function createSupabaseAdminClient(): SupabaseClient;

// lib/auth/roles.ts
export async function isAdminEmail(email: string): Promise<boolean>;
```

The server helper creates a fresh client per request. The browser helper uses `createBrowserClient`, which caches the browser client.

## Task 1: Add SSR clients and session refresh

**Files:**

- Modify: `package.json`, `bun.lock`
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/admin.ts`
- Modify: `proxy.ts`
- Modify: `lib/supabase.ts` callers, then remove `lib/supabase.ts` if no imports remain

**Interfaces:**

- Produces `createSupabaseBrowserClient`, `createSupabaseServerClient`, and `createSupabaseAdminClient` as defined above.
- The admin client keeps `auth.persistSession` disabled and uses only `SANDBOX_SUPABASE_URL` plus `SANDBOX_SUPABASE_SECRET_KEY`.

- [ ] Install `@supabase/ssr` with `bun add @supabase/ssr` and confirm only that package plus its lockfile changes.
- [ ] Create `lib/supabase/client.ts`:

```ts
import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY!
  );
}
```

- [ ] Create `lib/supabase/server.ts` using Next.js `cookies()`:

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot write cookies; proxy.ts refreshes them.
          }
        },
      },
    }
  );
}
```

- [ ] Create `lib/supabase/admin.ts` with a `server-only` import and `createClient` from `@supabase/supabase-js`; use the existing server URL/key names and `{ auth: { persistSession: false } }`.
- [ ] Replace the Auth0 call in `proxy.ts` with Supabase cookie refresh. Start with `NextResponse.next({ request })`, adapt `getAll` and `setAll`, copy refreshed cookies to the returned response, forward Supabase's `cache-control`, `expires`, and `pragma` headers, call `supabase.auth.getClaims()`, and return the latest response.
- [ ] Run `bun run lint`; expected result: exit code 0.

## Task 2: Implement email, Google, registration, and recovery flows

**Files:**

- Modify: `app/masuk/page.tsx`
- Modify: `app/daftar/page.tsx`
- Create: `app/auth/callback/route.ts`
- Create: `app/reset-password/page.tsx`

**Interfaces:**

- Browser forms call `createSupabaseBrowserClient()` and show pending/error/success state.
- Google redirects to `/auth/callback`; the callback exchanges the PKCE code and redirects only to `/dashboard` or `/reset-password`.

- [ ] In `/masuk`, replace the query-string form with controlled email/password inputs and call:

```ts
const { error } = await supabase.auth.signInWithPassword({ email, password });
if (error) setError(error.message);
else router.replace("/dashboard");
```

- [ ] Restore the Google button only. Call `signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback` } })`; display any returned error.
- [ ] Add “Lupa kata sandi?” to `/masuk`; call `resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` })` and show a neutral success message so the UI does not reveal whether an account exists.
- [ ] In `/daftar`, collect email/password, call `signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } })`, show errors, and state that confirmation email is required when the Supabase project requires it. Use the same Google OAuth callback.
- [ ] Create the callback route. Reject missing `code`; exchange with `createSupabaseServerClient().auth.exchangeCodeForSession(code)`; on error, redirect to `/masuk?error=auth`; allow only `/reset-password` as a non-default `next`; otherwise redirect to `/dashboard`.
- [ ] Create `/reset-password` with new password and confirmation fields. Require a session from the recovery callback, call `updateUser({ password })`, show errors, and send the user to `/dashboard` after success.
- [ ] Run `bun run lint`; expected result: exit code 0.

## Task 3: Protect and route the dashboards

**Files:**

- Create: `lib/auth/roles.ts`
- Create: `app/dashboard/page.tsx`
- Modify: `app/admin/page.tsx`
- Modify: `components/common/Navbar.tsx`

**Interfaces:**

- `isAdminEmail(email)` uses the service-key client on the server and returns `false` when no row matches; a database error is surfaced rather than granting access.
- Both pages call `createSupabaseServerClient().auth.getUser()`; neither trusts client-provided role data.

- [ ] Implement `isAdminEmail(email)` by querying `admin_users.email` with `email.trim().toLowerCase()` and `.maybeSingle()`; lowercase the submitted email before lookup.
- [ ] Update `/admin` to redirect unauthenticated users to `/masuk?returnTo=/admin`. Show access denied unless the Supabase user has `email_confirmed_at` and `isAdminEmail(user.email)` is true. Keep the existing admin users and notes query after the guard.
- [ ] Create `/dashboard`: redirect unauthenticated users to `/masuk?returnTo=/dashboard`; redirect allow-listed, confirmed admins to `/admin`; render the signed-in user's email and a sign-out button for regular users.
- [ ] Make dashboard sign-out call `createSupabaseBrowserClient().auth.signOut()` and then `router.replace("/masuk")` followed by `router.refresh()`.
- [ ] Remove the Auth0 `useUser` hook from `Navbar`; point its account link to `/dashboard`. Leave sign-out in the protected dashboard so unauthenticated users are sent through the same login flow.
- [ ] Run `bun run lint`; expected result: exit code 0.

## Task 4: Remove Auth0 and document Supabase setup

**Files:**

- Modify: `package.json`, `bun.lock`
- Delete: `lib/auth0.ts`
- Modify: `README.md`
- Inspect: all repository imports of `@auth0/nextjs-auth0`, `lib/auth0`, and `SANBOX_AUTH0_`

- [ ] Search the repository with `rg -n "@auth0/nextjs-auth0|lib/auth0|SANBOX_AUTH0_" --glob '!node_modules/**' --glob '!.next/**'`; expected result: no remaining app references after removal.
- [ ] Remove `@auth0/nextjs-auth0` with `bun remove @auth0/nextjs-auth0` and confirm the lockfile diff contains no unrelated package updates.
- [ ] Add README setup instructions: configure Supabase email/password; enable Google OAuth; allow `http://localhost:3000/auth/callback` and `https://kembangberseri.vercel.app/auth/callback`; create the admin identity in Supabase Auth; add the same confirmed email to `admin_users`; never add a password or service key to source control.
- [ ] Run `bun run lint` and `bun run build`; expected result: both exit code 0.

## Task 5: Verify auth flows and prepare the PR

**Files:**

- Inspect: all changed auth pages, proxy, role checks, schema, and README

- [ ] With an existing regular Supabase Auth account, sign in by email/password; verify `/dashboard` shows its email and `/admin` returns access denied.
- [ ] With the pre-created confirmed admin account, sign in by email/password; verify `/dashboard` routes to `/admin` and the existing admin data loads.
- [ ] Complete Google sign-in for a regular account and an allow-listed admin; verify the callback exchanges the code and each account reaches the expected dashboard.
- [ ] Request a password reset and complete it at `/reset-password`; verify the new password works on the next sign-in.
- [ ] Sign out and verify both protected routes return to `/masuk`.
- [ ] If a provider is not configured in Supabase, record the missing dashboard setup instead of treating an unconfigured provider as an app-code failure.
- [ ] Review `git diff --check` and `git status`; confirm `.env.local` and all secret values are untracked/unchanged.
- [ ] Commit the implementation, push `feat/supabase-auth-dashboards`, and open a pull request against `main` with the auth migration summary and any external Supabase setup still required.

## Self-review

- Spec coverage: cookie sessions and refresh (Task 1); email, Google, sign-up, callback, and reset (Task 2); user/admin routing and server-side authorization (Task 3); Auth0 removal and provider/admin setup docs (Task 4); functional flows and PR handoff (Task 5).
- Scope: one auth migration; no Facebook flow, user migration, dashboard expansion, or Vercel Preview Branch account change.
- Secret handling: no values from `.env.local` appear in the plan, code, or documentation.
