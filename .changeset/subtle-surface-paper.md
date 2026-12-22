---
"@becket-ui/tokens": minor
---

Components: Box, Card, Tooltip. In light, `surfaceSubtle` is now Paper (`colors.white`), the same as `surface` and `surfaceRaised`, instead of the canvas Cream (`neutral.50`). A `subtle` Box, the default (`subtle`) Card and the Tooltip fill now step off the light canvas instead of matching it, so the default Card no longer looks like the `outline` one. Dark doesn't change: `surfaceSubtle` stays `neutral.800`. Every contrast pair on `surfaceSubtle` still passes. A theme that sets `surfaceSubtle` itself is unaffected.
