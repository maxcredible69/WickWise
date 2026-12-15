# Wickwise roadmap

Where the project stands and what comes next. Read this at the start of a session; update the status marks as work lands.
Status: `[x]` done, `[~]` in progress, `[ ]` not started. Spec lives in `PRD.md`, rules in `CLAUDE.md`.

## 0. Frontend with mock data `[x]`
Landing, auth pages, dashboard, analyze (loading and reveal), history, journal (table, drawer, edit page), calculator, billing, settings, profile, admin, dark and light theme, format preferences. Everything runs on the localStorage mock store (`src/lib/store.tsx`, `mock-analysis.ts`, `seed.ts`). The domain types in `src/lib/types.ts` mirror the planned tables.

## 1. Supabase foundation `[x]` (done, live)
Goal: real accounts and real data, with Row-Level-Security, replacing localStorage slice by slice.

### 1a. Set up (user does this, see "Your steps" in the chat message that created this file)
- [x] Supabase project created, keys in `.env.local` (not committed). The service-role key was pasted into the chat once: rotate it (or use a fresh project) before production.
- [ ] Auth settings: email provider with confirmation, redirect URLs for localhost, later the real domain.
- [ ] Supabase CLI linked (optional but recommended) or SQL pasted into the SQL editor.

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
Keep the `useStore()` shape where it helps, so pages change little. Remove the mock store only when the last slice is moved. Add a seed script for dev data.

## 2. Analysis route `[x]` (live and tested on Netlify, `src/app/api/analyze/route.ts`)
Server route, API key only on the server:
- Checks subscription status, monthly limit (Pro 100, Ultra 200) and a cooldown of one analysis per minute before every call (decision 2026-12-13: no daily cap, the monthly limit bounds the cost).
- Rejects non-chart images before counting against the limits.
- Anthropic call (Sonnet) with prompt caching and a structured result (schema-validated): verdict, confidence, levels, zones, reasons, invalidation.
- Saves the chart to Storage and the result to `analyses`, logs tokens in and out and the cost per analysis.
- A failed call can be retried and does not count against the limits.
- Decisions 2026-12-14: one take profit per analysis (no TP1/TP2), a break even level (price at which the stop can move to entry), and a minimum reward to risk of 1 : 1.5 enforced in the prompt and again in the route (below it the result is NO TRADE). Decision later the same day: a third plan, Standard, 15 analyses for $14.99 (Pro 100 for $29 is the recommended one, Ultra 200 for $49).
- Done in code: order is identity, suspended check, plan, monthly and daily limits, image checks (type, 4 MB because of the Vercel request limit), model call (always and only `claude-sonnet-5-5`: hardcoded, no env override, no fallback model; a refusal returns an error and is not counted), level sanity check (incoherent levels become NO TRADE), then save image and row. Non-charts and failures are not saved and not counted.
- Not cached yet: the system prompt is shorter than the minimum cacheable size, so `cache_control` has no effect until it grows.
- Abuse protection (2026-12-15, code done, migration `20261215000001_analysis_attempts.sql` must be applied to Supabase before deploying): every request is reserved atomically in `analysis_attempts` (per-user lock, monthly limit, cooldown, one at a time), non-charts count as an analysis, failures on our side do not count but are capped at 10 per hour, tokens and cost of every attempt are logged, confirmed email required. Optional Cloudflare Turnstile on sign up, log in, reset and resend (set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and enable captcha in Supabase Auth > Attack Protection, both together). Also set a spend limit in the Anthropic console.
- Open: a retry button in the UI.
- Test with about ten real charts, review quality and real cost per analysis (`select avg(cost_usd) from analyses`), then check the prices (29 and 49 USD) against it.
- Ultra "deeper analysis" mode (optimized prompt) is built here; until then the Ultra advantage is only in the pricing text.

