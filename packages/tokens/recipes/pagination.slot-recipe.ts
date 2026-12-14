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
      // Brand fill takes `textOnBrand` ink: cream on yellow fails AA.
      '&[aria-current="page"]': {
        backgroundColor: 'primary',
        color: 'textOnBrand',
        _hover: { backgroundColor: 'primaryHover' },
        // The fill disappears in forced colors. An inset outline and an underline don't.
        _highContrast: {
          outline: '2px solid Highlight',
          outlineOffset: '-2px',
          textDecoration: 'underline',
          // The inset outline matches the base focus rule's specificity and comes later, so focus
          // would change nothing (WCAG 2.4.7). On focus the outline moves out to the ring's offset;
          // the underline still marks the page.
          _focusVisible: { outlineOffset: '2px' },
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
