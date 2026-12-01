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
    borderColor: 'border',
    bg: 'surface',
    color: 'text',
    fontSize: 'xs',
    fontWeight: 'medium',
    lineHeight: 'tight',
    boxShadow: 'md',
    pointerEvents: 'none',
    whiteSpace: 'normal',
    textAlign: 'start',
    _light: {
      bg: 'neutral.100',
      borderColor: 'neutral.300',
    },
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
