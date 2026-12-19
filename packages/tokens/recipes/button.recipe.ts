import { defineRecipe } from '@pandacss/dev';
import { focusRing, focusRingVisible, forcedColorsEdge } from './controlStyles';
import { buttonSizeStyles } from './density';
import { filledGradient, outlineGradient } from './gradientStyles';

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
    transition: 'background-color 0.2s, border-color 0.2s, color 0.2s, outline-width 0.2s, outline-offset 0.2s',
    _motionReduce: { transition: 'background-color 0.2s, border-color 0.2s, color 0.2s' },
    gap: 'sm',
    width: 'auto',
    maxWidth: '100%',
    boxSizing: 'border-box',
    // WCAG 2.5.8: a literal, so density can't lower it.
    minWidth: '24px',
    minHeight: '24px',
    ...focusRing,
    _focusVisible: focusRingVisible,
    _disabled: { opacity: 0.6, cursor: 'not-allowed' },
  },
  variants: {
    variant: {
      primary: {
        backgroundColor: 'primary',
        color: 'textOnBrand',
        _hover: { backgroundColor: 'primaryHover' },
        ...forcedColorsEdge,
      },
      secondary: {
        backgroundColor: 'secondary',
        color: 'textOnBrand',
        _hover: { backgroundColor: 'secondaryHover' },
        ...forcedColorsEdge,
      },
      neutral: {
        backgroundColor: 'fillNeutral',
        color: 'textOnNeutral',
        // In dark the fill is the surface color, so the ring shows where the button is. Inset adds no size;
        // 2px like the outline variant, so it reads as a button and not as a 1px field border (DESIGN.md).
        boxShadow: 'inset 0 0 0 2px {colors.borderControl}',
        _hover: {
          backgroundColor: 'fillNeutralHover',
        },
        ...forcedColorsEdge,
      },
      outline: {
        borderWidth: '2px',
        borderStyle: 'solid',
        borderColor: 'accent',
        color: 'accent',
        backgroundColor: 'transparent',
        _hover: { backgroundColor: 'surfaceHover' },
      },
      // The outline look in `danger`: DESIGN.md keeps status colors off button fills.
      danger: {
        borderWidth: '2px',
        borderStyle: 'solid',
        borderColor: 'danger',
        color: 'danger',
        backgroundColor: 'transparent',
        // The label turns to `text`: `danger` on `surfaceHover` is 3.1:1 in dark, under the 4.5:1 a label
        // needs. That is enough for the border, which stays and keeps the button marked.
        _hover: { backgroundColor: 'surfaceHover', color: 'text' },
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
    gradient: {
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
      gradient: true,
      css: {
        ...filledGradient('{gradients.primary}'),
        color: 'textOnBrand',
        _hover: {
          backgroundImage: '{gradients.primaryHover}',
        },
        // The gradient's 0px border comes later in the CSS than the variant's edge.
        ...forcedColorsEdge,
      },
    },
    {
      variant: 'secondary',
      gradient: true,
      css: {
        ...filledGradient('{gradients.secondary}'),
        color: 'textOnBrand',
        _hover: {
          backgroundImage: '{gradients.secondaryHover}',
        },
        ...forcedColorsEdge,
      },
    },
    {
      variant: 'neutral',
      gradient: true,
      css: {
        ...filledGradient('{gradients.neutral}'),
        // The neutral gradient is a fixed light gray in both themes, so it takes the ink that is fixed too.
        color: 'textOnBrand',
        ...forcedColorsEdge,
      },
    },
    {
      variant: 'outline',
      gradient: true,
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
    gradient: false,
    fullWidth: false,
  },
});
