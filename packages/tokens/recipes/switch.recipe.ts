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
      bg: 'neutral.600',
      transition: 'background 0.15s ease',
      _light: {
        bg: 'neutral.300',
      },
    },
    thumb: {
      width: 'calc(var(--beckui-switch-height) * 5 / 8)',
      height: 'calc(var(--beckui-switch-height) * 5 / 8)',
      insetInlineStart: 'calc(var(--beckui-switch-height) * 3 / 16)',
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
