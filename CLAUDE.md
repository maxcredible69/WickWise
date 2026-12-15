# Wickwise

Web app (English, global): upload a chart screenshot, get BUY / SELL / NO TRADE with confidence, levels, reasons. Plus journal, risk calculator (forex, futures), Stripe subscription, admin area. Full spec: `PRD.md`. Read it first.

## Stack
Next.js (TypeScript), Supabase (Auth, Postgres, Storage, RLS), Stripe, Anthropic API (Sonnet, prompt caching), Vercel.

## Rules
- Anthropic API key only server-side. A server route checks subscription, monthly limit (Standard 15, Pro 100, Ultra 200) and a cooldown of one analysis per minute before every analysis (no daily cap: the monthly limit already bounds the cost).
- One account = one journal. Stats only from the user's own entries.
- No free tier, and no "free preview" wording anywhere. Without an active plan the whole app (dashboard, history, journal, calculator, settings) can be browsed; the plan is required only when generating a result. An analysis without a plan plays the loading animation, then shows the paywall ("Choose a subscription to start"); picking a plan reruns the same chart.
- Always show "Not financial advice."
- Log AI cost per analysis (tokens in/out) to measure real margins.
- BUY/SELL: always word + arrow, never colour alone.

## UI
- `design-system/` is the source of truth (README.md, tokens.json). Dark and Light themes both required; Schibsted Grotesk, no mono font; accent blue is the only brand colour; logo lockup (mark + "Wickwise") from `public/brand/` (`logo-light.png` on light, `logo-dark.png` in dark theme, shown via the `Wordmark` component); favicon is `src/app/icon.png`.
- Structure from hairlines (`line`) and spacing. No cards except PricingTier. No eyebrows, gradients, left-border accents, decorative icons.
- BUY/SELL: always word + arrow. Results: icon + word in buy/sell/muted, no pill backgrounds.
- Numbers (deliberate exception to "one family", chosen by Mäx): inside the app, `ww-num` / `ui-num` / `is-num` render in SF Pro via the system font stack with tabular digits (`--ui-font-num`). Put the class on the number only, not on captions with words. Landing page keeps Schibsted.
- Analysis loading state: after the upload the page switches straight to the result layout (`AnalysisResult` with `analysis={null}`), with the chart and calm placeholders and the line "Reading your chart…". No spinner, progress bar or percentage. When the answer arrives the content reveals step by step (tags, zones, levels row by row, reasons one by one, then the verdict with the confidence counting up), about 2 s in total, after a deliberately longer "thinking" phase (~7 s in the mock); prefers-reduced-motion shows everything at once. Afterwards the URL becomes `/analyze/[id]` via `router.replace` (a bare `history.replaceState` broke the Back button); the saved result renders in its final state, so the swap is invisible. The stagger runs in CSS (`--d` per element), the count-up in one rAF loop. Never show invented details. The paywall shows the chart, one request to choose a plan and the plan cards. A non-chart image is rejected with a clear message and does count as an analysis (the model call costs money); failures on our side never count but are capped at 10 per hour. Limits are reserved atomically in the database (`reserve_analysis`) before the model call.
- Theme: Light, Dark, System (Settings > Appearance, default System). All colours in the app shell and its pages are `--wd-*` variables defined for light and dark in `src/styles/shell.css`; never hardcode a colour in component CSS. The sign-in pages stay light only. `ThemeProvider` sets `data-theme` on `<html>`; an inline script in `<head>` applies the stored choice before first paint.
- Display preferences (number format, time format, time zone) live in Settings and are applied by `src/lib/format.ts` (`setFormatPrefs`); always format numbers and times through it.
- Done to this standard: landing page, app shell (sidebar, topbar) and `/dashboard` (`ww-` components plus `ui-dash-*` / `ui-equity` styles).
- Still on the earlier shadcn-like structure (cards, badges, lucide icons) in `src/styles/ui.css` / `src/components/ui.tsx`: the other app pages and the auth pages. Their colours already map to the design tokens (`--ui-*` variables, never redefine token names), but their structure still needs the same rework as the dashboard.
- Sidebar: no group labels, Admin link only for admins, plan shown once (UsageMeter in the footer). One primary "Analyze chart" button per page.

## Workflow
Plan first, small commits, ask before big architecture changes.
Roadmap and status: `PLAN.md`. Read it at the start of a session; "what is next?" is answered from it, and its status marks are updated as work lands.

## Project memory (Obsidian)
Vault: `/Users/max/Desktop/obsidian-claude/Claude Code/Wickwise/`. At the start of every session read `Wickwise.md` and `Offene Punkte.md` there. Keep it current while working: decisions go to `Entscheidungen.md`, bugs and lessons to `Erkenntnisse.md`, backlog to `Offene Punkte.md`, and update `Design System.md` / `Regeln.md` / `Architektur.md` when those change. Notes are in German. Repo files (`PRD.md`, this file, `design-system/`) stay the source of truth.
