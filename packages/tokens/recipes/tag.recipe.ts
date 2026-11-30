import { defineRecipe } from '@pandacss/dev';
import { filledGradient, outlineGradient } from './gradientStyles';
import { tagSizeStyles } from './density';

export const tag: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'tag',
  description: 'Non-interactive metadata chip (Tag)',
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontWeight: 'medium',
    lineHeight: 'tight',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--beckui-label-border, transparent)',
    bg: 'var(--beckui-label-bg, transparent)',
    color: 'var(--beckui-label-color, inherit)',
    verticalAlign: 'middle',
    userSelect: 'none',
  },
  variants: {
    size: tagSizeStyles,
    variant: {
      primary: {},
      secondary: {},
      neutral: {},
      outline: {},
      success: {},
      warning: {},
      danger: {},
      info: {},
    },
    radius: {
      none: { borderRadius: 'none' },
      sm: { borderRadius: 'sm' },
      md: { borderRadius: 'md' },
      lg: { borderRadius: 'lg' },
      xl: { borderRadius: 'xl' },
      full: { borderRadius: 'full' },
    },
    withGradient: {
      false: {},
      true: {},
    },
  },
  compoundVariants: [
    {
      withGradient: true,
      css: {
        ...filledGradient('var(--beckui-label-gradient, {gradients.primary})'),
      },
    },
    {
      variant: 'outline',
      withGradient: true,
      css: {
        ...outlineGradient('var(--beckui-label-gradient, {gradients.primary})'),
        color: 'var(--beckui-label-color, {colors.accent})',
      },
    },
  ],
  defaultVariants: {
    size: 'md',
    variant: 'neutral',
    radius: 'full',
    withGradient: false,
  },
});
