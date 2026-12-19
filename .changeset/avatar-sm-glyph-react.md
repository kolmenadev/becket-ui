---
"@becket-ui/react": minor
---

Components: Avatar. At `sm`, with no photo or one that fails to load, a person glyph in
`currentColor` fills the disc instead of leaving it blank. The glyph is `aria-hidden`; the root
keeps `role="img"` and `name` as its accessible name. Other sizes still show the initials.
