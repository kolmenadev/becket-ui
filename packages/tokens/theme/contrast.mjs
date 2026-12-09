import { contrastRatio, formatOklch, parseColor } from './color.mjs';

/**
 * Default color tokens as index.css declares them. `{key}` is a reference to another token, so
 * a theme that changes `primary` also moves `link`. contrast.test.mjs asserts these match
 * index.css, so they can't drift.
 */
export const defaultColors = {
  dark: {
    primary: 'oklch(0.75 0.15 78)',
    secondary: 'oklch(0.70 0.13 125)',
    tertiary: 'oklch(0.63 0.16 48)',
    // index.css: color-mix(in oklch, primary 88%, white)
    primaryHover: { mixWithWhite: 'primary', amount: 0.88 },
    // index.css: color-mix(in oklch, secondary 88%, white)
    secondaryHover: { mixWithWhite: 'secondary', amount: 0.88 },
    'neutral.50': 'oklch(0.96 0.012 78)',
    'neutral.100': 'oklch(0.94 0.012 78)',
    'neutral.200': 'oklch(0.89 0.012 75)',
    'neutral.300': 'oklch(0.84 0.012 72)',
    'neutral.400': 'oklch(0.75 0.012 70)',
    'neutral.500': 'oklch(0.65 0.012 65)',
    'neutral.600': 'oklch(0.55 0.014 62)',
    'neutral.700': 'oklch(0.45 0.014 60)',
    'neutral.800': 'oklch(0.35 0.015 60)',
    'neutral.900': 'oklch(0.22 0.015 60)',
    white: 'oklch(99% 0 0)',
    background: '{neutral.900}',
    text: '{neutral.50}',
    muted: '{neutral.300}',
    surface: '{neutral.800}',
    border: '{neutral.700}',
    borderControl: '{neutral.500}',
    surfaceRaised: '{neutral.800}',
    surfaceHover: '{neutral.800}',
    fillNeutral: '{neutral.800}',
    fillNeutralHover: '{neutral.700}',
    textOnNeutral: '{neutral.50}',
    textOnBrand: '{neutral.900}',
    backdrop: 'oklch(0 0 0 / 0.55)',
    danger: 'oklch(0.76 0.16 25)',
    accent: 'oklch(0.86 0.12 125)',
    link: '{primary}',
    focusRing: '{primary}',
    indicator: '{primary}',
    textOnIndicator: '{neutral.900}',
    linkHover: 'oklch(0.78 0.13 78)',
    linkVisited: 'oklch(0.72 0.12 125)',
    warning: 'oklch(0.74 0.16 42)',
    success: 'oklch(0.71 0.14 165)',
    info: 'oklch(0.72 0.12 250)',
  },
  /** Only what `[data-theme='light']` changes; the rest is inherited from dark. */
  light: {
    background: '{neutral.50}',
    text: '{neutral.900}',
    muted: 'oklch(0.53 0.014 62)',
    surface: '{white}',
    border: '{neutral.200}',
    borderControl: '{neutral.600}',
    surfaceRaised: '{white}',
    surfaceHover: '{neutral.100}',
    fillNeutral: '{neutral.200}',
    fillNeutralHover: '{neutral.300}',
    textOnNeutral: '{neutral.900}',
    danger: 'oklch(0.48 0.20 25)',
    accent: 'oklch(0.38 0.14 125)',
    link: 'oklch(0.54 0.12 70)',
    focusRing: 'oklch(0.54 0.12 70)',
    indicator: 'oklch(0.54 0.12 70)',
    textOnIndicator: '{white}',
    linkHover: 'oklch(0.46 0.11 70)',
    linkVisited: 'oklch(0.52 0.09 125)',
    warning: 'oklch(0.52 0.14 42)',
    success: 'oklch(0.50 0.12 165)',
    info: 'oklch(0.50 0.13 250)',
  },
};

const text = 4.5;
const canvases = ['background', 'surface'];

