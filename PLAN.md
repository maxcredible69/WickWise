# Wickwise roadmap

Where the project stands and what comes next. Read this at the start of a session; update the status marks as work lands.
Status: `[x]` done, `[~]` in progress, `[ ]` not started. Spec lives in `PRD.md`, rules in `CLAUDE.md`.

## 0. Frontend `[x]`
Landing, auth pages, dashboard, analyze (loading and reveal), history, journal (table, drawer, edit page), calculator, billing, settings, profile, security (TOTP), welcome, admin, dark and light theme, format preferences. All on the new design; the old shadcn-like components, `ui-*` classes and lucide are removed (2026-12-15). The mock store is gone: `src/lib/store.tsx` reads everything from Supabase. The domain types in `src/lib/types.ts` mirror the tables.

## 1. Supabase foundation `[x]` (done, live)
Goal: real accounts and real data, with Row-Level-Security, replacing localStorage slice by slice.

### 1a. Set up (user does this, see "Your steps" in the chat message that created this file)
- [x] Supabase project created, keys in `.env.local` (not committed). The service-role key was pasted into the chat once: rotate it (or use a fresh project) before production.
- [x] Auth settings for the dev project (confirmation on, localhost redirects). Production: see 5b.
- [x] Supabase CLI linked to the dev project (`supabase db push` works).

### 1b. Schema and security `[x]` (`supabase/migrations/20261213000001_init.sql`, applied to the dev project; tables exist and anon access is denied)
Tables (all with `user_id uuid references auth.users on delete cascade`, RLS on):
- `profiles` (id = auth user id, name, is_admin, suspended, settings jsonb or columns, created_at). Trigger creates the row on signup.
- `subscriptions` (user_id, plan, status, stripe_customer_id, stripe_subscription_id, period_start, period_end, pending_plan). Written only by the server (Stripe webhook).
- `analyses` (id, user_id, created_at, image_path, context, pair, timeframe, verdict, confidence, entry, stop_loss, tp1, tp2, zones jsonb, reasons jsonb, invalidation, mode, model, input_tokens, output_tokens, cost_usd, one journal entry per analysis via `journal_entries.analysis_id`, no column on analyses). Written only by the analysis route.
- `journal_entries` (id, user_id, date, pair, direction, entry, stop_loss, take_profit, result, pnl, notes, analysis_id).
- Usage is computed, not stored: a view or function counting analyses per billing period and per day.
Policies: owner can select/insert/update/delete own journal rows; owner can select own analyses and subscription; admin reads aggregates through a security-definer `is_admin()` check; analyses and subscriptions are never writable from the browser.
Storage: private bucket `charts`, path `{user_id}/{analysis_id}.png`, owner-only policies.
Open decision: `language` stays English only, the mock `overlay` field is dropped.

### 1c. Auth `[~]` (code written: store uses Supabase Auth, middleware guard, /auth/callback, /reset-password, DELETE /api/account; waiting for the first real signup test)
- `@supabase/supabase-js` + `@supabase/ssr`: browser client, server client, middleware refreshing the session.
- Replace login, signup, logout, forgot and reset password, email verification, change email and password with Supabase Auth. Google sign-in and Turnstile captcha are done and tested locally (2026-12-15); see the launch checklist for the live-domain steps.
- Middleware guard for `(app)/` instead of the client guard. Admin check from `profiles.is_admin`.
- Delete account: server route with the service role, removes all data and charts.

### 1d. Data slices (one at a time, each its own commit)
1. [x] Settings and profile name (profiles table)
2. [~] Journal (journal_entries table; code done, waiting for a first test; stats stay computed in the client). Until analyses are real rows, `analysis_id` is stored only for real uuids, so journal entries from mock analyses lose the link.
3. [~] History and analyses read from the `analyses` table with signed chart URLs (code done, untested until the first real analysis)
4. [~] Subscription and usage read from `subscriptions` and `usage_counts`. Plan changes go through the Stripe routes (see phase 3).
All slices are moved and the mock store, `seed.ts`, `mock-analysis.ts` and the localStorage state are removed (2026-12-15). Dev data: `npm run seed:dev -- <email> [--clear]` adds 16 fictional trades to a dev account (analyses are never seeded).

