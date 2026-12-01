import { defineSlotRecipe } from '@pandacss/dev';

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
      boxShadow: 'elevated',
      _light: {
        boxShadow: 'lg',
      },
      '&::backdrop': {
        backgroundColor: 'oklch(0% 0 0 / 0.55)',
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
      '& > *': {
        width: 'auto',
        flex: '0 1 auto',
      },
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
      _focusVisible: {
        outline: '2px solid transparent',
        outlineOffset: '2px',
        boxShadow: 'outline',
      },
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
