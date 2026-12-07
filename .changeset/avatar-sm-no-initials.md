---
"@becket-ui/react": patch
"@becket-ui/tokens": patch
---

Components: Avatar. At `size="sm"` the avatar no longer shows initials: at 20px they were 8px glyphs that were illegible and ignored the browser's text size. The accessible name (`role="img"` with the name) is unchanged. Use `md` or larger where identity matters.
