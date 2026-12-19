---
"@becket-ui/mcp": patch
---

Components: none. `suggest_theme` skips an SVG attribute or style value over 100 characters before
reading it, so a crafted logo can no longer stall the server for seconds. `!important` is still
stripped from a color value, which is then read as before.
