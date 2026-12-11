DataTable lays out journal entries as hairline rows without boxes around them.

- Markup: `table.ww-table` with the type class `body-sm`; header cells use `caption`, sentence case, no uppercase. Number columns get `is-num` (right aligned) and `ww-num` on the cell.
- Rows are separated by `line` hairlines, the header by a `line-strong` hairline. Hover fills the row with `surface`. There are no zebra stripes, no cell borders, no outer frame.
- Direction uses `ww-dir--buy` or `--sell` with an up or down arrow and the word. Result uses `ww-result--win`, `--loss` or `--be` with a check, cross or minus icon and the word.
- Keep numbers at the instrument's own precision and show PnL with an explicit sign.
- On narrow screens let the table scroll horizontally inside its container; do not stack rows into cards.
- The consumer provides the rows and the column set.
