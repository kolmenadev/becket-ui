---
"@becket-ui/tokens": minor
---

Breaking: `Badge` shows its text in the case it's written in. The `badge` recipe and the `avatar`
recipe's `initials` slot no longer set `text-transform: uppercase`, which gets Turkish i and German
ß wrong. Write capitals in the text to keep them: `<Badge>NEW</Badge>`. `Avatar` still uppercases
its initials in JavaScript, so it looks the same. A tokens test now fails on any recipe that sets
`textTransform` to anything but `none`.

Components: Badge, Avatar.