// `known-gap` pairs fail in the default theme too (see their `note`). An issue and an `until`
// keep each one tracked instead of frozen: scripts/check-tokens.mjs fails the build once the
// package reaches `until`, or once the pair passes and should be `required`.
export const contrastPairs = [
  ...[
    'text',
    'muted',
    'link',
    'linkHover',
    'linkVisited',
    'danger',
    'accent',
    'warning',
    'success',
  ].flatMap((foreground) =>
    canvases.map((background) => ({
      foreground,
      background,
      minimum: text,
      level: 'required',
      use: `${foreground} text on ${background}`,
    })),
  ),
  {
    foreground: 'info',
    background: 'background',
    minimum: text,
    level: 'required',
    use: 'info text and icons on background',
  },
  {
    foreground: 'info',
    background: 'surface',
    // Non-text: a status icon or border on a surface-filled notice (WCAG 1.4.11).
    minimum: 3,
    level: 'required',
    use: 'info icon and border on surface',
  },
  ...['success', 'warning', 'danger', 'info'].map((status) => ({
    foreground: 'background',
    background: status,
    minimum: text,
    level: 'required',
    use: `label on a filled ${status} Badge or Tag`,
  })),
  ...['primary', 'primaryHover', 'secondary', 'secondaryHover'].map((background) => ({
    foreground: 'textOnBrand',
    background,
    minimum: text,
    level: 'required',
    use: `label on a filled ${background} control`,
  })),
  {
    foreground: 'textOnBrand',
    background: 'tertiary',
    minimum: text,
    level: 'required',
    use: 'label over the tertiary end of a gradient fill',
  },
  ...['focusRing', 'indicator'].flatMap((foreground) =>
    canvases.map((background) => ({
      foreground,
      background,
      // Non-text UI and state indicators (WCAG 1.4.11).
      minimum: 3,
      level: 'required',
      use: `${foreground} (focus ring, or a checked or selected mark) on ${background}`,
    })),
  ),
  ...canvases.map((background) => ({
    foreground: 'borderControl',
    background,
    // Non-text: the outline that shows where a control is (WCAG 1.4.11).
    minimum: 3,
    level: 'required',
    use: `control border (input, select, checkbox, radio, switch track) on ${background}`,
  })),
  ...[
    ['text', 'surfaceRaised', 'text on a raised card'],
    ['muted', 'surfaceRaised', 'secondary text on a raised card'],
    ['text', 'surfaceHover', 'text on a hovered row, menu item or outline Button'],
    ['textOnNeutral', 'fillNeutral', 'label on a neutral Tag, Badge or Button'],
    ['textOnNeutral', 'fillNeutralHover', 'label on a hovered neutral Button'],
  ].map(([foreground, background, use]) => ({
    foreground,
    background,
    minimum: text,
    level: 'required',
    use,
  })),
  {
    foreground: 'neutral.400',
    foregroundByTheme: { dark: 'neutral.400', light: 'neutral.500' },
    background: 'surface',
    minimum: 3,
    level: 'required',
    use: 'unchecked checkbox and radio border on surface',
  },
  {
    foreground: 'neutral.500',
    foregroundByTheme: { dark: 'neutral.500', light: 'neutral.400' },
    background: 'surface',
    minimum: 3,
    level: 'known-gap',
    issue: 'MAV-212',
    until: '0.12.0',
    note: 'Input and select borders are too faint in light (WCAG 1.4.11).',
    use: 'input and select border on surface',
  },
  ...['surface', 'background'].map((canvas) => ({
    foreground: 'neutral.600',
    foregroundByTheme: { dark: 'neutral.600', light: 'neutral.300' },
    background: canvas,
    minimum: 3,
    level: 'known-gap',
    issue: 'MAV-212',
    until: '0.12.0',
    note: 'The switch off-track is too faint against the canvas (WCAG 1.4.11).',
    use: `switch off-track on ${canvas}`,
  })),
  {
    foreground: 'textOnIndicator',
    background: 'neutral.600',
    backgroundByTheme: { dark: 'neutral.600', light: 'neutral.300' },
    minimum: 3,
    level: 'known-gap',
    issue: 'MAV-212',
    until: '0.12.0',
    note: 'The switch thumb is too faint on the light off-track (WCAG 1.4.11).',
    use: 'switch thumb on its off-track',
  },
  {
    foreground: 'neutral.50',
    background: 'neutral.800',
    minimum: text,
    level: 'required',
    use: 'label on a neutral Tag, Badge or Button in dark',
  },
  {
    foreground: 'neutral.900',
    background: 'neutral.200',
    minimum: text,
    level: 'required',
    use: 'label on a neutral Button in light',
  },
  {
    foreground: 'neutral.800',
    foregroundByTheme: { dark: 'neutral.800', light: 'neutral.200' },
    background: 'surface',
    minimum: 3,
    level: 'known-gap',
    issue: 'MAV-212',
    until: '0.12.0',
    // MAV-72 (boundary ring) separates the fill from surface; until then the fill equals surface in dark.
    note: 'The neutral Button, Tag and Badge fill is the same color as surface in dark (MAV-72).',
    use: 'neutral Button, Tag and Badge fill on surface',
  },
  {
    foreground: 'text',
    background: 'surface',
    backgroundByTheme: { dark: 'surface', light: 'neutral.100' },
    minimum: text,
    level: 'required',
    use: 'Tooltip text on its fill',
  },
  {
    foreground: 'text',
    background: 'surface',
    backgroundByTheme: { dark: 'surface', light: 'neutral.200' },
    minimum: text,
    level: 'required',
    use: 'Avatar initials on their fill',
  },
  {
    foreground: 'muted',
    background: 'text',
    minimum: 3,
    level: 'known-gap',
    issue: 'MAV-212',
    until: '0.12.0',
    note: 'A muted Link barely differs from body text in dark; in running text it keeps its underline as the second cue (WCAG 1.4.1).',
    use: 'muted link against body text',
  },
  // The Heading gradient runs from `link` (required at 4.5:1 on both canvases above) to `tertiary`,
  // and only at large bold sizes, so the end stop needs 3:1 (WCAG 1.4.3).
  ...canvases.map((background) => ({
    foreground: 'tertiary',
    background,
    minimum: 3,
    level: 'required',
    use: `gradient Heading end stop on ${background}, large text`,
  })),
  {
    foreground: 'textOnIndicator',
    background: 'indicator',
    minimum: 3,
    level: 'required',
    use: 'check mark, radio dot and switch thumb on a checked fill',
  },
];

