import { defineRecipe } from '@pandacss/dev';
import { controlChrome, controlInvalidVariants, controlSizeVariants } from './controlStyles';

// Typed explicitly: TypeScript infers this recipe's config through Panda's internal RecipeConfig,
// which it can't name in a declaration; defineRecipe's own return type is public (MAV-156).
export const selectRecipe: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'select',
  description: 'Native select. Label / helper / error live on Field.',
  base: {
    ...controlChrome,
    appearance: 'none',
    cursor: 'pointer',
    // Two half-triangles meet in a down arrow: a data URI can't reference a theme token, gradients can.
    // Each half is a quarter of the type-scale size, so the arrow is as wide as the old chevron
    // glyph (half of its box); one property keeps the size, position and RTL position in step.
    '--beckui-select-arrow': 'calc({fontSizes.md} / 4)',
    backgroundImage:
      'linear-gradient(45deg, transparent 50%, {colors.muted} 50%), linear-gradient(135deg, {colors.muted} 50%, transparent 50%)',
    backgroundRepeat: 'no-repeat',
    backgroundPosition:
      'calc(100% - {spacing.3} - var(--beckui-select-arrow)) center, calc(100% - {spacing.3}) center',
    backgroundSize: 'var(--beckui-select-arrow) var(--beckui-select-arrow)',
    paddingInlineEnd: '8',
    // background-position has no logical value, so RTL swaps the offset by hand (MAV-218).
    // :dir() reads the element's resolved direction (own dir, dir=auto, nearest ancestor), not an ancestor attribute.
    // A bare length is measured from the left edge.
    '&:dir(rtl)': {
      backgroundPosition: '{spacing.3} center, calc({spacing.3} + var(--beckui-select-arrow)) center',
    },
  },
  variants: {
    size: controlSizeVariants,
    invalid: controlInvalidVariants,
  },
  defaultVariants: {
    size: 'md',
    invalid: false,
  },
});
