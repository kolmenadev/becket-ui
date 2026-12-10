import { defineRecipe } from '@pandacss/dev';

/** Floating label for hover/focus hints — generic DS primitive. */
export const tooltip: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'tooltip',
  description: 'Tooltip content bubble',
  base: {
    position: 'fixed',
    zIndex: 1000,
    maxWidth: '55',
    px: '2',
    py: '1',
    borderRadius: 'md',
    borderWidth: '1px',
    borderStyle: 'solid',
    // `surfaceSubtle`, not `surfaceHover`: in dark, `surfaceHover` is the `border` color and hid the edge.
    borderColor: 'border',
    bg: 'surfaceSubtle',
    color: 'text',
    fontSize: 'xs',
    fontWeight: 'medium',
    lineHeight: 'tight',
    boxShadow: 'md',
    whiteSpace: 'normal',
    textAlign: 'start',
  },
  variants: {
    placement: {
      top: {},
      bottom: {},
      left: {},
      right: {},
    },
  },
  defaultVariants: {
    placement: 'top',
  },
});
