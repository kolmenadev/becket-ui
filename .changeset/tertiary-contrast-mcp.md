---
"@becket-ui/mcp": patch
---

Components: none. `set_theme` checks the label over the tertiary end of a gradient as a required pair, so it counts 66 required pairs and lists no known gaps for a theme that keeps Becket's `tertiary`. A theme whose `tertiary` is below 4.5:1 against `neutral.900` is reported as a failure.