## 3. Stripe `[x]` (test mode, tested live on Netlify: checkout, upgrade with full price and no credit, scheduled downgrade with Keep button, portal, webhook, delete account cancels the subscription)
- `src/lib/stripe.ts` (client, price map, `syncSubscription`), routes `api/stripe/{checkout,portal,change,webhook}`. The dev stand-in `/api/dev/plan` is removed.
- Checkout starts a subscription, the webhook is the only writer of plan and status, the customer portal handles card, invoices and cancellation. Upgrade is immediate (decision 2026-12-14): the new plan's full price is charged at once, no credit for the unused time of the old plan, a new billing period starts today (the usage counter restarts with it), and a confirmation with the exact amount comes first. A downgrade is a subscription schedule that starts at period end (`pending_plan`), past_due follows the invoice.
- Needs in `.env.local`: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_ULTRA`. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
- Open: configure the portal in the Stripe dashboard (cancel at period end, no plan switching there), production keys and webhook, tax and invoices, test card flows (success, declined, 3DS, upgrade, downgrade, cancel).

## 4. Admin `[x]` (built 2026-12-14, tested against the dev database)
Real user list with plan, status, usage and AI cost, overview cards (monthly revenue from the active plans, AI cost, margin, cost per analysis, users per plan), search, plan filter, sorting, paging, suspend and reactivate with a confirmation and an optional note, and an audit log of every admin action.

Security, in layers (a request has to pass all of them):
1. **Who is an admin:** `profiles.is_admin` AND the e-mail on the server-side list `ADMIN_EMAILS` AND a confirmed e-mail AND not suspended. Empty list means nobody (fail closed). Optional second factor with `ADMIN_REQUIRE_MFA=true` (needs TOTP set up for the account first, not built yet).
2. **Middleware** (`src/lib/supabase/middleware.ts`): signed-out visitors go to the login, everyone else who is not an admin gets a plain 404 for `/admin` and `/api/admin/*`, so the area does not confirm that it exists.
3. **Server check on every page and route** (`src/lib/admin.ts`, `getAdmin()`), independent of the middleware. The admin layout is a server component that calls `notFound()`.
4. **No admin rights in the browser:** the read-all policies for admins are gone, `admin_user_rows()` can only be called with the service role, so a stolen admin session cannot read other users through the Supabase client. All admin data goes through `/api/admin/*`.
5. **Changes** check the origin (CSRF), the id, that the target is not yourself and not an admin, and write the audit entry first: if the log cannot be written, nothing changes.
6. **Database:** `is_admin` and `suspended` can only be changed by the server or the DB owner (trigger), `admin_audit_log` is append only for everybody (update, delete and truncate are blocked by triggers).
7. **Headers:** no-store and noindex on admin pages and API, `robots.txt`, and global security headers (HSTS, nosniff, frame deny, referrer, permissions).
- Becoming an admin is only possible with the script, there is no button: `node --env-file=.env.local scripts/set-admin.mjs <email>` (`--remove` takes the right away). The e-mail must also be in `ADMIN_EMAILS` (local `.env.local` and the Netlify environment, set before the deploy).
- Tested once with a throwaway harness (database rights, append-only log, who gets in, suspend rules, CSRF): all checks passed. The harness is not in the repo yet; worth adding as a real script before the launch.
- Open: TOTP set-up for admins, rate limiting on the admin routes, a suspended user's open session keeps working for pages (only analyses are blocked).

## 5. Launch checklist `[ ]`
- Legal texts final (terms, privacy, risk disclosure, imprint CH), including the claim on the landing FAQ that charts are not used for training.
- Remaining pages on the new look: admin, forgot-password polish, paywall cards.
- Rate limiting, error and empty states, analysis failure and retry UX, onboarding after purchase.
- Vercel deploy, production Supabase project (separate from dev), production Stripe, domain, monitoring.
- Auth providers on the live domain (Google sign-in and Turnstile are set up and tested on localhost and wickwise-test.netlify.app, 2026-12-15):
  - Supabase > Authentication > URL Configuration: set the Site URL to the live domain, add `https://<live>/**` to the Redirect URLs.
  - Cloudflare Turnstile widget: add the live hostname. Production Netlify/Vercel needs `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; the secret key stays in Supabase (Attack Protection).
  - Google Cloud (project Wickwise) > Clients: add the live origin under Authorized JavaScript origins. The redirect URI stays the Supabase callback; if the production Supabase project is separate, add its callback URL too and enter the client ID and secret in that project.
  - Google consent screen: set homepage, privacy and terms links to the live domain, add and verify the domain (Search Console), then publish the app (Testing > In production). Only openid, email and profile are requested.
  - Optional later: Supabase custom domain (e.g. auth.<live>) so Google shows it instead of the supabase.co host (paid add-on).
- Favicon: `src/app/icon.png` and `apple-icon.png` are the tile logo again (candle-i wordmark was tried and dropped on 2026-12-14); `favicon.ico` still missing.

## Where things are (2026-12-15)
- Live test site: https://wickwise-test.netlify.app (Netlify, deploys from GitHub `main`). Supabase and Stripe are still the dev project and test mode.
- Next: legal texts, own domain plus mail provider (Supabase email templates are in `supabase/email-templates/`, they can only be used with custom SMTP), separate production Supabase and Stripe, rotate all keys that were pasted into chats, `favicon.ico`, Admin TOTP, rate limiting.

## Notes
- Landing page is final (glass layout, always dark). Do not redesign it without being asked.
- Commits are local; push only when asked. Notes in the Obsidian vault are in German, repo files in English.
