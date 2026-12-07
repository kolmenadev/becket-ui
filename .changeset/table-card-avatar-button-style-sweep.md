---
"@becket-ui/react": patch
---

Components: Table, Card, Avatar, Button. Internal cleanup with no change in the rendered output or behavior. The unexported helper types `AvatarSize`, `CardSize`, `TableSize` and `PolymorphicButton` no longer appear in the declaration file; the `size` props keep the same values and `Button` keeps the same call signature.
