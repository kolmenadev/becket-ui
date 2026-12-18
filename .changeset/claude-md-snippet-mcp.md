---
"@becket-ui/mcp": patch
---

Components: none. `review_usage` treats a line with `TODO (…)` and any reference, such as
`TODO (GH-12)`, as an acknowledged gap; it used to need a Becket ticket ID (`TODO (MAV-106)`, which
still counts). A bare `TODO` is still flagged. The README gives the same `CLAUDE.md` block as the
guide.
