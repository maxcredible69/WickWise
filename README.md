# Wickwise

Frontend-only phase. Spec: `PRD.md`. UI rules: `CLAUDE.md` and `design-system/`.

```bash
npm install
npm run dev
```

Log in with any email and password. Demo data is seeded into localStorage; reset it under Admin → Reset demo data.

## Structure

- Landing page: `design-system/` (dark). `scripts/build-tokens.mjs` generates `src/styles/tokens.css` from `tokens.json` (runs before `dev` and `build`); component styles come from `design-system/components/bundle.css`.
- App and auth pages: light, shadcn-like. Styles in `src/styles/ui.css`, building blocks in `src/components/ui.tsx`.
- No plan needed to browse the app. The first analysis without a plan runs the loading animation, then shows the paywall.
- `src/lib/store.tsx` is the mock data layer. Every action stands in for a future backend call (Supabase, Stripe, analysis route). Keep the signatures when swapping it out.
- `src/lib/mock-analysis.ts` fakes the AI result. Replaced by the server route that checks plan, monthly limit and the one-per-minute cooldown, then calls the Anthropic API.
- `src/app/(app)/` holds the logged-in pages behind a client-side guard. In production this moves to middleware.

## Still mocked

Auth and email confirmation, Stripe checkout and billing portal, chart detection ("not a chart" is a demo checkbox), AI cost numbers in Admin, legal texts (drafts).
