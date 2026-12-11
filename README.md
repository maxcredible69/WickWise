# Wickwise

Frontend-only phase. Spec: `PRD.md`. UI rules: `CLAUDE.md` and `design-system/`.

```bash
npm install
npm run dev
```

Log in with any email and password. Demo data is seeded into localStorage; reset it under Admin → Reset demo data.

## Structure

- `design-system/` is the source of truth. `scripts/build-tokens.mjs` generates `src/styles/tokens.css` from `tokens.json` (runs before `dev` and `build`). Component styles come straight from `design-system/components/bundle.css`.
- `src/lib/store.tsx` is the mock data layer. Every action stands in for a future backend call (Supabase, Stripe, analysis route). Keep the signatures when swapping it out.
- `src/lib/mock-analysis.ts` fakes the AI result. Replaced by the server route that checks plan, monthly limit and daily cap, then calls the Anthropic API.
- `src/app/(app)/` holds the logged-in pages behind a client-side guard. In production this moves to middleware.

## Still mocked

Auth and email confirmation, Stripe checkout and billing portal, chart detection ("not a chart" is a demo checkbox), AI cost numbers in Admin, legal texts (drafts).
