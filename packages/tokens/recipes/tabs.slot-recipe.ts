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
      // A long list scrolls instead of the page (WCAG 1.4.10). Hidden, not auto, on the block axis:
      // nothing should ever scroll the list up and down. A scroller clips at its border, so a tab
      // can't overlap the line below with a negative margin; the underline sits on top of it.
      overflowX: 'auto',
      overflowY: 'hidden',
      borderBottomWidth: '1px',
      borderBottomStyle: 'solid',
      borderColor: 'border',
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
      // Inside the tab, because the scrolling list clips anything outside it: a 2px ring with a 2px
      // canvas gap to the tab's edge, clear of the underline. An outline, so forced colors keep it.
      _focusVisible: {
        outlineWidth: '2px',
        outlineStyle: 'solid',
        outlineColor: 'focusRing',
        outlineOffset: '-4px',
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
