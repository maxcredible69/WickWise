# Wickwise design system

Wickwise reads a chart screenshot and returns BUY, SELL or NO TRADE with levels and reasons, plus a journal and a risk calculator. The interface is calm and exact, built for traders who stare at screens for hours. Dark is the primary theme, Light is equal.

## Content fundamentals

- The product is English. Write short, direct sentences in sentence case: "Analyze chart", "Add to journal".
- Calm tone. No hype, no exclamation marks, no emoji, no promises about profit.
- BUY, SELL and NO TRADE are uppercase only when they are the verdict. Elsewhere write "Buy" or "Sell".
- Every result carries the line "Not financial advice."
- Say what happened and what to do next in error text: "Enter a valid email address."
- Numbers keep the instrument's own precision. Prices include the currency symbol and the period: "$29 per month".

## Visual foundations

- **Type:** Schibsted Grotesk throughout, one family, weights 400 to 800. No monospace anywhere; numbers use tabular digits through the `ww-num` class.
- **Colour:** Blue `accent` is the only brand colour. `buy` (green) and `sell` (red) mean outcomes and nothing else. `caution` is for warnings.
- **BUY and SELL never rely on colour alone.** Green and red are close in lightness, so each is always paired with the word and an up or down arrow.
- **Structure comes from hairlines and spacing, not boxes.** Sections, table rows and the price ladder are separated by `line`. There are no cards, except `PricingTier`.
- **No eyebrows** (small uppercase labels above headings), no gradients, no coloured left-border accents, no glow, no decorative icons. Table headers are sentence case.
- **Radius:** `radius-md` for controls, `radius-lg` only for pricing tiers and dialogs.
- **Shadow:** only menus, popovers and dialogs use `shadow-pop`.
- **Focus:** a 2px `focus-ring` outline with 2px offset on every interactive element.
- **Motion:** 140ms ease-out on colour changes. Nothing bounces or slides in.

## Iconography

Inline SVG line icons, 24px grid, 1.75px stroke, round caps, drawn in `currentColor` (class `ww-icon`, sized with `1em`). Used for arrows (up, down), check, cross and minus, always next to a word. No icon font, no emoji.

## Brand

No logo was supplied. The wordmark is "Wickwise" set in Schibsted Grotesk Bold with tight tracking, in `ink`. The cover uses candle shapes in `buy` and `sell` as decoration only.

## Components

Button, Field, Verdict, Levels, DataTable, UsageMeter, Tabs, PricingTier. Styles live in `components/bundle.css` with `ww-` class names; each component folder has a README and a preview.

## Fonts

Schibsted Grotesk (SIL Open Font License, see `fonts/OFL.txt`), variable weight 400 to 900, from Google Fonts.
