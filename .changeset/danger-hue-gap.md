---
"@becket-ui/tokens": minor
---

Components: Alert, Badge, Tag, Toast, Field, TextField, Textarea, Select, Combobox, Radio, FileUpload. `danger` moves from hue 25 to hue 10, keeping its lightness and chroma: `oklch(0.76 0.16 10)` in dark and `oklch(0.48 0.20 10)` in light. It now sits 32° from `warning` (hue 42) instead of 17°, so a warning and an error are easier to tell apart with a color-vision deficiency. `warning`, `success`, `info` and the brand colors don't change, and every contrast pair on `danger` still passes. A theme that sets `danger` itself keeps its color. `deriveBecketTheme` now adds its "your brand is red" note for brand hues within 20° of the new hue.
