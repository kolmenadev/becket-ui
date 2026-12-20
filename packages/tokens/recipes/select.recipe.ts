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
    // Forced colors drop the gradients, so the browser draws its own arrow in the user's system colors.
    _highContrast: { appearance: 'auto' },
    // Two diagonal strokes meet in Combobox's chevron: a data URI can't reference a theme token, gradients can.
    // The stroke is as thick as the icon's, 2/24 of the type-scale size. Each edge fades from 1/48 to
    // 1/16 off the middle, because a hard gradient stop isn't antialiased and looks jagged at 1x.
    // The arrow is 5/8 of the type-scale size wide (a Fibonacci ratio) and is split into two
    // halves; one property keeps the size, position and RTL position in step.
    '--beckui-select-arrow': 'calc({fontSizes.md} * 5 / 8 / 2)',
    backgroundImage:
      'linear-gradient(45deg, transparent calc(50% - {fontSizes.md} / 16), {colors.muted} calc(50% - {fontSizes.md} / 48) calc(50% + {fontSizes.md} / 48), transparent calc(50% + {fontSizes.md} / 16)), linear-gradient(135deg, transparent calc(50% - {fontSizes.md} / 16), {colors.muted} calc(50% - {fontSizes.md} / 48) calc(50% + {fontSizes.md} / 48), transparent calc(50% + {fontSizes.md} / 16))',
    backgroundRepeat: 'no-repeat',
    // background-position has no logical value, so --becket-dir (theme-base.css) mirrors it in RTL
    // (MAV-218). The first half is drawn on the left in both directions, at
    // `100% - inset - half` in LTR and `inset` in RTL; the second is one half further right.
    backgroundPosition:
      'calc((1 + var(--becket-dir, 1)) / 2 * (100% - var(--beckui-select-arrow)) - var(--becket-dir, 1) * {spacing.3}) center, calc((1 + var(--becket-dir, 1)) / 2 * (100% - var(--beckui-select-arrow)) - var(--becket-dir, 1) * {spacing.3} + var(--beckui-select-arrow)) center',
    backgroundSize: 'var(--beckui-select-arrow) var(--beckui-select-arrow)',
  },
  variants: {
    // The end padding sits in the size variant, because the variant's `paddingInline` outranks the
    // base: the field padding plus the arrow's inset and width, so a long value ends before the arrow.
    size: {
      sm: {
        ...controlSizeVariants.sm,
        paddingInlineEnd:
          'calc(var(--beckui-field-px-sm) + {spacing.3} + var(--beckui-select-arrow) * 2)',
      },
      md: {
        ...controlSizeVariants.md,
        paddingInlineEnd:
          'calc(var(--beckui-field-px-md) + {spacing.3} + var(--beckui-select-arrow) * 2)',
      },
      lg: {
        ...controlSizeVariants.lg,
        paddingInlineEnd:
          'calc(var(--beckui-field-px-lg) + {spacing.3} + var(--beckui-select-arrow) * 2)',
      },
    },
    invalid: controlInvalidVariants,
  },
  defaultVariants: {
    size: 'md',
    invalid: false,
  },
});
