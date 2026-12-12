---
"@becket-ui/tokens": minor
---

Components: Button. A neutral Button draws a 2px inset `borderControl` ring at rest, so it shows on
a Card or Dialog, where its dark fill is the surface color; the focus ring replaces it while
focused, and the Button's size doesn't change. `borderControl` is now held at 3:1 on `surfaceRaised`
and `surfaceSubtle` too, in `checkBecketThemeContrast()` and in the colors `deriveBecketTheme()`
shades. The neutral-fill-on-`surface` known gap (MAV-72) is gone; the muted link against body text
(MAV-201) is now the default theme's only known gap.
