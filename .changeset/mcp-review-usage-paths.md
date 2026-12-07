---
"@becket-ui/mcp": minor
---

Components: none. `review_usage` also takes `paths` (files or folders under the working directory) and reports each finding with its file and line. Every rule is now `primary` (the check fails) or `advisory` (inline flex/grid, raw text styles, a raw divider, pixel spacing: worth a look, never a failure), and the result carries the counts and findings as structured content. A path outside the working directory is refused. Pasted `code` works as before.
