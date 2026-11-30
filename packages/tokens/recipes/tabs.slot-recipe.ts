import { defineSlotRecipe } from '@pandacss/dev';

export const tabs: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'tabs',
  description: 'ARIA tabs with list, tab, and panel slots',
  slots: ['root', 'list', 'tab', 'panel'],
  base: {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 'md',
    },
    list: {
      display: 'flex',
      gap: '1',
      borderBottomWidth: '1px',
      borderBottomStyle: 'solid',
      borderColor: 'neutral.700',
      _light: { borderColor: 'border' },
    },
    tab: {
      appearance: 'none',
      border: 'none',
      background: 'transparent',
      color: 'muted',
      fontFamily: 'sans',
      fontWeight: 'medium',
      fontSize: 'sm',
      px: 3,
      py: 2,
      minHeight: '24px',
      cursor: 'pointer',
      borderBottomWidth: '2px',
      borderBottomStyle: 'solid',
      borderBottomColor: 'transparent',
      mb: '-1px',
      _hover: { color: 'text' },
      '&[aria-selected="true"]': {
        color: 'text',
        borderBottomColor: 'indicator',
        // Unselected tabs stay 2px. The extra width carries the state; Highlight stays when forced
        // colors repaint both borders to one system color.
        _highContrast: {
          borderBottomWidth: '4px',
          borderBottomColor: 'Highlight',
        },
      },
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
    panel: {
      fontFamily: 'sans',
      fontSize: 'md',
      color: 'text',
      _focusVisible: {
        outline: '2px solid transparent',
        outlineOffset: '2px',
        boxShadow: 'outline',
      },
    },
  },
});
