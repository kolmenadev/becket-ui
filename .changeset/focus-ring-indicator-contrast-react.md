---
"@becket-ui/react": minor
---

Components: Checkbox, Radio, Switch, Tabs, Steps, Spinner, TextField, Select, Textarea. These components use the new `focusRing`, `indicator` and `textOnIndicator` tokens from `@becket-ui/tokens`, so their focus ring and checked state read at least 3:1 on the light canvas (WCAG 1.4.11). The Checkbox check is drawn with `mask-image` instead of a white SVG.
