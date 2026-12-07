---
"@becket-ui/react": minor
---

Components: Table, List, SkipLink, Button. A `Th` inside `Thead` now has `scope="col"` unless you set one (use `scope="row"` for row headers). `List marker="none"` renders `role="list"` so WebKit keeps the list semantics. `SkipLink` warns in development when focus doesn't move into its target; give the target `tabIndex={-1}`. `Button` warns in development, once per button, when `as` is a tag other than `button` or an `a` with an `href`. `Button` is now a client component.
