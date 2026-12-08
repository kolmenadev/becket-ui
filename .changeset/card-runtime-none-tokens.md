---
"@becket-ui/tokens": minor
---

Components: Card. The card recipe sets the size of the header gap, title and description as custom
properties on the root (`--beckui-card-header-gap`, `--beckui-card-title-size`,
`--beckui-card-description-size`), and the parts read them, so each part follows its nearest Card. A
part outside any Card gets the `md` size (MAV-82).
