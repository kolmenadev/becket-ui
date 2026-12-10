---
"@becket-ui/tokens": patch
---

Components: Avatar, Button, Tooltip. The Tooltip fills with `surfaceSubtle`, so its border shows in
dark again; in light the fill goes from `neutral.100` to `neutral.50` and the border from
`neutral.300` to `border` (`neutral.200`). Avatar initials use `textOnNeutral`, the ink made for
their `fillNeutral` fill, with the same default colors. The neutral gradient Button keeps fixed
`neutral.900` ink, since its fill is a fixed light gray in both themes. The two known gaps left in
`checkBecketThemeContrast()`, the neutral fill on `surface` and the muted link against body text,
now name MAV-72 and MAV-201 and are due in 0.13.0 (MAV-363).
