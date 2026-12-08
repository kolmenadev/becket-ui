---
"@becket-ui/react": minor
---

Components: Dialog, Drawer. Add `DialogDescription` and `DrawerDescription`. When one is rendered,
it describes the dialog instead of the whole body, so a form body is no longer read aloud as the
description when the dialog opens. Without one, the body still describes the dialog until 1.0
(MAV-223).
