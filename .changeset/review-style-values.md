---
"@becket-ui/mcp": minor
---

review_usage flags gap, fontSize and color values outside Becket's lists as primary
`style-value-missing` findings, `gap="4"` and `gap="6"` included.

The off-scale advisory MAV-357 planned (`style-value-off-scale`) is not shipped. To migrate,
replace `gap="4"` or `gap="6"` with the nearest step on the scale, `gap="3"` or `gap="5"`.
