import { defineRecipe } from '@pandacss/dev';
import { controlChrome, controlInvalidVariants, controlSizeVariants } from './controlStyles';

/** Native text input styles. Label / helper / error live on Field. */
export const textFieldRecipe: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'textField',
  description: 'Styles for the TextField / FieldControl input',
  base: controlChrome,
  variants: {
    // Combobox's toggle takes 28px at the end (24px at {spacing.1}, combobox.slot-recipe.ts), so
    // its input reserves the field padding plus {spacing.8}, the next step up: the scale has no 28px.
    // It's in the size variant because nothing else outranks the variant's own `paddingInline`.
    size: {
      sm: {
        ...controlSizeVariants.sm,
        '&[role=combobox]': { paddingInlineEnd: 'calc(var(--beckui-field-px-sm) + {spacing.8})' },
      },
      md: {
        ...controlSizeVariants.md,
        '&[role=combobox]': { paddingInlineEnd: 'calc(var(--beckui-field-px-md) + {spacing.8})' },
      },
      lg: {
        ...controlSizeVariants.lg,
        '&[role=combobox]': { paddingInlineEnd: 'calc(var(--beckui-field-px-lg) + {spacing.8})' },
      },
    },
    invalid: controlInvalidVariants,
  },
  defaultVariants: {
    size: 'md',
    invalid: false,
  },
});
