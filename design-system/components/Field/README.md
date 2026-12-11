A Field is a visible label, one input and optional hint or error text.

- Markup: wrapper `ww-field`, a `<label class="label">`, an `<input class="ww-input">`, then `ww-field__hint` or `ww-field__error` with the type class `caption`.
- The label is always visible above the input, never a placeholder replacement. Placeholders use `subtle` and only show an example format.
- Borders use `line-strong`; focus switches the border to `accent` and adds the `focus-ring` outline. Invalid sets `aria-invalid="true"`, turns the border `sell` and shows the error with a cross icon and a sentence, never colour alone.
- Numeric inputs add `ww-num` so digits align.
- The consumer provides the label text, the input type, and error copy that says what to do ("Enter a valid email address.").
