---
"@becket-ui/react": minor
"@becket-ui/tokens": minor
---

Components: Tooltip now meets WCAG 1.4.13 Content on Hover or Focus. The tip takes pointer events, so
the pointer can move from the trigger onto it, with a 100ms grace gap, and it stays open. Scroll and
resize no longer close it while the trigger is hovered or focused: it follows the trigger instead.
Escape closes only the tip, so inside a Dialog the first Escape closes the tip and the second the
Dialog. The tip is always rendered, hidden while closed, and the trigger keeps `aria-describedby`
pointing at it, so the description is there before `delayMs` has passed. Inside a Dialog the tip
renders in the dialog instead of the body, so it shows above the top layer.
