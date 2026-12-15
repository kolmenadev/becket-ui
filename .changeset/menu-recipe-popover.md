---
"@becket-ui/tokens": minor
---

Breaking: the `menu` recipe styles a button trigger and a popover. The `content` slot loses
`position: absolute`, `z-index: 20` and `margin-top`; it resets the popover's UA inset, margin and
color, places itself under the trigger with CSS anchor positioning (`anchor()` insets, flipped with
`position-try-fallbacks`) and keeps a `{spacing.1}` start margin as the gap. The `trigger` slot loses
the `summary` marker rules and `list-style`, and `root` loses `position: relative`. Slot names stay.
If you apply these classes to your own `<details>` markup, the panel is no longer placed under its
summary: move to a `popover` element anchored to its trigger.

Components: Menu.