/**
 * Final colors in both themes for a theme config, as OKLCH.
 *
 * Mirrors the CSS that `defineBecketTheme` emits: its `:root, [data-theme]` block is unlayered, so
 * it beats index.css's layered light block too, on <html> and on a nested region. A plain string
 * (or a `{ dark }` value) therefore applies in light as well, unless the config also gives `light`.
 *
 * @param {import('./index.d.ts').BecketTheme} [theme]
 */
export function resolveBecketColors(theme = {}) {
  const root = {};
  const lightOnly = {};
  for (const [key, value] of Object.entries(theme.colors ?? {})) {
    if (value == null) continue;
    if (key === 'neutral') {
      for (const [step, color] of Object.entries(value)) root[`neutral.${step}`] = color;
    } else if (typeof value === 'object') {
      if (value.dark) root[key] = value.dark;
      if (value.light) lightOnly[key] = value.light;
    } else {
      root[key] = value;
    }
  }
  const [dark, light] = [
    { ...defaultColors.dark, ...root },
    { ...defaultColors.dark, ...defaultColors.light, ...root, ...lightOnly },
  ].map((table) => {
    const resolved = {};
    const resolve = (key, depth = 0) => {
      if (resolved[key]) return resolved[key];
      if (depth > 8) throw new Error(`Color token "${key}" refers to itself`);
      const value = table[key];
      if (value == null) throw new Error(`Unknown color token "${key}"`);
      let color;
      if (typeof value === 'object') {
        const base = resolve(value.mixWithWhite, depth + 1);
        // color-mix(in oklch, base n%, white): white has no hue, so the hue stays the base's.
        color = {
          L: base.L * value.amount + (1 - value.amount),
          C: base.C * value.amount,
          h: base.h,
        };
      } else {
        const reference = value.match(/^\{([\w.]+)\}$/);
        color = reference ? resolve(reference[1], depth + 1) : parseColor(value);
        if (!color)
          throw new Error(`Can't read colors.${key} "${value}". Use hex, rgb(), hsl() or oklch().`);
      }
      resolved[key] = color;
      return color;
    };
    for (const key of Object.keys(table)) resolve(key);
    return resolved;
  });
  return { dark, light };
}

/**
 * WCAG 2.2 AA contrast for every pair in contrastPairs, in dark and light.
 *
 * @param {import('./index.d.ts').BecketTheme} [theme]
 * @param {{ version?: string }} [options]
 * @returns {import('./index.d.ts').BecketContrastReport}
 */
export function checkBecketThemeContrast(theme = {}, { version } = {}) {
  const colors = resolveBecketColors(theme);
  const results = ['dark', 'light'].flatMap((mode) =>
    contrastPairs.map((pair) => {
      // A pair that names different tokens per theme (a border that lightens or darkens) says so
      // in foregroundByTheme or backgroundByTheme; `foreground` and `background` stay the dark ones.
      const foreground = colors[mode][pair.foregroundByTheme?.[mode] ?? pair.foreground];
      const background = colors[mode][pair.backgroundByTheme?.[mode] ?? pair.background];
      const ratio = contrastRatio(foreground, background);
      return {
        ...pair,
        theme: mode,
        ratio: Math.floor(ratio * 100) / 100,
        passes: ratio >= pair.minimum,
        foregroundColor: formatOklch(foreground),
        backgroundColor: formatOklch(background),
      };
    }),
  );
  // A gap without its issue or `until` isn't tracked, so it counts as a failure.
  const knownGaps = results.filter((result) => {
    if (result.passes || result.level !== 'known-gap') return false;
    if (!/^MAV-\d+$/.test(result.issue ?? '') || !/^\d+\.\d+\.\d+$/.test(result.until ?? '')) {
      return false;
    }
    // Numeric compare, no dependency: 0.10.0 is past 0.9.0, and 0.10.0-rc.1 has reached 0.10.0.
    return !version || version.localeCompare(result.until, 'en', { numeric: true }) < 0;
  });
  return {
    passes: results.every((result) => result.passes || knownGaps.includes(result)),
    failures: results.filter((result) => !result.passes && !knownGaps.includes(result)),
    knownGaps,
    // style-check keep: public alias of knownGaps until 1.0 (CONTRIBUTING "Deprecations").
    advisories: knownGaps,
    results,
  };
}
