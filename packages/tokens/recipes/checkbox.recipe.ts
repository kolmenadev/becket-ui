import { defineSlotRecipe } from '@pandacss/dev';

import { checkedHighContrast, focusRing, focusRingVisible } from './controlStyles';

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
            // A mask only reads the shape's alpha, so the stroke color is arbitrary; `textOnIndicator` paints it.
            maskImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M3.5 8.2 6.6 11.2 12.5 4.8' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
            maskSize: '80%',
          },
          // Forced colors repaint `indicator` as one system color, so the checked box would match
          // the empty one. Highlight stays, and the masked check takes a system color: a text glyph
          // would get a Canvas backplate painted over the fill and vanish (MAV-465).
          _highContrast: {
            ...checkedHighContrast,
            '&::after': { backgroundColor: 'HighlightText' },
          },
        },
      },
      // After `_checked`, so a checked input that is also indeterminate shows the dash, as the
      // native control does.
      _indeterminate: {
        '& + *': {
          color: 'textOnIndicator',
          backgroundColor: 'indicator',
          borderColor: 'indicator',
          '&::after': {
            content: '""',
            display: 'block',
            width: '100%',
            height: '100%',
            backgroundColor: 'currentColor',
            maskImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M4 8h8' stroke='black' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E\")",
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
            maskSize: '80%',
          },
          // As for the check: Highlight stays, and the dash takes a system color.
          _highContrast: {
            ...checkedHighContrast,
            '&::after': { backgroundColor: 'HighlightText' },
          },
        },
      },
      _focusVisible: {
        // The native input is clipped to 1px, so the outline goes on the drawn box next to it.
        '& + *': focusRingVisible,
      },
      // Not `_invalid`: it matches `:invalid` too, which paints every required box that is still
      // unchecked danger before the user has done anything.
      '&[aria-invalid=true]': {
        '& + *': {
          borderColor: 'danger',
        },
      },
    },
    indicator: {
      // At rest here, on the element the focus rule above widens.
      ...focusRing,
      flexShrink: 0,
      boxSizing: 'border-box',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: 'borderControl',
      borderRadius: 'sm',
      backgroundColor: 'surfaceRaised',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center',
      backgroundSize: '80%',
      pointerEvents: 'none',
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
      // Tight is the md box's height (20px at 16px text), so the box centres on the first line of a wrapped label.
      lineHeight: 'tight',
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
