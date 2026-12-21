import { fieldSizeStyles } from './density';

// The ring is a native outline, so forced colors keep it and the gap shows whatever is behind the
// control. Width 0 at rest, not a transparent color: forced colors repaint outline-color, so a
// transparent outline with a width would show around every control.
export const focusRing = {
  outlineStyle: 'solid',
  outlineColor: 'focusRing',
  outlineWidth: '0',
  outlineOffset: '0',
};

export const focusRingVisible = { outlineWidth: '2px', outlineOffset: '2px' };

// Forced colors drop fills and box-shadows, so a button without a border shows as plain text or a
// bare glyph (WCAG 1.4.11). A border only there keeps the normal-colors size.
export const forcedColorsEdge = {
  _highContrast: { borderWidth: '1px', borderStyle: 'solid', borderColor: 'ButtonText' },
};

/** Shared chrome for native text input, select, and textarea. */
export const controlChrome = {
  width: '100%',
  fontFamily: 'sans',
  color: 'text',
  backgroundColor: 'surface',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'borderControl',
  borderRadius: 'md',
  ...focusRing,
  // WCAG 2.5.8: a literal, so density can't lower it.
  minHeight: '24px',
  transition: 'border-color 0.15s ease, outline-width 0.15s ease, outline-offset 0.15s ease',
  _motionReduce: { transition: 'border-color 0.15s ease' },
  _placeholder: { color: 'muted' },
  // `[readonly]`, not `_readOnly`: `:read-only` also matches every select and every disabled input.
  // The fill is `background`, because `surfaceSubtle` equals `surface` in dark. The text keeps
  // `text`, unlike disabled: a read-only value still has to be read.
  '&[readonly]': { backgroundColor: 'background', borderColor: 'border' },
  // Forced colors repaint the border in one system color, so only the outline tells the focused
  // field apart.
  _focusVisible: {
    ...focusRingVisible,
    borderColor: 'focusRing',
  },
  _disabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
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
  // The variants layer outranks the base `_focusVisible`, so the border stays danger on focus too.
  true: { borderColor: 'danger' },
  false: {},
};
