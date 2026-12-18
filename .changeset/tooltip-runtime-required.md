---
"@becket-ui/mcp": patch
---

Components: Tooltip. `list_components` now reports Tooltip as `runtime:required` instead of
`runtime:enhanced`: without JS the tip never shows, so only a screen reader still gets its text
through `aria-describedby`. Put a hint everyone needs in visible helper text.
