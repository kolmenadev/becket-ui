---
"@becket-ui/tokens": minor
---

Components: Checkbox, Radio, Switch, Tabs, Steps, Spinner, TextField, Select, Textarea. The focus ring, checked controls and the Spinner arc now read at least 3:1 on the light canvas (WCAG 1.4.11); on the default theme they were 2.01:1.

Tokens: new semantic colors `focusRing`, `indicator` and `textOnIndicator`. In dark they are
`primary`, `primary` and `neutral.900`, so dark looks the same except the check mark, radio dot and
switch thumb, which are `neutral.900` instead of white (7.65:1 on `primary`, was 2.20:1). In light
`focusRing` and `indicator` are `oklch(0.54 0.12 70)` and `textOnIndicator` is white (5.05:1).

- `shadows.outline` and the text input, select and textarea focus use `focusRing`; the 35% and 45%
  alpha ring is gone.
- Checkbox and Radio checked fills, the Switch track, the Tabs selected underline, the Steps current
  ring and the Spinner arc use `indicator`. The Checkbox check is drawn with `mask-image` and
  `textOnIndicator`, not a white SVG.
- Filled Button and the current Pagination page keep `primary` with `neutral.900` text.
- The `primary` known gap (MAV-132) is closed: `checkBecketThemeContrast` lists `focusRing`,
  `indicator` and `textOnIndicator` pairs as `required`, and `knownGaps` no longer has a `primary`
  row.
- If you set `primary` and rely on the focus ring following it, that holds on dark only; set
  `--beckui--colors-focus-ring` and `--beckui--colors-indicator` in your CSS for light.
