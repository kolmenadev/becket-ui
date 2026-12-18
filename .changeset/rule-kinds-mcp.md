---
"@becket-ui/mcp": minor
---

Components: none. `get_guidelines` takes an optional `kind`: `"becket"` returns only the rules about
using Becket, `"house-style"` only the code style Becket UI's own code follows, and `"all"` (the
default) returns the whole guide as before. A filtered answer says which kind it holds.
`review_usage` findings carry `ruleID`, the `kind:id` of the guide rule each check enforces, and the
text prints it at the end of each finding, such as `[becket:use-becket-component]`.
