export const colors = {
  brand: {
    becketYellow: { value: 'oklch(0.75 0.15 78)' },
    hiveSage: { value: 'oklch(0.70 0.13 125)' },
    combAmber: { value: 'oklch(0.63 0.16 48)' },
  },
  primary: { value: '{colors.brand.becketYellow}' },
  secondary: { value: '{colors.brand.hiveSage}' },
  tertiary: { value: '{colors.brand.combAmber}' },
  primaryHover: {
    value: 'color-mix(in oklch, {colors.primary} 88%, white)',
  },
  secondaryHover: {
    value: 'color-mix(in oklch, {colors.secondary} 88%, white)',
  },
  neutral: {
    50: { value: 'oklch(0.96 0.012 78)' },
    100: { value: 'oklch(0.94 0.012 78)' },
    200: { value: 'oklch(0.89 0.012 75)' },
    300: { value: 'oklch(0.84 0.012 72)' },
    400: { value: 'oklch(0.75 0.012 70)' },
    500: { value: 'oklch(0.65 0.012 65)' },
    600: { value: 'oklch(0.55 0.014 62)' },
    700: { value: 'oklch(0.45 0.014 60)' },
    800: { value: 'oklch(0.35 0.015 60)' },
    900: { value: 'oklch(0.22 0.015 60)' },
  },
  black: { value: 'oklch(20% 0 0)' },
  white: { value: 'oklch(99% 0 0)' },
  // The `deprecated` note shows in the CSS variable API report and the MCP's get_theme (MAV-364, D19 B).
  lightBackground: {
    value: '{colors.neutral.50}',
    deprecated:
      'Use `background`, whose light value is the same. Removed in the last breaking 0.x release before 1.0-rc.1.',
  },
  lightText: {
    value: '{colors.neutral.900}',
    deprecated:
      'Use `text`, whose light value is the same. Removed in the last breaking 0.x release before 1.0-rc.1.',
  },
};

