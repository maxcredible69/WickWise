Tabs switch between the main areas of the app: Analyze, Journal, Risk calculator, History.

- Markup: `nav.ww-tabs` with `a.ww-tab.label` items; the current one sets `aria-selected="true"`. Add `role="tablist"` and `role="tab"` only when the items switch panels on the same page.
- The active tab has `ink` text and a 2px `accent` underline sitting on the `line` baseline. Inactive tabs use `muted` and turn `ink` on hover. No pills, no filled backgrounds.
- Labels are one or two words in sentence case. Height is `control-lg`.
- Focus shows the `focus-ring` outline.
