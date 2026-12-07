---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
---

Components: Link. `variant="muted"` keeps its underline inside running text, where it differs from the body text by color alone (WCAG 1.4.1). Inside `nav`, `ul` and `ol` it stays without an underline until hover. An app with a muted link in a paragraph will see the underline; wrap navigation in `nav` or a list to keep the old look.
