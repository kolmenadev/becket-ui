import { defineRecipe } from '@pandacss/dev';

/** Floating label for hover/focus hints — generic DS primitive. */
export const tooltip: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'tooltip',
  description: 'Tooltip content bubble',
  base: {
    // The tip is a popover in the top layer. The UA centers a popover with `inset: 0` and
    // `margin: auto` and gives it a border, padding and scrolling of its own; this places it instead.
    inset: 'auto',
    margin: '0',
    overflow: 'visible',
    maxWidth: '55',
    px: '2',
    py: '1',
    borderRadius: 'md',
    borderWidth: '1px',
    borderStyle: 'solid',
    // `surfaceSubtle`, not `surfaceHover`: in dark, `surfaceHover` is the `border` color and hid the edge.
    borderColor: 'border',
    bg: 'surfaceSubtle',
    color: 'text',
    // The tip renders right after its trigger, so it inherits the text styles around it (a bold,
    // uppercase or centered heading, a `pre`). Every inherited text property is set here.
    fontFamily: 'sans',
    fontSize: 'xs',
    fontWeight: 'medium',
    fontStyle: 'normal',
    lineHeight: 'tight',
    letterSpacing: 'normal',
    textTransform: 'none',
    whiteSpace: 'normal',
    textAlign: 'start',
    boxShadow: 'md',
    // Set only where the component found CSS anchor positioning; elsewhere it places the tip in JS.
    '&[data-anchored]': { margin: '2' },
    // Forced colors drop the shadow, so the border alone has to outline the tip.
    _highContrast: { borderColor: 'CanvasText' },
  },
  variants: {
    placement: {
      top: { '&[data-anchored]': { positionArea: 'top', positionTryFallbacks: 'flip-block' } },
      bottom: {
        '&[data-anchored]': { positionArea: 'bottom', positionTryFallbacks: 'flip-block' },
      },
      // `left` and `right` name the screen side, not the inline side (MAV-218), so the areas are physical.
      left: { '&[data-anchored]': { positionArea: 'left', positionTryFallbacks: 'flip-inline' } },
      right: { '&[data-anchored]': { positionArea: 'right', positionTryFallbacks: 'flip-inline' } },
    },
  },
  defaultVariants: {
    placement: 'top',
  },
});
