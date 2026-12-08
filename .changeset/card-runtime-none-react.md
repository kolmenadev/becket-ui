---
"@becket-ui/react": minor
---

Components: Card. Renders without client JS (`runtime:none`): the parts no longer read the size from
React context, and `'use client'` is gone, so Card and its parts work in a Server Component. The
parts' size and variant modifier classes now always carry the defaults (`--size_md`,
`--variant_subtle`); target `.beckui--card__root--size_sm .beckui--card__title` rather than
`.beckui--card__title--size_sm` (MAV-82).
