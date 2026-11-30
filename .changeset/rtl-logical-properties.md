---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
---

Components: Tabs, Drawer, Select, Switch, Table, Tooltip, Menu and SkipLink now mirror under
`dir="rtl"`. In Tabs, ArrowLeft moves to the next tab and ArrowRight to the previous. The recipes
use logical properties (`marginInlineEnd`, `paddingInlineEnd`, `insetInlineStart`,
`textAlign: 'start'`), so a start Drawer sits on the right edge, text aligns to the start, and the
Select chevron moves to the left edge. The Switch thumb flips through the new `--becket-dir`
variable (1, or -1 under `[dir="rtl"]`). Left-to-right layouts look the same. Tooltip
`placement="left"` and `"right"` stay physical.
