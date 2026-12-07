import { defineRecipe } from '@pandacss/dev';

// Typed explicitly: TypeScript infers this recipe's config through Panda's internal RecipeConfig,
// which it can't name in a declaration; defineRecipe's own return type is public (MAV-156).
export const heading: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'heading',
  description: 'The styles for the Heading component',
  base: {
    fontFamily: 'sans',
    fontWeight: 'bold',
    color: 'text',
    lineHeight: 'tight',
  },
  variants: {
    size: {
      sm: { fontSize: 'sm' },
      md: { fontSize: 'md' },
      lg: { fontSize: 'lg' },
      xl: { fontSize: 'xl' },
      '2xl': { fontSize: '2xl' },
      '3xl': { fontSize: '3xl' },
      '4xl': { fontSize: '4xl' },
      '5xl': { fontSize: '5xl' },
      '6xl': { fontSize: '6xl' },
    },
    gradient: {
      false: {},
      true: {},
    },
  },
  compoundVariants: [
    {
      gradient: true,
      // Large bold text only: the end stop reaches 3:1, not 4.5:1. Smaller headings stay solid.
      size: ['xl', '2xl', '3xl', '4xl', '5xl', '6xl'],
      css: {
        display: 'inline',
        color: 'transparent',
        backgroundImage: '{gradients.text}',
        backgroundClip: 'text',
        WebkitBackgroundClip: 'text',
        // Forced colors drop the gradient and keep `color: transparent`, so the heading vanishes.
        // `background: none` resets `background-clip`; the webkit clip is a separate property.
        _highContrast: {
          background: 'none',
          WebkitBackgroundClip: 'border-box',
          color: 'CanvasText',
          WebkitTextFillColor: 'currentColor',
        },
      },
    },
  ],
  defaultVariants: {
    size: 'xl',
    gradient: false,
  },
});
