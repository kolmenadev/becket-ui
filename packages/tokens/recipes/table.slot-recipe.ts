import { defineSlotRecipe } from '@pandacss/dev';

import { focusRing, focusRingVisible } from './controlStyles';

export const table: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'table',
  description: 'Semantic table slots',
  slots: ['container', 'root', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'],
  base: {
    // WCAG 1.4.10 lets a wide data table scroll sideways, but only the table: this scrolls, the page
    // doesn't. Focusable, so keyboard users can scroll it; the ring is the tab panel's.
    container: {
      overflowX: 'auto',
      // A start-aligned flex column sizes the container to the table; the cap keeps it at the parent's width.
      maxInlineSize: '100%',
      ...focusRing,
      _focusVisible: focusRingVisible,
    },
    root: {
      width: '100%',
      borderCollapse: 'collapse',
      fontFamily: 'sans',
      fontSize: 'sm',
      color: 'text',
    },
    caption: {
      captionSide: 'bottom',
      pt: 'sm',
      color: 'muted',
      fontSize: 'xs',
      textAlign: 'start',
    },
    thead: {
      borderBottomWidth: '1px',
      borderBottomStyle: 'solid',
      borderColor: 'borderControl',
      // In a collapsed table a row's border wins over its group's, so the rule under the header is
      // the last header row's.
      '& > tr:last-child': { borderColor: 'borderControl' },
      // Here, not on the th slot: a row header in the body or the footer keeps the text color. Only
      // the header rows' own cells, so a table nested in a header cell keeps its row headers too.
      '& > tr > th': { color: 'muted' },
    },
    tbody: {},
    tfoot: {
      borderTopWidth: '1px',
      borderTopStyle: 'solid',
      borderColor: 'border',
    },
    tr: {
      borderBottomWidth: '1px',
      borderBottomStyle: 'solid',
      borderColor: 'border',
    },
    th: {
      textAlign: 'start',
      fontWeight: 'medium',
      px: 3,
      py: 2,
    },
    td: {
      px: 3,
      py: 2,
    },
  },
  variants: {
    align: {
      // No default variant: a cell without `align` inherits it, so a row or a wrapper can align its
      // cells. The th slot already starts in the base.
      start: { td: { textAlign: 'start' } },
      end: {
        th: { textAlign: 'end' },
        td: { textAlign: 'end' },
      },
    },
    size: {
      sm: {
        root: { fontSize: 'xs' },
        th: { px: 2, py: 1 },
        td: { px: 2, py: 1 },
      },
      md: {
        root: { fontSize: 'sm' },
      },
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
