import { defineSlotRecipe } from '@pandacss/dev';

/** Generic on/off switch (track + thumb). No product-domain naming. */
export const switchRecipe: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'switch',
  description: 'Accessible switch control with track and thumb slots',
  slots: ['root', 'track', 'thumb', 'wrap', 'label'],
  base: {
    wrap: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 'sm',
    },
    label: {
      fontFamily: 'sans',
      fontSize: 'md',
      color: 'text',
      cursor: 'pointer',
    },
    root: {
      display: 'inline-flex',
      alignItems: 'center',
      flexShrink: 0,
      height: 'var(--beckui-switch-height)',
      minHeight: '24px',
      cursor: 'pointer',
      border: 'none',
      padding: 0,
      background: 'transparent',
      _focusVisible: {
        outline: '2px solid transparent',
        outlineOffset: '2px',
        boxShadow: 'outline',
      },
      _disabled: {
        opacity: 0.6,
        cursor: 'not-allowed',
      },
    },
    track: {
      // 8:5 track, 5:8 thumb: consecutive Fibonacci ratios (about the golden ratio).
      width: 'calc(var(--beckui-switch-height) * 8 / 5)',
      height: 'var(--beckui-switch-height)',
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      borderRadius: 'full',
      // `borderControl` is 3:1 on the canvases and the thumb is at least 4.7:1 on it in both themes; the
      // old pale fill measured 1.45:1 in light (MAV-212, FND-05). The border keeps the outline in forced colors.
      boxSizing: 'border-box',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: 'borderControl',
      bg: 'borderControl',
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
      boxShadow: 'sm',
      transition: 'transform 0.15s ease',
    },
  },
  variants: {
    // Each size sets the track height on the type scale; the rest is Fibonacci proportion.
    size: {
      // style-check keep: public API alias, removed in MAV-288 (the old variable still wins when set)
      sm: { root: { '--beckui-switch-height': 'var(--becket-switch-height, {fontSizes.lg})' } },
      md: { root: { '--beckui-switch-height': 'var(--becket-switch-height, {fontSizes.xl})' } },
      lg: { root: { '--beckui-switch-height': 'var(--becket-switch-height, {fontSizes.2xl})' } },
    },
    checked: {
      true: {
        track: {
          bg: 'indicator',
          borderColor: 'indicator',
        },
        // Track width minus thumb minus both insets: (8/5 - 5/8 - 3/8) of the height.
        // translateX is physical, so --becket-dir (theme-base.css) flips it in RTL (MAV-218).
        thumb: {
          transform: 'translateX(calc(var(--beckui-switch-height) * 3 / 5 * var(--becket-dir, 1)))',
        },
      },
      false: {},
    },
  },
  defaultVariants: {
    size: 'md',
    checked: false,
  },
});
