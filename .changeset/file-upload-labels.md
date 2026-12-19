---
"@becket-ui/react": minor
---

Breaking: FileUpload takes its strings in one `labels` prop, like Pagination. Move `buttonLabel` to
`labels.button`, `dropLabel` to `labels.drop`, `listLabel` to `labels.list`, `removeLabel` to
`labels.remove`, `formatError` to `labels.error` and `formatSize` to `labels.size`, e.g.
`labels={{ button: 'Elegir archivo', list: 'Archivos elegidos' }}`. The six props are gone, with the
same English defaults.

Components: FileUpload.
