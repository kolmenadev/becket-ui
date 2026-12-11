---
"@becket-ui/mcp": patch
---

`get_theme` lists `light-background`, `light-text` and the `outline` shadow, each marked deprecated
with its replacement. `set_theme` leaves them out of the DESIGN.md it writes, so a new theme doesn't
reach for a token 1.0 removes (MAV-364).
