import { defineSlotRecipe } from '@pandacss/dev';

import { focusRing, focusRingVisible } from './controlStyles';

export const tabs: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'tabs',
  description: 'ARIA tabs with list, tab, and panel slots',
  slots: ['root', 'list', 'tab', 'panel'],
  base: {
    // A block, not a flex column: Safari sizes a flex or grid item that scrolls sideways without its
    // classic horizontal scrollbar, which then covers the bottom of every tab until something lays
    // the page out again. The panel's top margin stands in for the gap.
    root: {
      display: 'flow-root',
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
      // A gray underline on hover, so a hovered tab doesn't read as half-selected next to the
      // selected tab's indicator underline.
      '&:not([aria-selected="true"])': {
        _hover: { color: 'text', borderBottomColor: 'borderControl' },
      },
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
      ...focusRing,
      // Inside the tab, because the scrolling list clips anything outside it: a 2px ring with a 2px
      // canvas gap to the tab's edge, clear of the underline.
      _focusVisible: { ...focusRingVisible, outlineOffset: '-4px' },
      _disabled: {
        opacity: 0.6,
        cursor: 'not-allowed',
      },
    },
    panel: {
      marginBlockStart: 'md',
      fontFamily: 'sans',
      fontSize: 'md',
      color: 'text',
      ...focusRing,
      _focusVisible: focusRingVisible,
    },
  },
});
