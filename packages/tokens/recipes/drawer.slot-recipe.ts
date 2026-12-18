import { defineSlotRecipe } from '@pandacss/dev';

import { focusRing, focusRingVisible } from './controlStyles';

export const drawer: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'drawer',
  description: 'Side overlay built on native dialog',
  slots: ['root', 'header', 'body', 'footer', 'title', 'close'],
  base: {
    root: {
      maxHeight: '100%',
      height: '100%',
      overflow: 'auto',
      p: 'md',
      borderWidth: '0',
      backgroundColor: 'surface',
      color: 'text',
      boxShadow: 'overlay',
      // Focus lands on the panel when no field sits outside the footer. The ring goes inside it,
      // where nothing clips it: a Drawer meets the viewport edge. Same 2px gap as the tabs.
      ...focusRing,
      _focusVisible: { ...focusRingVisible, outlineOffset: '-4px' },
      '&::backdrop': {
        backgroundColor: 'backdrop',
      },
    },
    header: {
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 'sm',
      mb: 'md',
    },
    title: {
      fontFamily: 'sans',
      fontWeight: 'bold',
      fontSize: 'lg',
      lineHeight: 'tight',
      m: 0,
    },
    body: {
      fontFamily: 'sans',
      fontSize: 'md',
      lineHeight: 'normal',
    },
    footer: {
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: 'sm',
      mt: 'md',
    },
    close: {
      appearance: 'none',
      border: 'none',
      background: 'transparent',
      color: 'muted',
      cursor: 'pointer',
      fontSize: 'xl',
      lineHeight: '1',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      // WCAG 2.5.8 minimum target size, the one fixed pixel size allowed off the scale.
      minW: '24px',
      minH: '24px',
      p: '1',
      borderRadius: 'sm',
      _hover: { color: 'text' },
      ...focusRing,
      _focusVisible: focusRingVisible,
    },
  },
  variants: {
    placement: {
      start: {
        root: {
          width: 'xs',
          maxWidth: '100%',
          marginBlock: '0',
          marginInlineStart: '0',
          marginInlineEnd: 'auto',
          height: '100%',
          maxHeight: '100%',
        },
      },
      end: {
        root: {
          width: 'xs',
          maxWidth: '100%',
          marginBlock: '0',
          marginInlineStart: 'auto',
          marginInlineEnd: '0',
          height: '100%',
          maxHeight: '100%',
        },
      },
    },
  },
  defaultVariants: {
    placement: 'end',
  },
});
