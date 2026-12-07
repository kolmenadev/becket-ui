---
"@becket-ui/react": patch
"@becket-ui/tokens": minor
---

Components: Button. A secondary Button now changes color on hover (new `secondaryHover` color token, 88% secondary mixed with white, `neutral.900` label at AA in both themes), an icon and its label are separated by `gap: sm`, and the base transition animates only background, border, color and shadow instead of `all`. New public token: `secondaryHover` (theme color name and `--beckui--colors-secondary-hover`).
