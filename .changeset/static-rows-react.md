---
"@becket-ui/react": patch
---

Components: none. The shipped guide, `guides/building-with-becket.md`, has a new rule at prefer
strength, `house-style:static-rows`: write static rows out and extract a component at the third copy,
and don't loop over a hand-written array of objects. Rows from props, state, a hook or an API stay a
loop. The settings screen in section 10 now follows it.
