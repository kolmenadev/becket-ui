import { contrastRatio, formatOklch, parseColor } from './color.mjs';
import { defaultColors } from './tokens.generated.mjs';

export { defaultColors };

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
  // The neutral gradient Button's stops, which are the same in both themes.
  ...['neutral.100', 'neutral.200'].map((background) => ({
    foreground: 'textOnBrand',
    background,
    minimum: text,
    level: 'required',
    use: `label over the ${background} stop of the neutral gradient fill`,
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
  // The ring is an outline with a transparent gap, so it meets whatever fill the control sits on,
  // Card and Dialog included.
  ...['surfaceRaised', 'surfaceSubtle'].map((background) => ({
    foreground: 'focusRing',
    background,
    // Non-text: the focus indicator (WCAG 1.4.11).
    minimum: 3,
    level: 'required',
    use: `focus ring on ${background}`,
  })),
  // The raised and subtle surfaces too: Card and Dialog put neutral Buttons on them (MAV-72).
  ...[...canvases, 'surfaceRaised', 'surfaceSubtle'].map((background) => ({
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
    ['text', 'surfaceSubtle', 'text on a subtle panel, and Tooltip text'],
    ['muted', 'surfaceSubtle', 'secondary text on a subtle panel'],
    ['text', 'surfaceHover', 'text on a hovered row, menu item or outline Button'],
    [
      'textOnNeutral',
      'fillNeutral',
      'label on a neutral Tag, Badge or Button, and Avatar initials',
    ],
    ['textOnNeutral', 'fillNeutralHover', 'label on a hovered neutral Button'],
  ].map(([foreground, background, use]) => ({
    foreground,
    background,
    minimum: text,
    level: 'required',
    use,
  })),
  {
    foreground: 'danger',
    background: 'surfaceHover',
    // Non-text: the border, since the label turns to `text` on hover (WCAG 1.4.11).
    minimum: 3,
    level: 'required',
    use: 'border of a hovered danger Button',
  },
  // The off track is filled with `borderControl`, which the control border pairs hold at 3:1 on the canvases.
  {
    foreground: 'textOnIndicator',
    background: 'borderControl',
    minimum: 3,
    level: 'required',
    use: 'switch thumb on its off track',
  },
  // No muted-against-text pair: a muted Link in running text keeps its underline as the non-color cue (WCAG 1.4.1, G183),
  // so the 3:1 link-against-text pair doesn't apply. Guarded by "keeps the underline inside a paragraph" in Link.browser.test.tsx.
  // The Heading gradient runs from `link` (required at 4.5:1 on both canvases above) to `tertiary`,
  // and only at large bold sizes, so the end stop needs 3:1 (WCAG 1.4.3).
  ...canvases.map((background) => ({
    foreground: 'tertiary',
    background,
    minimum: 3,
    level: 'required',
    use: `gradient Heading end stop on ${background}, large text`,
  })),
  // Text, not only marks: the current page number in Pagination sits on this fill.
  {
    foreground: 'textOnIndicator',
    background: 'indicator',
    minimum: text,
    level: 'required',
    use: 'current page number, completed step check, check mark, radio dot and switch thumb on an indicator fill',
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
    results,
  };
}
