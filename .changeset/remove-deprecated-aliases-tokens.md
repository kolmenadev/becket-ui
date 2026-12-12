---
"@becket-ui/tokens": minor
---

Breaking: every tokens alias deprecated for 1.0 is removed (MAV-288, D19 B). The migration guide,
`docs/migrate/0.8-to-1.0.md`, lists each one.

Components: Avatar, Pagination, Steps, Switch.

| Removed | Use instead |
| --- | --- |
| `BECKET_PREFIX` (`@becket-ui/tokens/preset`) | `becketPrefix` |
| `BECKET_PUBLIC_COLOR_KEYS` (`@becket-ui/tokens/theme`) | `becketPublicColorKeys` |
| `BECKET_PUBLIC_NEUTRAL_STEPS` (`@becket-ui/tokens/theme`) | `becketPublicNeutralSteps` |
| `advisories` in the `checkBecketThemeContrast` report | `knownGaps` |
| `--becket-switch-height`, `--becket-avatar-size`, `--becket-steps-marker`, `--becket-pagination-py` | `--beckui-switch-height`, `--beckui-avatar-size`, `--beckui-steps-marker`, `--beckui-pagination-py` |
