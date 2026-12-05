---
"@becket-ui/tokens": minor
---

Contrast: `contrastPairs` gains 15 pairs for borders, the switch, neutral Tag, Badge and Button, Tooltip, Avatar, muted links and the gradient Heading, each measured in dark and light, and a pair can name tokens per theme with `foregroundByTheme` and `backgroundByTheme`. Eleven results across nine pairs fall below their minimum and are tracked as known gaps (MAV-212, due in 0.12.0), and `checkBecketThemeContrast` reports them in `knownGaps`; the default theme no longer has none. Select: the chevron is painted with the `muted` token instead of a fixed gray, so it follows the theme, and its size is the new `--beckui-select-arrow` property. `deriveBecketTheme` darkens `tertiary` when a gradient Heading would miss 3:1 on the light background.
