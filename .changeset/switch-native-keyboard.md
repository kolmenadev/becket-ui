---
"@becket-ui/react": patch
---

Components: Switch no longer handles `keydown` itself. The native button already toggles on Space and Enter, and Chrome 156 and Firefox 160 toggle exactly once per key press, so the extra handler only risked a double toggle. A `onKeyDown` you pass is still forwarded.
