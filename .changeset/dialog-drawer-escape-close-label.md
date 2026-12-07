---
"@becket-ui/react": minor
---

Components: Dialog, Drawer. Escape now asks the parent instead of closing the dialog itself: a controlled Dialog or Drawer closes only when `onOpenChange(false)` sets `open={false}`, so a parent can veto it (a "Discard changes?" confirm). Migration: controlled Dialog/Drawer: update `open` in `onOpenChange`; Escape no longer closes on its own. A development warning fires once when a controlled dialog stays open after Escape. Also: a consumer `onClose` is called (it was overwritten), a state-driven close no longer calls `onOpenChange` a second time, a consumer `aria-labelledby` or `aria-describedby` is merged with the title and body ids instead of being erased, the new `closeLabel` prop names the composed close button (default "Close"), and the default close glyph is `CloseIcon` with `aria-hidden` instead of the text "×".
