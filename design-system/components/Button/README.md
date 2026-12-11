Buttons trigger an action; one primary button per view.

- Class `ww-button` plus one variant: `ww-button--primary` (accent fill, `on-accent` text), `ww-button--secondary` (`line-strong` border, no fill), `ww-button--ghost` (muted text, no border). Put the type class `label` on the element.
- Sizes: default `control-md` (40px), `ww-button--sm` `control-sm`, `ww-button--lg` `control-lg` for the upload and checkout actions. `ww-button--block` fills the width inside a pricing tier.
- Label with a verb in sentence case: "Analyze chart", "Add to journal", "Manage billing". No trailing arrows, no emoji.
- Focus shows a 2px `focus-ring` outline with 2px offset. Disabled uses `surface` fill and `subtle` text; set the `disabled` attribute so the state is real.
- Never use `buy` or `sell` as a button fill. Those colours mean outcomes.