// `_dark` repeats `base` so Panda also emits a [data-theme='dark'] block: a dark region nested in a light page has to reset what the light block set above it.
export const semanticColors = {
  background: {
    value: {
      base: '{colors.neutral.900}',
      _dark: '{colors.neutral.900}',
      _light: '{colors.neutral.50}',
    },
  },
  text: {
    value: {
      base: '{colors.neutral.50}',
      _dark: '{colors.neutral.50}',
      _light: '{colors.neutral.900}',
    },
  },
  /** neutral.600 sits at 4.33:1 on the light canvas; light uses a slightly darker gray (≥ 4.5:1). */
  muted: {
    value: {
      base: '{colors.neutral.300}',
      _dark: '{colors.neutral.300}',
      _light: 'oklch(0.53 0.014 62)',
    },
  },
  /** Overlay / control fill (dialog, field, menu). Cards keep their own surfaces. */
  surface: {
    value: {
      base: '{colors.neutral.800}',
      _dark: '{colors.neutral.800}',
      _light: '{colors.white}',
    },
  },
  // Decorative dividers and card outlines: no contrast minimum (WCAG 1.4.11 exempts them), so dark
  // can sit a step from the canvas. Control outlines that identify a control use borderControl.
  border: {
    value: {
      base: '{colors.neutral.700}',
      _dark: '{colors.neutral.700}',
      _light: '{colors.neutral.200}',
    },
  },
  borderControl: {
    value: {
      base: '{colors.neutral.500}',
      _dark: '{colors.neutral.500}',
      _light: '{colors.neutral.600}',
    },
  },
  surfaceRaised: {
    value: {
      base: '{colors.neutral.800}',
      _dark: '{colors.neutral.800}',
      _light: '{colors.white}',
    },
  },
  surfaceSubtle: {
    value: {
      base: '{colors.neutral.800}',
      _dark: '{colors.neutral.800}',
      _light: '{colors.neutral.50}',
    },
  },
  // Dark is a step above `surface`, so a hovered item on a menu or popover still shows.
  surfaceHover: {
    value: {
      base: '{colors.neutral.700}',
      _dark: '{colors.neutral.700}',
      _light: '{colors.neutral.100}',
    },
  },
  fillNeutral: {
    value: {
      base: '{colors.neutral.800}',
      _dark: '{colors.neutral.800}',
      _light: '{colors.neutral.200}',
    },
  },
  fillNeutralHover: {
    value: {
      base: '{colors.neutral.700}',
      _dark: '{colors.neutral.700}',
      _light: '{colors.neutral.300}',
    },
  },
  textOnNeutral: {
    value: {
      base: '{colors.neutral.50}',
      _dark: '{colors.neutral.50}',
      _light: '{colors.neutral.900}',
    },
  },
  // The same in both themes: the brand fills don't change with the theme, so neither does their ink.
  textOnBrand: { value: '{colors.neutral.900}' },
  backdrop: { value: 'oklch(0 0 0 / 0.55)' },
  /**
   * Error text/borders. One red cannot pass 4.5:1 on both canvases — lighter on
   * dark, darker on light. Never alias a brand hue.
   */
  danger: {
    value: {
      base: 'oklch(0.76 0.16 25)',
      _dark: 'oklch(0.76 0.16 25)',
      _light: 'oklch(0.48 0.20 25)',
    },
  },
  /**
   * Status colors, like `danger`: text, icons and filled status chips (which put `background` ink
   * on them). Each passes 4.5:1 on `background` and `surface` in both themes, so dark uses a
   * lighter shade and light a darker one.
   * Warning is a lighter orange than combAmber, clear of brand gold.
   */
  warning: {
    value: {
      base: 'oklch(0.74 0.16 42)',
      _dark: 'oklch(0.74 0.16 42)',
      _light: 'oklch(0.52 0.14 42)',
    },
  },
  /** Hue 165, clear of hiveSage at 125. */
  success: {
    value: {
      base: 'oklch(0.71 0.14 165)',
      _dark: 'oklch(0.71 0.14 165)',
      _light: 'oklch(0.50 0.12 165)',
    },
  },
  /** Neutral notices. Hue 250, clear of every brand hue and of link yellow. */
  info: {
    value: {
      base: 'oklch(0.72 0.12 250)',
      _dark: 'oklch(0.72 0.12 250)',
      _light: 'oklch(0.50 0.13 250)',
    },
  },
  /**
   * Sage on canvas (outline Button / Badge / Tag). Filled secondary stays
   * `colors.secondary` — one lightness cannot reach 4.5:1 on both canvases.
   */
  accent: {
    value: {
      base: 'oklch(0.86 0.12 125)',
      _dark: 'oklch(0.86 0.12 125)',
      _light: 'oklch(0.38 0.14 125)',
    },
  } /**
   * Link text. Brand yellow and sage read on dark, but fall to about 2:1 on the light
   * canvas, so light uses darker shades of the same hues (≥ 4.5:1 on background and surface).
   */,
  link: {
    value: {
      base: '{colors.primary}',
      _dark: '{colors.primary}',
      _light: 'oklch(0.54 0.12 70)',
    },
  },
  linkHover: {
    value: {
      // Same as primaryHover (88% primary + white), written out so contrast can be checked.
      base: 'oklch(0.78 0.13 78)',
      _dark: 'oklch(0.78 0.13 78)',
      _light: 'oklch(0.46 0.11 70)',
    },
  },
  linkVisited: {
    value: {
      // A step lighter than secondary so it also clears 4.5:1 on the dark surface.
      base: 'oklch(0.72 0.12 125)',
      _dark: 'oklch(0.72 0.12 125)',
      _light: 'oklch(0.52 0.09 125)',
    },
  },
  /**
   * Focus ring and checked-state marks (Switch track, Tabs underline, Steps ring, Spinner arc,
   * Checkbox and Radio fills). Non-text, so 3:1 on `background` and `surface` (WCAG 1.4.11);
   * brand yellow only gets there on dark.
   */
  focusRing: {
    value: {
      base: '{colors.primary}',
      _dark: '{colors.primary}',
      _light: 'oklch(0.54 0.12 70)',
    },
  },
  indicator: {
    value: {
      base: '{colors.primary}',
      _dark: '{colors.primary}',
      _light: 'oklch(0.54 0.12 70)',
    },
  },
  /** Check mark, radio dot and switch thumb on `indicator`: 7.65:1 on dark, 5.05:1 on light. */
  textOnIndicator: {
    value: {
      base: '{colors.neutral.900}',
      _dark: '{colors.neutral.900}',
      _light: '{colors.white}',
    },
  },
};

