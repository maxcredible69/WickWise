The Verdict is the first thing in an analysis result: BUY, SELL or NO TRADE, the instrument and timeframe, and a confidence percentage.

- Markup: `section.ww-verdict` plus `ww-verdict--buy`, `--sell` or `--none`; the call is `p.ww-verdict__call.verdict` holding an arrow icon and the word in uppercase. Meta line `ww-verdict__meta` with `body-sm`. Confidence row `ww-confidence` with a track, a fill whose width is the percentage, and the number with `ww-num`.
- Colour follows outcome: `buy`, `sell`, and `muted` for NO TRADE. The word and the arrow (up, down, minus) always appear, so the call never depends on hue.
- The verdict sits directly on `canvas` and ends with a `line` hairline. It is not a card.
- Show NO TRADE whenever the analysis finds no clean setup. Do not force a direction.
- Put the "Not financial advice." caption near the verdict or below the levels, in `caption` and `muted`.
- The consumer provides: direction, instrument, timeframe, timestamp and confidence as an integer percent.
