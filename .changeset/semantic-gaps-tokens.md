---
"@becket-ui/tokens": minor
---

Components: Button. Breaking: the Button focus ring follows `:focus-visible`, so it no longer shows on a mouse click, and the static state attribute changes from `data-focus` to `data-focus-visible`. If you set `data-focus` on a Button (stories, visual tests, a custom focus manager), replace it with `data-focus-visible` or the ring disappears.
