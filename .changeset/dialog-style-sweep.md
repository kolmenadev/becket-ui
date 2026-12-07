---
"@becket-ui/react": patch
---

Components: Dialog, Drawer. Internal cleanup with no change in the rendered output. The unexported helper types `DialogRole`, `DrawerRole` and `DrawerPlacement` no longer appear in the declaration file; the `role` and `placement` props keep the same values.
