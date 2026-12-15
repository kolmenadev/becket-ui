---
"@becket-ui/react": minor
---

Breaking: Tooltip renders its tip right after the trigger, as a `<span popover="manual"
role="tooltip">`, not as a `<div hidden>` portaled to the end of `body` or of the closest dialog. An
open tip sits in the top layer, placed with CSS anchor positioning where the browser has it and in
JS elsewhere, with no inline `top`, `left` or `visibility` while closed. Selectors such as
`body > [role="tooltip"]` or `div[role="tooltip"]` must change, and structural selectors around the
trigger (`:last-child`, `+`) see one more element, hidden while closed. The tip now takes the theme
of the trigger's `data-theme` region, so a tooltip inside a nested region changes color to match
it. The tip is in the server HTML, closed, and the trigger's `aria-describedby` names it before any
JS runs. The ref is unchanged. New props: `open`, `defaultOpen` and `onOpenChange` control the tip,
and `className` and `id` go on it (`id` replaces the generated id in `aria-describedby`).

Components: Tooltip.