/**
 * Fibonacci steps of one unit. Override `--beckui--spacing-unit` to make all of Becket denser or
 * roomier; `--beckui--spacing-text-unit` does the same for spacing inside running text.
 */
export const spacing = {
  unit: { value: '0.25rem' },
  0: { value: '0rem' },
  1: { value: 'calc({spacing.unit} * 1)' },
  2: { value: 'calc({spacing.unit} * 2)' },
  3: { value: 'calc({spacing.unit} * 3)' },
  5: { value: 'calc({spacing.unit} * 5)' },
  8: { value: 'calc({spacing.unit} * 8)' },
  13: { value: 'calc({spacing.unit} * 13)' },
  21: { value: 'calc({spacing.unit} * 21)' },
  34: { value: 'calc({spacing.unit} * 34)' },
  xs: { value: '{spacing.1}' },
  sm: { value: '{spacing.2}' },
  md: { value: '{spacing.3}' },
  lg: { value: '{spacing.5}' },
  xl: { value: '{spacing.8}' },
  '2xl': { value: '{spacing.13}' },
  /** Em-based, so it grows with the text it sits in (Prose, Code, Kbd, List). */
  'text-unit': { value: '0.25em' },
  'text-1': { value: 'calc({spacing.text-unit} * 1)' },
  'text-2': { value: 'calc({spacing.text-unit} * 2)' },
  'text-3': { value: 'calc({spacing.text-unit} * 3)' },
  'text-5': { value: 'calc({spacing.text-unit} * 5)' },
  'text-8': { value: 'calc({spacing.text-unit} * 8)' },
  'text-13': { value: 'calc({spacing.text-unit} * 13)' },
};

/** Fibonacci sizes share the spacing unit, so density overrides resize boxes too. */
export const sizes = {
  0: { value: '0rem' },
  1: { value: 'calc({spacing.unit} * 1)' },
  2: { value: 'calc({spacing.unit} * 2)' },
  3: { value: 'calc({spacing.unit} * 3)' },
  5: { value: 'calc({spacing.unit} * 5)' },
  8: { value: 'calc({spacing.unit} * 8)' },
  13: { value: 'calc({spacing.unit} * 13)' },
  21: { value: 'calc({spacing.unit} * 21)' },
  34: { value: 'calc({spacing.unit} * 34)' },
  55: { value: 'calc({spacing.unit} * 55)' },
  /** Default form-control width (~200px at 16px root). */
  field: { value: '12.5rem' },
  /** Prose line length. Panda 2's default is 60ch; Becket keeps the 65ch measure it shipped with. */
  prose: { value: '65ch' },
  // Panel widths: Drawer (xs), Toast (sm) and Dialog (md).
  xs: { value: '20rem' },
  sm: { value: '24rem' },
  md: { value: '28rem' },
  // Container max widths.
  '3xl': { value: '48rem' },
  '5xl': { value: '64rem' },
  '6xl': { value: '72rem' },
  '7xl': { value: '80rem' },
};

/** Fibonacci 1, 2, 3, 5 × 0.25rem (4, 8, 12, 20px at a 16px root), in rem so they follow text size. */
export const radii = {
  none: { value: '0rem' },
  sm: { value: '0.25rem' },
  md: { value: '0.5rem' },
  lg: { value: '0.75rem' },
  xl: { value: '1.25rem' },
  full: { value: '9999px' },
};

export const fonts = {
  sans: { value: "'Inter', 'Roboto', 'Helvetica Neue', Arial, sans-serif" },
  mono: { value: "'JetBrains Mono', 'Menlo', 'Consolas', 'monospace'" },
};

/**
 * The type scale as ratios of one base size. Override `--beckui--font-sizes-base` to resize all
 * text. The `text-*` steps are the same ratios in em, for text sized relative to its parent
 * (inline code, Prose headings).
 */
