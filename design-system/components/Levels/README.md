Levels lists take profit, entry and stop loss on a vertical rail, highest price first.

- Markup: `ol.ww-levels` with `li.ww-levels__row` rows and a modifier per kind: `--tp`, `--entry`, `--sl`. Each row holds `ww-levels__dot`, `ww-levels__name` (`body`) and `ww-levels__value` (`figure-sm` plus `ww-num`). Below it, `ww-levels__rr` with `body-sm`.
- Order rows by price, top to bottom, so a short trade shows entry above the take profits. The rail is a `line-strong` hairline; dots use `buy` for take profit, `accent` for entry, `sell` for stop loss. The name text carries the meaning, the dot only supports it.
- Values keep the instrument's decimal places and use tabular digits.
- The risk-reward line states the ratio as `1 : n` against the furthest take profit.
- The consumer provides the label, price and kind for each level.
