PricingTier presents one subscription plan as a card; it is the only place in the product that uses a card.

- Markup: `article.ww-tier` (add `ww-tier--featured` for the recommended plan), `h3.title`, price row `ww-tier__price` with `figure ww-num` and a `body-sm` unit, `ww-tier__lead`, a `ww-tier__list` of check rows in `body-sm`, and a `ww-tier__cta` holding a block button.
- Surface is `surface-raised` with a `line` border and `radius-lg`. The featured tier swaps the border to `accent`; nothing else changes. No badges, no ribbons, no shadow.
- The featured tier uses a primary button, the other a secondary one.
- Feature rows state facts only: counts, modes, tools. Prices include the currency symbol and the period in words.
- The consumer provides plan name, price, lead sentence and feature list. Never add a free tier to this component.
