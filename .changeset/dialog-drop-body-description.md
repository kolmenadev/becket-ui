---
"@becket-ui/react": minor
---

Components: Dialog, Drawer.

Breaking: a Dialog or Drawer is no longer described by its body (MAV-355). Only a
`DialogDescription` or `DrawerDescription` sets `aria-describedby`, so a screen reader doesn't read a
whole form aloud when the dialog opens. To migrate, put a short `<DialogDescription>` (or
`<DrawerDescription>`) first in the body if the dialog needs a description. `DialogBody` and
`DrawerBody` keep a consumer `id` but no longer generate one.
