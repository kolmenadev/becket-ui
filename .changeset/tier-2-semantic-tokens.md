---
"@becket-ui/tokens": minor
---

Components: Alert, Badge, Card, Tag, Tooltip. New semantic colors, in dark and light, each with a
contrast guarantee that fails the build when broken: `borderControl` (3:1 on `background` and
`surface`), `surfaceRaised` and `surfaceHover` (text at 4.5:1), `fillNeutral` and `fillNeutralHover`
with `textOnNeutral` (4.5:1), `textOnBrand` (4.5:1 on the brand fills) and `backdrop`.
`defineBecketTheme()` accepts them, and `focusRing` and `indicator`, under `becketPublicColorKeys`,
and `deriveBecketTheme()` fits them to your brand: the focus ring and checked mark follow brand
color 1 in both themes. Visible in dark: `--beckui--colors-border` goes from `neutral.200` to
`neutral.700`, so Card's outline and Tooltip's border sit a step from the canvas (to keep the old
look, pass `colors: { border: 'oklch(0.89 0.012 75)' }` to `defineBecketTheme()`); and `warning` and
`success` are a little lighter so their text reaches 4.5:1 on `surface` too. No recipe moves to the
new tokens yet (MAV-362).
