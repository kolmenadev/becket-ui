import { fieldSizeStyles } from './density';

/** Shared chrome for native text input, select, and textarea. */
export const controlChrome = {
  width: '100%',
  fontFamily: 'sans',
  color: 'text',
  backgroundColor: 'surface',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'neutral.500',
  borderRadius: 'md',
  outline: 'none',
  // WCAG 2.5.8: a literal, so density can't lower it.
  minHeight: '24px',
  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  _placeholder: { color: 'muted' },
  // Forced colors repaint the border in one system color and drop the shadow, so only an outline
  // tells the focused field apart.
  _focusVisible: {
    borderColor: 'focusRing',
    outline: '2px solid transparent',
    outlineOffset: '2px',
    boxShadow: 'outline',
  },
  _disabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  _light: {
    borderColor: 'neutral.400',
    _focusVisible: {
      borderColor: 'focusRing',
      outline: '2px solid transparent',
      outlineOffset: '2px',
      boxShadow: 'outline',
    },
  },
};

// Checkbox and Radio, each in both themes. The fill and image that mark them checked are dropped or
// repainted in forced colors; Highlight stays, and each control adds its glyph as a shape.
export const checkedHighContrast = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'Highlight',
  borderColor: 'Highlight',
  color: 'HighlightText',
  backgroundImage: 'none',
};

export const controlSizeVariants = fieldSizeStyles;

export const controlInvalidVariants = {
  true: {
    borderColor: 'danger',
    _focusVisible: {
      borderColor: 'danger',
      outline: '2px solid transparent',
      outlineOffset: '2px',
      boxShadow: 'outline',
    },
  },
  false: {},
};
