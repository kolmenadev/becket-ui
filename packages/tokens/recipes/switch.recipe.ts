import { defineSlotRecipe } from '@pandacss/dev';

import { focusRing, focusRingVisible } from './controlStyles';

/** Generic on/off switch (track + thumb). No product-domain naming. */
export const switchRecipe: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'switch',
  description: 'Native checkbox switch with track, thumb and label slots',
  slots: ['root', 'control', 'track', 'thumb', 'label'],
  base: {
    root: {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 'sm',
      // The label is the target, so a track shorter than 24px still meets WCAG 2.5.8.
      minHeight: '24px',
      cursor: 'pointer',
      '&:has(> input:disabled)': {
        opacity: 0.6,
        cursor: 'not-allowed',
      },
    },
    control: {
      // Transparent, and the same box as the track, so the accessibility bounding box, touch
      // exploration and the hit area sit on the visible control (RFC Interactive primitives).
      position: 'absolute',
      insetInlineStart: 0,
      insetBlock: 0,
      marginBlock: 'auto',
      marginInline: 0,
      width: 'calc(var(--beckui-switch-height) * 8 / 5)',
      height: 'var(--beckui-switch-height)',
      appearance: 'none',
      opacity: 0,
      cursor: 'inherit',
      _checked: {
        '& + *': {
          bg: 'indicator',
          borderColor: 'indicator',
          // Forced colors repaint `indicator` as one system color, so the on track would match the off one.
          _highContrast: { bg: 'Highlight', borderColor: 'Highlight' },
        },
        // Track width minus thumb minus both insets: (8/5 - 5/8 - 3/8) of the height.
        // translateX is physical, so --becket-dir (theme-base.css) flips it in RTL (MAV-218).
        '& + * > *': {
          transform: 'translateX(calc(var(--beckui-switch-height) * 3 / 5 * var(--becket-dir, 1)))',
          // CanvasText on Highlight isn't a system pair, so the on thumb takes HighlightText.
          _highContrast: { bg: 'HighlightText' },
        },
      },
      _focusVisible: {
        // The input is transparent, so the ring goes on the track it covers.
        '& + *': focusRingVisible,
      },
    },
    track: {
      // At rest here, on the element the focus rule above widens.
      ...focusRing,
      // 8:5 track, 5:8 thumb: consecutive Fibonacci ratios (about the golden ratio).
      width: 'calc(var(--beckui-switch-height) * 8 / 5)',
      height: 'var(--beckui-switch-height)',
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      flexShrink: 0,
      borderRadius: 'full',
      // `borderControl` is 3:1 on the canvases and the thumb is at least 4.7:1 on it in both themes; the
      // old pale fill measured 1.45:1 in light (MAV-212, FND-05). The border keeps the outline in forced colors.
      boxSizing: 'border-box',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: 'borderControl',
      bg: 'borderControl',
      // Clicks fall through to the input under it.
      pointerEvents: 'none',
      transition: 'background 0.15s ease, border-color 0.15s ease',
    },
    thumb: {
      width: 'calc(var(--beckui-switch-height) * 5 / 8)',
      height: 'calc(var(--beckui-switch-height) * 5 / 8)',
      // Less the track border, so the inset from the outer edge stays 3/16 at both ends.
      insetInlineStart: 'calc(var(--beckui-switch-height) * 3 / 16 - 1px)',
      position: 'absolute',
      borderRadius: 'full',
      bg: 'textOnIndicator',
      // Forced colors repaint the fill as Canvas, the same as the off track, so the thumb would vanish.
      _highContrast: { bg: 'CanvasText' },
      transition: 'transform 0.15s ease',
    },
    label: {
      fontFamily: 'sans',
      fontSize: 'md',
      color: 'text',
    },
  },
  variants: {
    // Each size sets the track height on the type scale; the rest is Fibonacci proportion.
    size: {
      sm: { root: { '--beckui-switch-height': '{fontSizes.lg}' } },
      md: { root: { '--beckui-switch-height': '{fontSizes.xl}' } },
      lg: { root: { '--beckui-switch-height': '{fontSizes.2xl}' } },
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
