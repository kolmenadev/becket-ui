---
"@becket-ui/tokens": minor
---

Components: none. `index.css` no longer carries Panda's default theme (`@pandacss/preset-panda`), so
it drops 395 internal variables: Panda's color palettes and its untinted `neutral-950`, the
`current` and `transparent` colors, spacing and size steps off Becket's scales, and Panda's extra
radii (`xs`, `2xl`–`4xl`), font sizes (`2xs`, `7xl`–`9xl`), `fonts.serif`, font weights, line
heights, letter spacings, shadows, blurs, durations, easings, aspect ratios, animations, `borders`
and the `ping`, `pulse` and `bounce` keyframes. The keys components use stay, now declared by Becket
with the same values: sizes `xs`, `sm`, `md`, `3xl`, `5xl`, `6xl` and `7xl`, spacing `4` and `6`
(for `gap`, until MAV-194), and `letterSpacings.wide`. Recipes that read `colors.transparent`,
`borders.none` or `easings.linear` now get the literal value. The file is 22.5 kB smaller raw and
4.6 kB smaller gzipped (MAV-123).
