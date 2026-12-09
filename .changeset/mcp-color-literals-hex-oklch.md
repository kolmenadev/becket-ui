---
"@becket-ui/mcp": patch
---

Components: none. `review_usage`'s `no-color-literals` now flags a bare hex as a CSS color value
(`color: #333`) and the modern color functions (`oklch()`, `oklab()`, `lab()`, `lch()`, `hwb()`,
`color(display-p3 …)`). It no longer flags a fragment link (`href="#add"`), a theme override
(`--beckui--colors-primary: …`) or the lines of a `defineBecketTheme` call, so the theme `set_theme`
returns passes (MAV-372).
