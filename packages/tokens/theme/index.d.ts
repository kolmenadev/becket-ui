/** @public */
export type BecketColorValue = string | { dark?: string; light?: string };

/** @public */
export type BecketThemeColors = {
  primary?: string;
  secondary?: string;
  tertiary?: string;
  primaryHover?: string;
  secondaryHover?: string;
  background?: BecketColorValue;
  text?: BecketColorValue;
  muted?: BecketColorValue;
  border?: BecketColorValue;
  danger?: BecketColorValue;
  accent?: BecketColorValue;
  /** Cards, dialogs and menus. */
  surface?: BecketColorValue;
  link?: BecketColorValue;
  linkHover?: BecketColorValue;
  linkVisited?: BecketColorValue;
  /** @deprecated Prefer `background: { light }`. Removed in 1.0. */
  lightBackground?: string;
  /** @deprecated Prefer `text: { light }`. Removed in 1.0. */
  lightText?: string;
  warning?: BecketColorValue;
  success?: BecketColorValue;
  /** Informational status, as in Badge and Tag `info`. */
  info?: BecketColorValue;
  /** Outline that shows where a control is: input, select, checkbox, radio, switch track. 3:1 on the canvases. */
  borderControl?: BecketColorValue;
  /** Focus ring around a focused control. 3:1 on the canvases. */
  focusRing?: BecketColorValue;
  /** Checked or selected mark: Checkbox, Radio, Switch track, Tabs underline. 3:1 on the canvases. */
  indicator?: BecketColorValue;
  /** Card fill raised above the canvas. */
  surfaceRaised?: BecketColorValue;
  /** Quiet panel fill: Box `subtle`, Card `subtle`. */
  surfaceSubtle?: BecketColorValue;
  /** Hovered row, menu item or outline Button. */
  surfaceHover?: BecketColorValue;
  /** Neutral Button, Tag and Badge fill. */
  fillNeutral?: BecketColorValue;
  /** Neutral Button fill on hover. */
  fillNeutralHover?: BecketColorValue;
  /** Label on `fillNeutral` and `fillNeutralHover`. */
  textOnNeutral?: BecketColorValue;
  /** Label on the primary, secondary and tertiary fills. */
  textOnBrand?: BecketColorValue;
  /** Dimmed layer behind a Dialog or Drawer; alpha is kept. */
  backdrop?: BecketColorValue;
  neutral?: Partial<
    Record<'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900', string>
  >;
};

/** @public */
export type BecketThemeRadii = Partial<
  Record<'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full', string>
>;

/**
 * `base` resizes all text: every step is a ratio of it.
 * @public
 */
export type BecketThemeFontSizes = Partial<
  Record<'base' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl', string>
>;

/**
 * `unit` (default 0.25rem) resizes every Fibonacci spacing and size step; `textUnit` (default
 * 0.25em) resizes spacing inside running text.
 * @public
 */
export type BecketThemeSpacing = Partial<Record<'unit' | 'textUnit' | 'xs' | 'sm' | 'md' | 'lg' | 'xl', string>>;

/** @public */
export type BecketDensityBox = { px?: string; py?: string };

/** @public */
export type BecketThemeDensity = {
  button?: Partial<Record<'sm' | 'md', BecketDensityBox>>;
  field?: Partial<Record<'sm' | 'md' | 'lg', BecketDensityBox>>;
  tag?: Partial<Record<'sm' | 'md' | 'lg', BecketDensityBox>>;
};

/** @public */
export type BecketTheme = {
  colors?: BecketThemeColors;
  radii?: BecketThemeRadii;
  fontSizes?: BecketThemeFontSizes;
  spacing?: BecketThemeSpacing;
  sizes?: { field?: string };
  fonts?: { sans?: string; mono?: string };
  density?: BecketThemeDensity;
};

/**
 * Unlayered `:root` / light-theme CSS. Import or inject after `@becket-ui/tokens/index.css`.
 * @public
 */
export function defineBecketTheme(config?: BecketTheme): string;

/** @public */
export const becketPublicColorKeys: readonly string[];
/** @public */
export const becketPublicNeutralSteps: readonly string[];

/**
 * @deprecated Use `becketPublicColorKeys`. Removed in 1.0.
 * @public
 */
export const BECKET_PUBLIC_COLOR_KEYS: readonly string[];
/**
 * @deprecated Use `becketPublicNeutralSteps`. Removed in 1.0.
 * @public
 */
export const BECKET_PUBLIC_NEUTRAL_STEPS: readonly string[];

/**
 * A color in OKLCH: lightness 0–1, chroma 0–~0.4, hue in degrees.
 * @public
 */
export type Oklch = { L: number; C: number; h: number };

/**
 * Parse hex, rgb(), hsl(), oklch() or a basic color name. Alpha is ignored. Null when unsupported.
 * @public
 */
