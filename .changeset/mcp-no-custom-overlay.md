---
"@becket-ui/mcp": patch
---

Components: none. `review_usage` flags a hand-built modal (`role="dialog"`, `role="alertdialog"`,
`aria-modal` or a raw `<dialog>`) and points to `Dialog` or `Drawer`. `position: fixed` is an
advisory, since a sticky bar can be right (MAV-371).
