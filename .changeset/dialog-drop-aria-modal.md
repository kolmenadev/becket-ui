---
"@becket-ui/react": patch
---

Components: Dialog, Drawer. No longer set `aria-modal`: a `<dialog>` opened with `showModal()` is
already modal to assistive technology, and the fallback without `showModal()` is not modal, so the
attribute must not claim it (MAV-354).
