---
"@becket-ui/tokens": patch
---

Components: Link. `checkBecketThemeContrast()` no longer measures `muted` against `text`, so the default theme has no known gaps left. A muted Link in running text keeps its underline, so color isn't its only cue (WCAG 1.4.1) and the 3:1 link-against-text minimum doesn't apply. No colors change.
