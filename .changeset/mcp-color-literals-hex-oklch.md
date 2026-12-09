---
"@becket-ui/mcp": patch
---

Components: none. `review_usage`'s `no-color-literals` now flags a bare hex as a CSS color value
(`color: #333`, `stop-color: #fff`, `drop-shadow(… #000)`) and the modern color functions
(`oklch()`, `oklab()`, `lab()`, `lch()`, `hwb()`, `color(display-p3 …)`). It no longer flags a
fragment link (`href="#add"`), a theme override (`--beckui--colors-primary: …`), a relative color
that keeps a token's channels (`oklch(from var(--beckui--…) l c h / 50%)`) or the inside of a
`defineBecketTheme` call, so the theme `set_theme` returns passes. Comments and strings inside or
around the call don't change where it ends. A value on the lines after its property name (`color:`
then `#fff;`, as Prettier formats a long value) is read with that name, up to the next `;`, `{` or
`}` (MAV-372, MAV-373).
