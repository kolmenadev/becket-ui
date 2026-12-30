import { defineSlotRecipe } from '@pandacss/dev';

import { focusRing, focusRingVisible } from './controlStyles';

export const pagination: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'pagination',
  description: 'Page links for a paged list, with previous and next',
  slots: ['root', 'list', 'link', 'ellipsis'],
  base: {
    list: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: '1',
      margin: 0,
      padding: 0,
      listStyle: 'none',
    },
    link: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 'xs',
      // Square page numbers at the button's height, so they line up with buttons beside them.
      minWidth: 'calc(1lh + 2 * var(--beckui-pagination-py))',
      // WCAG 2.5.8 floor, in case a theme shrinks the button density.
      minHeight: '24px',
      paddingInline: 'var(--beckui-pagination-py)',
      paddingBlock: 'var(--beckui-pagination-py)',
      borderRadius: 'md',
      color: 'text',
      fontFamily: 'sans',
      fontWeight: 'medium',
      lineHeight: 'normal',
      fontVariantNumeric: 'tabular-nums',
      textDecoration: 'none',
      ...focusRing,
      _focusVisible: focusRingVisible,
      // Hover is scoped to plain page links: Panda 2 sorts selectors, so a later override on the
      // current or unavailable link can't be relied on to win.
      '&[href]:not([aria-current="page"])': {
        _hover: { backgroundColor: 'surfaceHover' },
      },
      // The selected fill Tabs, Checkbox and Radio use, with its own ink. Hover underlines the
      // number and leaves the fill: a theme can put the ink on either side of the fill, so no
      // shade of it keeps the number's contrast in every theme.
      '&[aria-current="page"]': {
        backgroundColor: 'indicator',
        color: 'textOnIndicator',
        _hover: { textDecoration: 'underline' },
        // Forced colors drop the indicator fill. A Highlight fill is how Windows marks the selected
        // or current item, and it leaves the outline free for the focus ring (WCAG 2.4.7). The
        // underline marks the page without color.
        _highContrast: {
          forcedColorAdjust: 'none',
          backgroundColor: 'Highlight',
          color: 'HighlightText',
          textDecoration: 'underline',
          // forced-color-adjust: none also keeps the ring's token color, so this names the system
          // color Chrome repaints the other links' ring to. The 2px offset leaves a Canvas gap
          // between the ring and the fill.
          outlineColor: 'Highlight',
          // The hover fill above would show through, since nothing repaints it here.
          _hover: { backgroundColor: 'Highlight' },
        },
      },
      // Previous on the first page and Next on the last render without an href.
      '&:not([href])': { color: 'muted', cursor: 'default' },
    },
    ellipsis: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 'calc(1lh + 2 * var(--beckui-pagination-py))',
      color: 'muted',
      lineHeight: 'normal',
    },
  },
  variants: {
    size: {
      // Same block padding as Button, so a page link and a button of one size are equally tall.
      sm: {
        root: {
          '--beckui-pagination-py': 'var(--beckui-button-py-sm)',
        },
        link: { fontSize: 'sm' },
        ellipsis: { fontSize: 'sm' },
      },
      md: {
        root: {
          '--beckui-pagination-py': 'var(--beckui-button-py-md)',
        },
        link: { fontSize: 'md' },
        ellipsis: { fontSize: 'md' },
      },
    },
  },
  defaultVariants: { size: 'md' },
});