## 2. Analysis route `[x]` (live and tested on Netlify, `src/app/api/analyze/route.ts`)
Server route, API key only on the server:
- Checks subscription status, monthly limit (Pro 100, Ultra 200) and a cooldown of one analysis per minute before every call (decision 2026-12-13: no daily cap, the monthly limit bounds the cost).
- Rejects non-chart images before counting against the limits.
- Anthropic call (Sonnet) with prompt caching and a structured result (schema-validated): verdict, confidence, levels, zones, reasons, invalidation.
- Saves the chart to Storage and the result to `analyses`, logs tokens in and out and the cost per analysis.
- A failed call can be retried and does not count against the limits.
- Decisions 2026-12-14: one take profit per analysis (no TP1/TP2), a break even level (price at which the stop can move to entry), and a minimum reward to risk of 1 : 1.5 enforced in the prompt and again in the route (below it the result is NO TRADE). Decision later the same day: a third plan, Standard, 15 analyses for $14.99 (Pro 100 for $29 is the recommended one, Ultra 200 for $49).
- Done in code: order is identity, suspended check, plan, monthly and daily limits, image checks (type, 4 MB because of the Vercel request limit), model call (always and only `claude-sonnet-5-5`: hardcoded, no env override, no fallback model; a refusal returns an error and is not counted), level sanity check (incoherent levels become NO TRADE), then save image and row. Non-charts and failures are not saved and not counted.
- Prompt caching: decided not needed (2026-12-15), the prompt stays short.
- Abuse protection (2026-12-15, code done, migration `20261215000001_analysis_attempts.sql` applied to the dev project; apply it to production before launch): every request is reserved atomically in `analysis_attempts` (per-user lock, monthly limit, cooldown, one at a time), non-charts count as an analysis, failures on our side do not count but are capped at 10 per hour, tokens and cost of every attempt are logged, confirmed email required. Optional Cloudflare Turnstile on sign up, log in, reset and resend (set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and enable captcha in Supabase Auth > Attack Protection, both together). Also set a spend limit in the Anthropic console.
- Retry: a "Try again" button in the error box for failures on our side and the cooldown (`analyze/page.tsx`).
- Ten real charts tested, quality and cost fine, prices confirmed (2026-12-15).
- Ultra "deeper analysis" mode: decided not needed (2026-12-15); the Ultra advantage stays in the pricing text.

