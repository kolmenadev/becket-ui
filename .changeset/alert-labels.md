---
"@becket-ui/react": minor
---

Breaking: `Alert`'s `dismissLabel` and `statusLabel` props are gone. Pass the same strings in
`labels`: `dismissLabel="Cerrar"` becomes `labels={{ dismiss: 'Cerrar' }}`, and
`statusLabel="Aviso"` becomes `labels={{ status: 'Aviso' }}`. The defaults are unchanged.

Components: Alert.
