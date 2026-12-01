---
"@becket-ui/tokens": patch
---

Components: Button, Badge, Tag, Heading, Flex, Stack. The default `tertiary` (`combAmber`), the end of every brand gradient, is a little lighter: `oklch(0.63 0.16 48)` (`#D4651C`), was `oklch(0.60 0.16 48)` (`#C95B0A`). A `neutral.900` label over that end of a gradient fill now reaches 4.67:1 in both themes, was 4.13:1. Hue and chroma don't change.

- The last known gap (MAV-166) is closed: `checkBecketThemeContrast` lists `neutral.900` on
  `tertiary` as `required`, and the default theme's `knownGaps` is empty.
- If you set your own `tertiary`, the check now fails it below 4.5:1 against `neutral.900`.
  `deriveBecketTheme` already shades a brand `tertiary` to pass.
