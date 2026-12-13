---
"@becket-ui/tokens": minor
---

Breaking: 0.12.0 removes the tokens aliases deprecated in 0.10.0 (MAV-288, D19 B). The migration
guide, `docs/migrate/0.8-to-1.0.md`, lists each one under "When each deprecated name is removed".

Components: Avatar, Pagination, Steps, Switch.

| Removed | Use instead |
| --- | --- |
| `BECKET_PREFIX` (`@becket-ui/tokens/preset`) | `becketPrefix` |
| `BECKET_PUBLIC_COLOR_KEYS` (`@becket-ui/tokens/theme`) | `becketPublicColorKeys` |
| `BECKET_PUBLIC_NEUTRAL_STEPS` (`@becket-ui/tokens/theme`) | `becketPublicNeutralSteps` |
| `advisories` in the `checkBecketThemeContrast` report | `knownGaps` |
| `--becket-switch-height`, `--becket-avatar-size`, `--becket-steps-marker`, `--becket-pagination-py` | `--beckui-switch-height`, `--beckui-avatar-size`, `--beckui-steps-marker`, `--beckui-pagination-py` |
