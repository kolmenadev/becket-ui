---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
---

Components: Table, List, SkipLink, Button. A `Th` inside `Thead` now has `scope="col"` unless you set one (use `scope="row"` for row headers). `List marker="none"` renders `role="list"` so WebKit keeps the list semantics. `SkipLink` warns in development when focus doesn't move into its target; give the target `tabIndex={-1}`. `Button` warns in development once when rendered as an element other than `button` or `a` with an `href`. The Button focus ring now follows `:focus-visible`, so it no longer shows on a mouse click.
