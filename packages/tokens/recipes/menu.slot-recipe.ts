import { defineSlotRecipe } from '@pandacss/dev';

import { focusRing, focusRingVisible } from './controlStyles';

export const menu: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'menu',
  description: 'Menu button: a trigger button and an auto popover',
  slots: ['root', 'trigger', 'content', 'item'],
  base: {
    root: {
      display: 'inline-block',
    },
    trigger: {
      cursor: 'pointer',
      fontFamily: 'sans',
      fontWeight: 'medium',
      fontSize: 'sm',
      px: 3,
      py: 2,
      minWidth: '24px',
      minHeight: '24px',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: 'borderControl',
      borderRadius: 'md',
      backgroundColor: 'surface',
      color: 'text',
      ...focusRing,
      _focusVisible: focusRingVisible,
    },
    content: {
      // The popover's UA styles center it in the viewport (inset 0, margin auto). Anchor positioning
      // places it under the trigger instead, start-aligned, and flips it where it doesn't fit; Menu
      // places it from JS in an engine without anchor positioning.
      // anchor() insets, not position-area: in the top layer the containing block is the viewport,
      // whose direction isn't the menu's, and Firefox 160 places `span-self-inline-end` at the
      // viewport's start under dir="rtl". self-start is the trigger's start in the menu's direction.
      insetBlockStart: 'anchor(end)',
      insetInlineStart: 'anchor(self-start)',
      insetBlockEnd: 'auto',
      insetInlineEnd: 'auto',
      marginInline: '0',
      marginBlockEnd: '0',
      // Only the start margin: flip-block swaps it to the end, so the gap stays on the trigger's side.
      marginBlockStart: '1',
      positionTryFallbacks: 'flip-block, flip-inline, flip-block flip-inline',
      color: 'text',
      minWidth: '34',
      p: '1',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: 'border',
      borderRadius: 'md',
      backgroundColor: 'surface',
      boxShadow: 'raised',
    },
    item: {
      display: 'block',
      width: '100%',
      textAlign: 'start',
      appearance: 'none',
      border: 'none',
      background: 'transparent',
      color: 'text',
      fontFamily: 'sans',
      fontSize: 'sm',
      px: 3,
      py: 2,
      minHeight: '24px',
      borderRadius: 'sm',
      cursor: 'pointer',
      _hover: { backgroundColor: 'surfaceHover' },
      ...focusRing,
      _focusVisible: focusRingVisible,
      _disabled: {
        opacity: 0.6,
        cursor: 'not-allowed',
      },
    },
  },
});
