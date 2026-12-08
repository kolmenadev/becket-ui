---
"@becket-ui/react": patch
---

Components: Dialog, Drawer. They warn once in development when they open with no accessible name: pass `title`, `aria-label` or `aria-labelledby`, or render a `DialogTitle`/`DrawerTitle`.
