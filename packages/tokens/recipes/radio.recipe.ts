import { defineSlotRecipe } from '@pandacss/dev';

import { checkedHighContrast, focusRing, focusRingVisible } from './controlStyles';

export const radio: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'radio',
  description: 'Native radio with visible control, label, optional description, and group',
  slots: ['group', 'legend', 'root', 'control', 'indicator', 'text', 'label', 'description'],
  base: {
    group: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 'sm',
      margin: 0,
      padding: 0,
      minWidth: 0,
      borderWidth: 0,
    },
    // The text style comes from the Field label recipe, which RadioGroup adds, so the legend matches
    // the labels of the other fields in a form. The margin is Field's gap below its label.
    legend: {
      padding: 0,
      marginBottom: '1',
      fontFamily: 'sans',
    },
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
          backgroundImage: 'radial-gradient(circle, {colors.textOnIndicator} 32%, transparent 34%)',
          // Forced colors drop the gradient and repaint `indicator` as one system color, so the
          // selected radio would match an empty one. Highlight stays, and the dot is a box in a
          // system color: a text glyph would get a Canvas backplate and vanish (MAV-465).
          _highContrast: {
            ...checkedHighContrast,
            '&::after': {
              content: '""',
              width: '50%',
              height: '50%',
              borderRadius: 'full',
              backgroundColor: 'HighlightText',
            },
          },
        },
      },
      _focusVisible: {
        // The native input is clipped to 1px, so the outline goes on the drawn circle next to it.
        '& + *': focusRingVisible,
      },
      _invalid: {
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
      borderRadius: 'full',
      backgroundColor: 'surfaceRaised',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center',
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
