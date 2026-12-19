---
"@becket-ui/react": patch
---

Components: Toast. While a modal `Dialog` or `Drawer` is open, toasts render inside it, so they are
announced and their buttons can take focus: the page behind a modal is inert, the top layer
included. Toasts still showing when the modal closes, or when it is removed from the page, stay
visible and reachable. On the client the notifications region now lives in a node at the end of
`<body>`, which moves into the open modal and back, so the region takes the page's theme, not that
of a `data-theme` element around the provider.
