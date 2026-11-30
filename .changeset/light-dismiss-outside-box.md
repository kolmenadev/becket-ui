---
"@becket-ui/react": patch
---

Components: `Dialog` and `Drawer` now close on a click only when it lands outside their box, such
as on the backdrop. A click in their own padding no longer closes them and discards input, and a
click made from the keyboard never does.
