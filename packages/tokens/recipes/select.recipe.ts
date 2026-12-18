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
    // The arrow is 5/8 of the type-scale size wide (a Fibonacci ratio) and is split into two
    // halves; one property keeps the size, position and RTL position in step.
    '--beckui-select-arrow': 'calc({fontSizes.md} * 5 / 8 / 2)',
    backgroundImage:
      'linear-gradient(45deg, transparent 50%, {colors.muted} 50%), linear-gradient(135deg, {colors.muted} 50%, transparent 50%)',
    backgroundRepeat: 'no-repeat',
    backgroundPosition:
      'calc(100% - {spacing.3} - var(--beckui-select-arrow)) center, calc(100% - {spacing.3}) center',
    backgroundSize: 'var(--beckui-select-arrow) var(--beckui-select-arrow)',
    // background-position has no logical value, so RTL swaps the offset by hand (MAV-218).
    // :dir() reads the element's resolved direction (own dir, dir=auto, nearest ancestor), not an ancestor attribute.
    // A bare length is measured from the left edge.
    '&:dir(rtl)': {
      backgroundPosition: '{spacing.3} center, calc({spacing.3} + var(--beckui-select-arrow)) center',
    },
  },
  variants: {
    // The end padding sits in the size variant, because the variant's `paddingInline` outranks the
    // base: the field padding plus the arrow's inset and width, so a long value ends before the arrow.
    size: {
      sm: {
        ...controlSizeVariants.sm,
        paddingInlineEnd: 'calc(var(--beckui-field-px-sm) + {spacing.3} + var(--beckui-select-arrow) * 2)',
      },
      md: {
        ...controlSizeVariants.md,
        paddingInlineEnd: 'calc(var(--beckui-field-px-md) + {spacing.3} + var(--beckui-select-arrow) * 2)',
      },
      lg: {
        ...controlSizeVariants.lg,
        paddingInlineEnd: 'calc(var(--beckui-field-px-lg) + {spacing.3} + var(--beckui-select-arrow) * 2)',
      },
    },
    invalid: controlInvalidVariants,
  },
  defaultVariants: {
    size: 'md',
    invalid: false,
  },
});
