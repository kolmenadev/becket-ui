---
"@becket-ui/tokens": minor
---

Breaking: the `switch` recipe draws its state from the native checkbox. The `checked` variant is
gone: `:checked` on the new `control` slot styles the track and thumb after it. The `wrap` slot is
gone too, because `root` is now the `<label>` that holds the control, track, thumb and label. Slots
are `root`, `control`, `track`, `thumb` and `label`. The focus ring is drawn around the track, and a
disabled Switch dims its label too, as a Checkbox does. The thumb has no shadow, and in forced
colors the thumb is `CanvasText` (`HighlightText` when on) and the on track `Highlight`. If you call
`switchRecipe({ checked })`, drop `checked` and render a checkbox with the `control` class before
the track.

Components: Switch.
