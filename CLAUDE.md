# Wickwise

Web app (English, global): upload a chart screenshot, get BUY / SELL / NO TRADE with confidence, levels, reasons. Plus journal, risk calculator (forex, futures), Stripe subscription, admin area. Full spec: `PRD.md`. Read it first.

## Stack
Next.js (TypeScript), Supabase (Auth, Postgres, Storage, RLS), Stripe, Anthropic API (Sonnet, prompt caching), Vercel.

## Rules
- Anthropic API key only server-side. A server route checks subscription, monthly limit (Pro 100, Ultra 200) and daily fair-use cap (~15) before every analysis.
- One account = one journal. Stats only from the user's own entries.
- No free tier. Always show "Not financial advice."
- Log AI cost per analysis (tokens in/out) to measure real margins.
- UI strictly from `design-system/` (read its README.md and tokens.json). Schibsted Grotesk, no mono font.
- No cards except PricingTier. No eyebrows, gradients, left-border accents.
- BUY/SELL: always word + arrow, never colour alone. Dark and Light themes both required.
- Numbers use tabular digits (`ww-num`).

## Workflow
Plan first, small commits, ask before big architecture changes.
