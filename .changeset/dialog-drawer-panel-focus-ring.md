---
"@becket-ui/tokens": patch
---

Components: Dialog, Drawer. When focus starts on the panel itself (no field sits outside the
footer), the panel shows Becket's 2px `focusRing` outline on `:focus-visible`, drawn 4px inside its
edge so the viewport can't clip a Drawer's ring, instead of the browser's own `auto` ring. It has no
outline at rest, and forced colors keep it.
