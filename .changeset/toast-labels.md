---
"@becket-ui/react": minor
---

Breaking: `ToastProvider`'s `label` and `dismissLabel` props are gone. Pass the same strings in
`labels`: `label="Avisos"` becomes `labels={{ region: 'Avisos' }}`, and `dismissLabel="Cerrar"`
becomes `labels={{ dismiss: 'Cerrar' }}`. Each toast's dismiss button is now named "Dismiss", not
"Dismiss notification", like Alert's: update tests and selectors that look for the old name.

Components: Toast.