## 3. Stripe `[x]` (test mode, tested live on Netlify: checkout, upgrade with full price and no credit, scheduled downgrade with Keep button, portal, webhook, delete account cancels the subscription)
- `src/lib/stripe.ts` (client, price map, `syncSubscription`), routes `api/stripe/{checkout,portal,change,webhook}`. The dev stand-in `/api/dev/plan` is removed.
- Checkout starts a subscription, the webhook is the only writer of plan and status, the customer portal handles card, invoices and cancellation. Upgrade is immediate (decision 2026-12-14): the new plan's full price is charged at once, no credit for the unused time of the old plan, a new billing period starts today (the usage counter restarts with it), and a confirmation with the exact amount comes first. A downgrade is a subscription schedule that starts at period end (`pending_plan`), past_due follows the invoice.
- Needs in `.env.local`: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_ULTRA`. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
- Open: configure the portal in the Stripe dashboard (cancel at period end, no plan switching there), production keys and webhook, tax and invoices, test card flows (success, declined, 3DS, upgrade, downgrade, cancel).

## 4. Admin `[x]` (built 2026-12-14, tested against the dev database)
Real user list with plan, status, usage and AI cost, overview cards (monthly revenue from the active plans, AI cost, margin, cost per analysis, users per plan), search, plan filter, sorting, paging, suspend and reactivate with a confirmation and an optional note, and an audit log of every admin action.

Security, in layers (a request has to pass all of them):
1. **Who is an admin:** `profiles.is_admin` AND the e-mail on the server-side list `ADMIN_EMAILS` AND a confirmed e-mail AND not suspended. Empty list means nobody (fail closed). Optional second factor with `ADMIN_REQUIRE_MFA=true`: TOTP is set up on `/security`; there is no link to it in the app (2026-12-15: two-factor is parked for users, more setup needed first); an admin without a second-factor session is sent there from `/admin`.
2. **Middleware** (`src/lib/supabase/middleware.ts`): signed-out visitors go to the login, everyone else who is not an admin gets a plain 404 for `/admin` and `/api/admin/*`, so the area does not confirm that it exists.
3. **Server check on every page and route** (`src/lib/admin.ts`, `getAdmin()`), independent of the middleware. The admin layout is a server component that calls `notFound()`.
4. **No admin rights in the browser:** the read-all policies for admins are gone, `admin_user_rows()` can only be called with the service role, so a stolen admin session cannot read other users through the Supabase client. All admin data goes through `/api/admin/*`.
5. **Changes** check the origin (CSRF), the id, that the target is not yourself and not an admin, and write the audit entry first: if the log cannot be written, nothing changes.
6. **Database:** `is_admin` and `suspended` can only be changed by the server or the DB owner (trigger), `admin_audit_log` is append only for everybody (update, delete and truncate are blocked by triggers).
7. **Headers:** no-store and noindex on admin pages and API, `robots.txt`, and global security headers (HSTS, nosniff, frame deny, referrer, permissions).
- Becoming an admin is only possible with the script, there is no button: `node --env-file=.env.local scripts/set-admin.mjs <email>` (`--remove` takes the right away). The e-mail must also be in `ADMIN_EMAILS` (local `.env.local` and the Netlify environment, set before the deploy).
- Rate limiting: admin routes count per admin in the database (`hit_rate_limit`, migration `20261215000002_rate_limits.sql`): 120 reads and 20 changes per minute, 429 above, fails closed.
- Suspending also bans the user at Supabase (no refresh, no new sign-in), and the middleware ends an open session at once: pages go to `/suspended`, API calls get 403.
- Test script in the repo: `npm run test:admin` (dev server running). Covers database rights, append-only log, rate limiter, who gets into the admin area, the suspended session. Not covered: actions as a real admin (CSRF, suspend rules, 429), test by hand once; TOTP in the browser is untested too.
- Open: nothing in the admin area itself; before launch set `ADMIN_REQUIRE_MFA=true` after the admins have set up TOTP.

## 5. Launch checklist `[ ]`
Code is finished (2026-12-15, nothing committed yet at the time of writing, check `git status`). What is left is testing, setup in dashboards and decisions. Done in code and not to be redone: error and empty states (404 page "No trade here.", error boundary, notice when account data cannot load, toast when a save fails, checkout error), onboarding after purchase (`/welcome`), rate limiting (analyses and admin), retry button, `favicon.ico`, mock store removed, all pages on the new design, `npm run seed:dev`, `npm run test:admin`.

### 5a. Test by hand (code exists, never exercised in a browser or as the real user)
- [ ] Real signup with e-mail confirmation (Auth `[~]` in 1c) and a full run: signup, confirm, login, logout, forgot and reset password, change e-mail and password.
- [ ] Journal, history and subscription/usage slices with a real account (add, edit, delete a trade; analysis from journal link).
- [ ] Paywall on `/analyze` (plan cards, choose plan, the chart reruns after checkout), the Billing confirm dialog, the retry button (needs an analysis that fails on our side).
- [ ] Admin as a real admin (address on `ADMIN_EMAILS` + `scripts/set-admin.mjs`): list, search, suspend and reactivate (also check the Supabase ban: the user cannot log in), CSRF, rule "not yourself, not an admin", 429 after 20 changes per minute.
- [ ] `error.tsx` (force a render error once) and `npm run seed:dev -- <email>` (ran once on 2026-12-15 against `m00144550@gmail.com`: 16 trades).
- [ ] Stripe card flows in test mode: success, declined, 3DS, upgrade, downgrade, cancel.
- [ ] Auth pages and the 404 page with a dark system theme: the white logo variant shows on the light auth pages (likely older than today, `html[data-theme="dark"]` swaps the logo). Fix by forcing the light logo inside `.wa`.

### 5b. Production setup (needs you, dashboards and keys)
- [ ] **New production Supabase project**, separate from dev. Apply all migrations in `supabase/migrations/` in order: `20261213000001_init`, `20261214000001_single_take_profit_break_even`, `20261214000002_standard_plan`, `20261214000003_admin_security`, `20261215000001_analysis_attempts`, `20261215000002_rate_limits`. Link with `supabase link --project-ref <prod>` and `supabase db push`. The dev project already has all six. Create the private storage bucket `charts` (check whether the init migration does it; in the dev project it exists).
- [ ] Supabase Auth in production: e-mail provider with confirmation, Site URL and redirect URLs (`https://<live>/**`), Attack Protection captcha (Turnstile secret), MFA toggle only if two-factor comes back. Custom SMTP plus the templates from `supabase/email-templates/`.
- [ ] **Production Stripe**: live keys, the three prices (`STRIPE_PRICE_STANDARD`, `_PRO`, `_ULTRA`; check `src/lib/stripe.ts` for the exact names), webhook endpoint `/api/stripe/webhook` with its secret, customer portal configured (cancel at period end, no plan switching), tax and invoices.
- [ ] **Hosting**: Vercel (decision in CLAUDE.md) or stay on Netlify. Set every env var: Supabase URL, publishable key, service-role key, `ANTHROPIC_API_KEY`, Stripe keys and prices, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `ADMIN_EMAILS`, optional `ADMIN_REQUIRE_MFA`. Mind the 4 MB request limit on Vercel.
- [ ] Domain, DNS and a mail provider for auth and receipts.
- [ ] Auth providers on the live domain:
  - Supabase > Authentication > URL Configuration: Site URL = live domain, add `https://<live>/**` to the Redirect URLs.
  - Cloudflare Turnstile widget: add the live hostname. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in the host environment; the secret key stays in Supabase (Attack Protection).
  - Google Cloud (project Wickwise) > Clients: add the live origin under Authorized JavaScript origins. The redirect URI stays the Supabase callback; with a separate production Supabase project add its callback URL too and enter the client ID and secret in that project.
  - Google consent screen: homepage, privacy and terms links on the live domain, add and verify the domain (Search Console), publish the app (Testing > In production). Only openid, email and profile are requested.
  - Optional later: Supabase custom domain (e.g. auth.<live>) so Google shows it instead of the supabase.co host (paid add-on).
- [ ] **Rotate every key that was pasted into a chat** (the Supabase service-role key at least) and use fresh keys in production only.
- [ ] Anthropic console: set a spend limit.
- [ ] Admin: put the admin addresses on `ADMIN_EMAILS`, run `node --env-file=.env.local scripts/set-admin.mjs <email>` against the production project. Two-factor for admins (`ADMIN_REQUIRE_MFA=true`) is optional; the flow works (tested 2026-12-15), but only turn it on after the admins have set up TOTP on `/security`, or they lock themselves out.

### 5c. Decisions and content
- [ ] Legal texts are a draft, not reviewed by a lawyer. Facts to confirm are listed at the top of `src/lib/legal.ts`: operator name and address (imprint says only "Wickwise, Zurich"), hosting provider (texts say Netlify), Supabase region (texts say EU), the "Switzerland and EU only, not the US" rule in the terms (section 3; CLAUDE.md says global), the VAT statement (terms, section 8). Also the claim on the landing FAQ that charts are not used for training.
- [ ] Two-factor for normal users is parked (2026-12-15). `/security` exists but is not linked; with `ADMIN_REQUIRE_MFA` unset it does nothing. To bring it back: (1) middleware sends users with a verified factor and an aal1 session to `/security?next=...` (not built; without it 2FA protects nothing), (2) a profile card linking to `/security`, (3) a recovery process (Supabase TOTP has no backup codes: lost phone means deleting the factor in the Supabase dashboard), (4) the privacy sentence about the authenticator secret, (5) test with Google sign-in. Or delete `/security` and the redirect in `src/lib/supabase/middleware.ts`.
- [ ] Monitoring and error tracking: deliberately not built (decision 2026-12-15, "okay so").
- [ ] Rate limiting for the other API routes is not needed for now (analyses and admin are covered).

## Where things are (2026-12-15)
- Live test site: https://wickwise-test.netlify.app (Netlify, deploys from GitHub `main`). Supabase and Stripe are still the dev project and test mode. The dev project has all six migrations.
- Local: `cd repo && npm run dev` (the app is in `repo/`, not in the folder above). Checks: `npm run lint` (tsc), `npm run test:admin` (needs the dev server).
- Next session: start with 5a (testing), then 5c (decisions), then 5b (production), in that order, because 5a may turn up fixes.

## Notes
- Landing page is final (glass layout, always dark). Do not redesign it without being asked.
- Commits are local; push only when asked. Notes in the Obsidian vault are in German, repo files in English.
