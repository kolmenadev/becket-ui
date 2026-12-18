import { defineRecipe } from '@pandacss/dev';
import { filledGradient, outlineGradient } from './gradientStyles';

export const badge: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'badge',
  description: 'Non-interactive status chip (Badge)',
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    fontWeight: 'bold',
    letterSpacing: 'wide',
    lineHeight: 'tight',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--beckui-label-border, transparent)',
    bg: 'var(--beckui-label-bg, transparent)',
    color: 'var(--beckui-label-color, inherit)',
    verticalAlign: 'middle',
    userSelect: 'none',
    // text-overflow reaches only a block's own text, not the box's anonymous flex item, so the
    // component wraps its children in a span that truncates at the inline end.
    '& > span': { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
    textTransform: 'uppercase',
  },
  variants: {
    size: {
      sm: { fontSize: 'xs', px: '2', py: '1' },
      md: { fontSize: 'xs', px: '3', py: '1' },
      lg: { fontSize: 'sm', px: '3', py: '2' },
    },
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
    gradient: {
      false: {},
      true: {},
    },
  },
  compoundVariants: [
    {
      gradient: true,
      css: {
        ...filledGradient('var(--beckui-label-gradient, {gradients.primary})'),
        color: 'var(--beckui-label-color, {colors.textOnBrand})',
      },
    },
    {
      variant: 'outline',
      gradient: true,
      css: {
        ...outlineGradient('var(--beckui-label-gradient, {gradients.primary})'),
        color: 'var(--beckui-label-color, {colors.accent})',
        textTransform: 'uppercase',
      },
    },
  ],
  defaultVariants: {
    size: 'md',
    variant: 'neutral',
    radius: 'full',
    gradient: false,
  },
});
