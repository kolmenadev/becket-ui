---
"@becket-ui/tokens": patch
---

`colors.lightBackground`, `colors.lightText` and `shadows.outline` carry a `deprecated` note naming
their replacement, removed in the last breaking 0.x release before 1.0-rc.1: use `background` and
`text` with a light value, and build the focus ring from `focusRing`. The CSS variable API report
shows the note. THEMING.md lists every semantic token with its role and its dark and light values,
and how to migrate off each deprecated name and off the old bright dark `border` (MAV-364).
