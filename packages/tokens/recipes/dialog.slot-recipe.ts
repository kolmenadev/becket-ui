import { defineSlotRecipe } from '@pandacss/dev';

import { focusRing, focusRingVisible, forcedColorsEdge } from './controlStyles';

export const dialog: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'dialog',
  description: 'Native dialog overlay with header, body, and footer slots',
  slots: ['root', 'header', 'body', 'footer', 'title', 'close'],
  base: {
    root: {
      // Panda preflight sets margin: 0, which removes UA dialog centering.
      position: 'fixed',
      inset: '0',
      margin: 'auto',
      height: 'fit-content',
      width: 'calc(100% - {spacing.8})',
      maxWidth: 'md',
      maxHeight: 'calc(100% - {spacing.8})',
      overflow: 'auto',
      p: 'md',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: 'border',
      borderRadius: 'lg',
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
      // Avoids a one-word last line in a narrow panel; browsers without it wrap as usual.
      textWrap: 'pretty',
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
      ...forcedColorsEdge,
    },
  },
});
