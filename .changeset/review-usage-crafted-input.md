---
"@becket-ui/mcp": patch
---

Components: none. `review_usage` no longer stalls on a crafted file. A CSS property name over 64
characters, or one on a line over 2,000 characters that the review skips, is no longer carried to
the lines after it, and a file of unclosed `import {` lines is scanned in linear time. A file that
took minutes now takes well under a second; the findings on real code are unchanged.
