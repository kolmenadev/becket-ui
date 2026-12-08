---
"@becket-ui/react": patch
---

Components: Dialog, Drawer. A consumer `id` on `DialogTitle`, `DialogBody`, `DialogDescription` (or
the Drawer parts) is kept, and the dialog's `aria-labelledby` or `aria-describedby` now points at
it. Before, it replaced the generated id and left the dialog with no accessible name or description
(MAV-356).
