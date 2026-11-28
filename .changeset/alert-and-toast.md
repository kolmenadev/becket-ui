---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
"@becket-ui/mcp": minor
---

Adds Alert and Toast.

- `Alert` is an inline notice for `info`, `success`, `warning` and `danger`, with an icon of its own
  shape, an optional title, actions and a dismiss button. It's `role="status"` unless you pass
  `role="alert"` for an urgent error.
- `ToastProvider` and `useToast()` show toasts in a notifications region that is on the page from
  the first render. Toasts are announced politely (`danger` assertively and kept until dismissed),
  pause while hovered or focused, never take focus, and skip their entrance animation when reduced
  motion is on. Showing a toast again with the same `id` replaces it and restarts its countdown.
- New glyph: `ErrorIcon`.
