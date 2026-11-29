---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
"@becket-ui/mcp": minor
---

`Badge` and `Tag` take `visual="success" | "warning" | "danger" | "info"`, filled with the status
color and the canvas color as ink, at 4.5:1 or more in dark and light.

Tokens: `success` and `warning` now have a darker light-theme value, like `danger`, so they pass
4.5:1 on the light canvas. Their dark values don't change. A new `info` status color (hue 250) is
added. `defineBecketTheme` accepts `{ dark, light }` for `success`, `warning` and `info`, and the
contrast check covers status text, status icons and filled status chips. If you drew text or icons
in `success` or `warning` on the light theme, they get darker.
