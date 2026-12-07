import { defineRecipe } from '@pandacss/dev';
import { filledGradient, outlineGradient } from './gradientStyles';
import { buttonSizeStyles } from './density';

export const button: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'button',
  description: 'The styles for the Button component',
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    fontWeight: 'bold',
    paddingInline: 'var(--beckui-button-px-md)',
    paddingBlock: 'var(--beckui-button-py-md)',
    // Only what a state changes: `all` would also animate width and every color during a theme switch.
    transition: 'background-color 0.2s, border-color 0.2s, color 0.2s, box-shadow 0.2s',
    gap: 'sm',
    width: 'auto',
    maxWidth: '100%',
    boxSizing: 'border-box',
    // WCAG 2.5.8: a literal, so density can't lower it.
    minWidth: '24px',
    minHeight: '24px',
    _focusVisible: { outline: '2px solid transparent', outlineOffset: '2px', boxShadow: 'outline' },
    _disabled: { opacity: 0.6, cursor: 'not-allowed' },
  },
  variants: {
    variant: {
      primary: {
        backgroundColor: 'primary',
        color: 'neutral.900',
        _hover: { backgroundColor: 'primaryHover' },
      },
      secondary: {
        backgroundColor: 'secondary',
        color: 'neutral.900',
        _hover: { backgroundColor: 'secondaryHover' },
      },
      neutral: {
        backgroundColor: 'neutral.800',
        color: 'neutral.50',
        _hover: {
          backgroundColor: 'neutral.700',
        },
        _light: {
          backgroundColor: 'neutral.200',
          color: 'neutral.900',
          _hover: {
            backgroundColor: 'neutral.300',
          },
        },
      },
      outline: {
        borderWidth: '2px',
        borderStyle: 'solid',
        borderColor: 'accent',
        color: 'accent',
        backgroundColor: 'transparent',
        _hover: { backgroundColor: 'neutral.800' },
        _light: {
          _hover: { backgroundColor: 'neutral.100' },
        },
      },
    },
    size: buttonSizeStyles,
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
    fullWidth: {
      true: { width: '100%' },
      false: {},
    },
  },
  compoundVariants: [
    {
      variant: 'primary',
      withGradient: true,
      css: {
        ...filledGradient('{gradients.primary}'),
        color: 'neutral.900',
        _hover: {
          backgroundImage: '{gradients.primaryHover}',
        },
      },
    },
    {
      variant: 'secondary',
      withGradient: true,
      css: {
        ...filledGradient('{gradients.secondary}'),
        color: 'neutral.900',
      },
    },
    {
      variant: 'neutral',
      withGradient: true,
      css: {
        ...filledGradient('{gradients.neutral}'),
        color: 'neutral.900',
      },
    },
    {
      variant: 'outline',
      withGradient: true,
      css: {
        ...outlineGradient('{gradients.primary}'),
        color: 'accent',
      },
    },
  ],
  defaultVariants: {
    variant: 'outline',
    size: 'md',
    radius: 'md',
    withGradient: false,
    fullWidth: false,
  },
});
