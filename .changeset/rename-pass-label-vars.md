---
"@becket-ui/react": minor
---

Components: Badge, Tag.

Breaking: `Tag` and `Badge` set their colors inline as `--beckui-label-bg`, `--beckui-label-border`,
`--beckui-label-color` and `--beckui-label-gradient` (were `--mav-label-*`, undocumented), with no
alias. Use `customColors` to change them.
