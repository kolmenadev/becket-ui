---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
---

Components: the public constants that were UPPER_SNAKE now have camelCase names, and the old names
stay as deprecated aliases until 1.0. To migrate: use `breakpointNames` (was `BREAKPOINTS`),
`spacingSteps` (was `SPACING_SCALE`), `becketPrefix` (was `BECKET_PREFIX`), `becketPublicColorKeys`
(was `BECKET_PUBLIC_COLOR_KEYS`) and `becketPublicNeutralSteps` (was `BECKET_PUBLIC_NEUTRAL_STEPS`).
`SEMANTIC_BREAKPOINTS` and `SEMANTIC_TO_BREAKPOINT` have no replacement: use the token breakpoints
`base`, `md`, `lg` and `xl` instead.
