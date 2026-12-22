---
"@becket-ui/tokens": patch
---

Plain text now uses the theme's `fonts.sans`, and `code`, `kbd`, `samp` and `pre` use `fonts.mono`.
The reset read `--global-font-body` and `--global-font-mono`, which nothing set, so text outside
Becket's headings and some components fell back to the system font. Both are now set on `:root`
from the font tokens. An app that sets them itself, or sets `font-family` on `body`, keeps its own.
