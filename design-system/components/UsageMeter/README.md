UsageMeter shows how many analyses the account has used this month against its plan limit.

- Markup: `div.ww-meter` with a head row (`label` text left, `body-sm ww-num` count right), a `ww-meter__track` with `role="progressbar"` and its `aria-value*` attributes, and a `ww-meter__note` in `caption`.
- Fill is `accent`. From 90 percent used add `ww-meter--near`: the fill becomes `caution` and the note says so in words ("Almost at your limit."). Colour never carries the warning alone.
- Always state the count as "n of m" and when it resets. Show the same meter in the dashboard and the profile.
- The consumer provides used, limit and reset text.
