import { defineSlotRecipe } from '@pandacss/dev';

import { checkedHighContrast } from './controlStyles';

// A mask only reads the shape's alpha, so the stroke color is arbitrary; `textOnIndicator` paints it.
const checkMark =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M3.5 8.2 6.6 11.2 12.5 4.8' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

export const checkbox: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'checkbox',
  description: 'Native checkbox with visible control, label, and optional description',
  slots: ['root', 'control', 'indicator', 'text', 'label', 'description'],
  base: {
    root: {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'flex-start',
      gap: 'sm',
      minHeight: '24px',
      cursor: 'pointer',
      color: 'text',
      _disabled: { opacity: 0.6, cursor: 'not-allowed' },
    },
    control: {
      position: 'absolute',
      width: '1px',
      height: '1px',
      padding: 0,
      margin: '-1px',
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      whiteSpace: 'nowrap',
      borderWidth: 0,
      _checked: {
        '& + *': {
          backgroundColor: 'indicator',
          borderColor: 'indicator',
          '&::after': {
            content: '""',
            display: 'block',
            width: '100%',
            height: '100%',
            backgroundColor: 'textOnIndicator',
            maskImage: checkMark,
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
            maskSize: '80%',
          },
          // Forced colors repaint `indicator` as one system color, so the checked box would match
          // the empty one. Highlight stays, and the check is a glyph, not a masked color.
          _highContrast: {
            ...checkedHighContrast,
            '&::after': {
              content: '"✓"',
              width: 'auto',
              height: 'auto',
              backgroundColor: 'transparent',
              maskImage: 'none',
              color: 'currentColor',
              fontSize: 'sm',
              lineHeight: '1',
            },
          },
          _light: {
            backgroundColor: 'indicator',
            borderColor: 'indicator',
            // Light's selector outranks a media query, so the same cue has to be restated here.
            _highContrast: checkedHighContrast,
          },
        },
      },
      _focusVisible: {
        // The native input is clipped to 1px, so the outline goes on the drawn box next to it.
        '& + *': {
          outline: '2px solid transparent',
          outlineOffset: '2px',
          boxShadow: 'outline',
        },
      },
    },
    indicator: {
      flexShrink: 0,
      boxSizing: 'border-box',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: 'neutral.400',
      borderRadius: 'sm',
      backgroundColor: 'neutral.800',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center',
      backgroundSize: '80%',
      pointerEvents: 'none',
      _light: {
        backgroundColor: 'white',
        borderColor: 'neutral.500',
      },
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: '1',
      minWidth: 0,
    },
    label: {
      display: 'inline-flex',
      alignItems: 'center',
      fontFamily: 'sans',
      fontWeight: 'medium',
      lineHeight: '1',
    },
    description: {
      fontFamily: 'sans',
      color: 'muted',
      lineHeight: 'tight',
    },
  },
  variants: {
    size: {
      sm: {
        indicator: { width: '{fontSizes.md}', height: '{fontSizes.md}' },
        label: { fontSize: 'sm', minHeight: '{fontSizes.md}' },
        description: { fontSize: 'xs' },
      },
      md: {
        indicator: { width: '{fontSizes.lg}', height: '{fontSizes.lg}' },
        label: { fontSize: 'md', minHeight: '{fontSizes.lg}' },
        description: { fontSize: 'sm' },
      },
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
