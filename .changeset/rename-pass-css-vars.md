---
"@becket-ui/tokens": minor
---

Components: Avatar, Badge, Button, Card, Link, Pagination, Steps, Switch, Tag.

Breaking: the 1.0 rename pass for CSS variables and recipe keys.

- `--becket-switch-height` is now `--beckui-switch-height`. Until 1.0-rc.1 the recipe still reads a
  `--becket-switch-height` you set.
- `--becket-avatar-size` is now `--beckui-avatar-size`, with the same fallback until 1.0-rc.1.
- `--becket-steps-marker` is now `--beckui-steps-marker`, with the same fallback until 1.0-rc.1.
- `--becket-pagination-py` is now `--beckui-pagination-py`, with the same fallback until 1.0-rc.1.
- The `tag` and `badge` recipes read `--beckui-label-bg`, `--beckui-label-border`,
  `--beckui-label-color` and `--beckui-label-gradient` (were `--mav-label-*`), with no alias.
- Recipes `button`, `tag`, `badge`, `link` and `card`: variant key `visual` is now `variant`, with
  no alias. A direct call such as `button({ visual: 'primary' })` becomes
  `button({ variant: 'primary' })`, `variantMap.visual` becomes `variantMap.variant`, and the
  generated classes change from `--visual_*` to `--variant_*`.
- Recipes `button`, `tag` and `badge`: variant key `borderRadius` is now `radius`, with no alias:
  `button({ radius: 'full' })`, `variantMap.radius`, classes `--radius_*`.
