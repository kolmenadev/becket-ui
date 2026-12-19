---
"@becket-ui/tokens": patch
---

Components: Tag, Badge. The ellipsis moves from the `tag` and `badge` root to their child `span`
(`min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`), because `text-overflow` never
reached the text inside the flex box. Markup that applies the recipe class itself wraps its text in
a `span` to get the ellipsis.
