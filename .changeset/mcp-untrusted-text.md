---
"@becket-ui/mcp": patch
---

MCP: label document-derived text, cap inputs, refuse interlaced PNGs. `suggest_theme` prints what it read from a file under one "untrusted file" heading, echoes no SVG color value it can't read and no PDF font name outside a plain-family pattern, and refuses interlaced PNGs without decoding them. Decoder failures give a fixed message. String inputs now have length caps, and `review_usage` echoes an imported name only when it is a plain identifier and skips lines over 2,000 characters.
