---
"@becket-ui/react": patch
---

Components: Toast. While a modal `Dialog` or `Drawer` is open, toasts render inside it, so they are
announced and their buttons can take focus: the page behind a modal is inert, the top layer
included. Toasts still showing when the modal closes stay visible and reachable.
