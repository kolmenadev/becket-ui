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
    backgroundPosition:
      'calc(100% - {spacing.3} - var(--beckui-select-arrow)) center, calc(100% - {spacing.3}) center',
    backgroundSize: 'var(--beckui-select-arrow) var(--beckui-select-arrow)',
    // background-position has no logical value, so RTL swaps the offset by hand (MAV-218).
    // :dir() reads the element's resolved direction (own dir, dir=auto, nearest ancestor), not an ancestor attribute.
    // Vite's CSS minifier (Lightning CSS) rewrites :dir() to a list of :lang(), so the attribute has to
    // match too: on the select itself or on an ancestor, but not across an ltr or auto region.
    // A bare length is measured from the left edge.
    '&:is(:dir(rtl), [dir="rtl"], [dir="rtl"] *:not([dir], [dir="rtl"] [dir]:not([dir="rtl"]) *))': {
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