export function parseColor(input: string): Oklch | null;
/**
 * WCAG 2 contrast ratio, 1–21. Throws on a color it can't read.
 * @public
 */
export function contrastRatio(foreground: string | Oklch, background: string | Oklch): number;
/**
 * Lower chroma only until the color fits in sRGB; lightness and hue stay.
 * @public
 */
export function toGamut(color: Oklch): Oklch;
/** @public */
export function formatOklch(color: Oklch): string;
/** @public */
export function formatHex(color: Oklch): string;
/** @public */
export function rgbToOklch(rgb: [number, number, number]): Oklch;
/**
 * ΔE OK (Euclidean in OKLab). About 0.02 is a just-noticeable difference.
 * @public
 */
export function colorDistance(first: Oklch, second: Oklch): number;

/** @public */
export type BecketColorToken =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'primaryHover'
  | 'secondaryHover'
  | 'background'
  | 'text'
  | 'muted'
  | 'surface'
  | 'border'
  | 'danger'
  | 'accent'
  | 'link'
  | 'linkHover'
  | 'linkVisited'
  | 'warning'
  | 'success'
  | 'info'
  | 'borderControl'
  | 'focusRing'
  | 'indicator'
  | 'textOnIndicator'
  | 'surfaceRaised'
  | 'surfaceSubtle'
  | 'surfaceHover'
  | 'fillNeutral'
  | 'fillNeutralHover'
  | 'textOnNeutral'
  | 'textOnBrand'
  | 'white'
  | `neutral.${'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'}`;

/** @public */
export type BecketContrastPair = {
  /** The dark token when `foregroundByTheme` is set. */
  foreground: BecketColorToken;
  /** The dark token when `backgroundByTheme` is set. */
  background: BecketColorToken;
  /** Tokens that differ per theme, such as a border that darkens in light. */
  foregroundByTheme?: Record<'dark' | 'light', BecketColorToken>;
  backgroundByTheme?: Record<'dark' | 'light', BecketColorToken>;
  /** 4.5 for text, 3 for non-text (WCAG 2.2 1.4.3 / 1.4.11). */
  minimum: number;
  use: string;
  note?: string;
} & (
  | { level: 'required' }
  | {
      /** Fails in the default theme too. Tolerated until `until`, then it fails like a required pair. */
      level: 'known-gap';
      /** The MAV issue that fixes it, such as `MAV-132`. */
      issue: string;
      /** The fixed-group version the gap must be closed by. */
      until: string;
    }
);

/** @public */
export type BecketContrastResult = BecketContrastPair & {
  theme: 'dark' | 'light';
  ratio: number;
  passes: boolean;
  foregroundColor: string;
  backgroundColor: string;
};

/** @public */
export type BecketContrastReport = {
  /** True when every pair passes in both themes, except known gaps that haven't reached `until`. */
  passes: boolean;
  failures: BecketContrastResult[];
  /** Failing known-gap pairs that are still tolerated. */
  knownGaps: Extract<BecketContrastResult, { level: 'known-gap' }>[];
  /** @deprecated Use `knownGaps`. Removed in 1.0. */
  advisories: Extract<BecketContrastResult, { level: 'known-gap' }>[];
  results: BecketContrastResult[];
};

/** @public */
export const contrastPairs: readonly BecketContrastPair[];
/**
 * Final colors in dark and light for a theme, the way the browser resolves defineBecketTheme's CSS.
 * @public
 */
export function resolveBecketColors(theme?: BecketTheme): Record<'dark' | 'light', Record<BecketColorToken, Oklch>>;
/**
 * WCAG 2.2 AA check of every pair Becket draws, in both themes. Pass `version` to expire known gaps.
 * @public
 */
export function checkBecketThemeContrast(
  theme?: BecketTheme,
  options?: { version?: string },
): BecketContrastReport;

/** @public */
export type DeriveBecketThemeInput = {
  /** One to three brand colors, most important first: hex, rgb(), hsl() or oklch(). */
  brand: string[];
  /** Colors to keep as given. They are checked, never shaded; defineBecketTheme writes them in OKLCH. */
  pinned?: BecketThemeColors;
};

/** @public */
export type DerivedBecketTheme = {
  /** Pass straight to defineBecketTheme(). */
  theme: BecketTheme;
  /** Why each token has its value: used as is, shaded for contrast, derived or pinned. */
  notes: { token: string; reason: string }[];
  contrast: BecketContrastReport;
};

/**
 * A full color theme from brand colors, checked against the contrast pairs Becket draws. Not a conformance claim.
 * Only lightness moves (and chroma when a shade leaves sRGB); the brand hue never changes.
 * Deterministic: the same input gives the same theme.
 * @public
 */
export function deriveBecketTheme(input: DeriveBecketThemeInput): DerivedBecketTheme;
