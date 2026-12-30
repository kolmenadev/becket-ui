---
"@becket-ui/react": patch
---

Components: Toast. While a modal `Dialog` or `Drawer` is open, toasts render inside it (the one on
top, if several are open), so they are announced and their buttons can take focus: the page behind a
modal is inert, the top layer included. Toasts still showing when the modal closes, or when it is
removed from the page, stay visible and reachable, and the live lists stay mounted, so their timers
don't restart.
