---
"@becket-ui/mcp": minor
---

Components: none. `review_usage` reports a `.map()` that renders a hand-written array of objects as
an advisory finding, `no-static-row-loop`, with the rule ID `house-style:static-rows`. It never fails
the check. Rows from props, state, a hook or an API, plain values and tuples aren't reported.