export const fontSizes = {
  base: { value: '1rem' },
  xs: { value: 'calc({fontSizes.base} * 0.75)' },
  sm: { value: 'calc({fontSizes.base} * 0.875)' },
  md: { value: 'calc({fontSizes.base} * 1)' },
  lg: { value: 'calc({fontSizes.base} * 1.25)' },
  xl: { value: 'calc({fontSizes.base} * 1.5)' },
  '2xl': { value: 'calc({fontSizes.base} * 2)' },
  '3xl': { value: 'calc({fontSizes.base} * 3)' },
  '4xl': { value: 'calc({fontSizes.base} * 3.75)' },
  '5xl': { value: 'calc({fontSizes.base} * 4.5)' },
  '6xl': { value: 'calc({fontSizes.base} * 6)' },
  'text-xs': { value: '0.75em' },
  'text-sm': { value: '0.875em' },
  'text-md': { value: '1em' },
  'text-lg': { value: '1.25em' },
  'text-xl': { value: '1.5em' },
  'text-2xl': { value: '2em' },
};

// Badge's uppercase label.
export const letterSpacings = {
  wide: { value: '0.025em' },
};

export const fontWeights = {
  normal: { value: '400' },
  medium: { value: '500' },
  bold: { value: '700' },
};

export const lineHeights = {
  normal: { value: '1.5' },
  tight: { value: '1.25' },
  loose: { value: '1.75' },
};

export const shadows = {
  sm: { value: '0 1px 3px 0 oklch(0% 0 0 / 0.08)' },
  md: { value: '0 3px 6px 0 oklch(0% 0 0 / 0.12)' },
  lg: { value: '0 8px 16px 0 oklch(0% 0 0 / 0.16)' },
  /** Readable on dark surfaces (black sm/md/lg wash out). */
  elevated: {
    value: '0 12px 32px oklch(0% 0 0 / 0.55), 0 0 0 1px oklch(100% 0 0 / 0.08)',
  },
  // Becket's recipes draw focus with a native outline in `focusRing` instead (`focusRing` in
  // recipes/controlStyles.ts); the token stays only for apps that still read it.
  outline: {
    value: '0 0 0 2px var(--beckui--colors-background), 0 0 0 4px {colors.focusRing}',
    deprecated:
      'Build the focus ring from the `focusRing` color (THEMING.md). Removed in the last breaking 0.x release before 1.0-rc.1.',
  },
};

// Black shadows wash out on dark surfaces, so dark takes `elevated` and light the lighter steps.
export const semanticShadows = {
  raised: {
    value: { base: '{shadows.elevated}', _dark: '{shadows.elevated}', _light: '{shadows.md}' },
  },
  overlay: {
    value: { base: '{shadows.elevated}', _dark: '{shadows.elevated}', _light: '{shadows.lg}' },
  },
};

export const gradients = {
  primary: {
    value: 'linear-gradient(to right, {colors.primary}, {colors.tertiary})',
  },
  primaryHover: {
    value: 'linear-gradient(to right, {colors.primaryHover}, {colors.tertiary})',
  },
  secondary: {
    value: 'linear-gradient(to right, {colors.primary}, {colors.secondary})',
  },
  neutral: {
    value: 'linear-gradient(to right, {colors.neutral.100}, {colors.neutral.200})',
  },
  // Gradient text, not a fill: `link` is the amber that reads on the canvas in each theme (it is
  // `primary` in dark), so both stops reach 3:1 on background and surface for large text.
  text: {
    value: 'linear-gradient(to right, {colors.link}, {colors.tertiary})',
  },
};

export const keyframes = {
  spin: {
    from: { transform: 'rotate(0deg)' },
    to: { transform: 'rotate(360deg)' },
  },
  toastIn: {
    from: { opacity: '0', transform: 'translateY(var(--beckui--spacing-3))' },
    to: { opacity: '1', transform: 'none' },
  },
};

export const breakpoints = {
  sm: '30rem',
  md: '48rem',
  lg: '62rem',
  xl: '80rem',
  '2xl': '96rem',
};
