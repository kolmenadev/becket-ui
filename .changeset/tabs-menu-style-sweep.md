---
"@becket-ui/react": patch
---

Components: Tabs, Menu. Internal cleanup with no change in the rendered output or behavior. The unexported helper types `TabProps`, `TabPanelProps` and `MenuItemProps` no longer appear in the declaration file; the props keep the same values.
