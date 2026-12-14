---
"@becket-ui/tokens": minor
---

Breaking: the `tooltip` recipe styles a popover. It drops `position: fixed` and `z-index: 1000`,
since the top layer stacks the tip, and resets the popover's UA styles (`inset`, `margin`,
`overflow`; border and padding were already set). It also sets the text properties a tip would
otherwise inherit from beside its trigger: `font-family`, `font-style`, `letter-spacing`,
`text-transform`, alongside the existing `font-weight`, `white-space` and `text-align`. Under
`[data-anchored]` each `placement` sets `position-area` and a flip fallback, and in forced colors the
border is `CanvasText`. The `placement` variant stays. If you put the recipe's class on your own
element, give it `popover` or your own `position` and stacking.

Components: Tooltip.
