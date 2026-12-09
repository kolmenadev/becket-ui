import { formatOklch, parseColorAlpha } from './color.mjs';

export {
  colorDistance,
  contrastRatio,
  formatHex,
  formatOklch,
  parseColor,
  rgbToOklch,
  toGamut,
} from './color.mjs';
export { contrastPairs, checkBecketThemeContrast, resolveBecketColors } from './contrast.mjs';
export { deriveBecketTheme } from './derive.mjs';

const colorFlat = [
  'primary',
  'secondary',
  'tertiary',
  'primaryHover',
  'secondaryHover',
  'lightBackground',
  'lightText',
];

const colorThemed = [
  'background',
  'text',
  'muted',
  'border',
  'danger',
  'warning',
  'success',
  'info',
  'accent',
  'surface',
  'link',
  'linkHover',
  'linkVisited',
  'borderControl',
  'focusRing',
  'indicator',
  'surfaceRaised',
  'surfaceSubtle',
  'surfaceHover',
  'fillNeutral',
  'fillNeutralHover',
  'textOnNeutral',
  'textOnBrand',
  'backdrop',
];
const neutralSteps = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'];
const densitySizes = {
  button: ['sm', 'md'],
  field: ['sm', 'md', 'lg'],
  tag: ['sm', 'md', 'lg'],
};

function cssVar(parts) {
  return `--beckui--${parts.map((part) => part.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)).join('-')}`;
}

function assertAllowedKeys({ object, allowed, label }) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) {
      throw new Error(`Unknown Becket theme key "${label}.${key}"`);
    }
  }
}

// Every value is checked against its kind's grammar rather than escaped: CSS has no safe generic
// escape for a declaration value. Errors quote only a prefix, so a hostile value isn't echoed whole.
// Returns a list (empty for an empty value) so callers can flatMap their declarations.
function toDecls({ name, path, value, kind }) {
  if (value == null || value === '') return [];
  // Converted once, so a value whose toString changes can't pass the check and write something else.
  const text = String(value);
  if (kind === 'color') {
    // `value`, not `text`: parseColorAlpha rejects anything that isn't a string.
    const parsed = parseColorAlpha(value);
    if (!parsed) {
      throw new Error(
        `Not a CSS color at ${path}: ${JSON.stringify(text.slice(0, 40))}. Use hex, rgb(), hsl() or oklch().`,
      );
    }
    // Written from the parsed color, never the raw string, so nothing else can ride along with it.
    return [
      `  ${name}: ${
        parsed.alpha < 1
          ? `${formatOklch(parsed.color).slice(0, -1)} / ${Number(parsed.alpha.toFixed(3))})`
          : formatOklch(parsed.color)
      };`,
    ];
  }
  if (
    !(
      kind === 'length'
        ? /^-?(?:\d+|\d*\.\d+)(?:px|rem|em|%)?$/
        : /^(?:[A-Za-z0-9_-]+|'[A-Za-z0-9 ._-]+'|"[A-Za-z0-9 ._-]+")(?:\s*,\s*(?:[A-Za-z0-9_-]+|'[A-Za-z0-9 ._-]+'|"[A-Za-z0-9 ._-]+"))*$/
    ).test(text)
  ) {
    throw new Error(
      `Not a CSS ${kind} at ${path}: ${JSON.stringify(text.slice(0, 40))}. ${
        kind === 'length'
          ? 'Use a number with px, rem, em or %.'
          : "Use font names separated by commas, quoted when they contain spaces ('Segoe UI')."
      }`,
    );
  }
  return [`  ${name}: ${text};`];
}

function sheet(selector, decls) {
  if (!decls.length) return '';
  return `${selector} {\n${decls.join('\n')}\n}\n`;
}

/**
 * Emit unlayered overrides for `:root` and any `[data-theme]` element. Import or
 * inject **after** `@becket-ui/tokens/index.css` so these win over `@layer tokens`.
 *
 * @param {import('./index.d.ts').BecketTheme} config
 * @returns {string}
 */
export function defineBecketTheme(config = {}) {
  assertAllowedKeys({
    object: config,
    allowed: ['colors', 'radii', 'fontSizes', 'spacing', 'sizes', 'fonts', 'density'],
    label: 'theme',
  });

  if (config.colors) {
    assertAllowedKeys({
      object: config.colors,
      allowed: [...colorFlat, ...colorThemed, 'neutral'],
      label: 'colors',
    });
  }
  if (config.density) {
    assertAllowedKeys({ object: config.density, allowed: Object.keys(densitySizes), label: 'density' });
  }
  // style-check keep: read three times below, once per selector; inlined, every color would be parsed three times.
  const colorsByKey = [...colorFlat, ...colorThemed].map((key) => {
    const value = config.colors?.[key];
    const name = cssVar(['colors', key]);
    // A plain string is the color in both themes, so it goes in the block every `[data-theme]` element
    // matches; that also beats the light block index.css sets on a nested light region.
    if (value == null || typeof value !== 'object') {
      return { both: toDecls({ name, path: `colors.${key}`, value, kind: 'color' }), dark: [], light: [] };
    }
    if (colorFlat.includes(key)) throw new Error(`colors.${key} must be a CSS color string`);
    const dark = toDecls({ name, path: `colors.${key}.dark`, value: value.dark, kind: 'color' });
    const light = toDecls({ name, path: `colors.${key}.light`, value: value.light, kind: 'color' });
    // A `{ dark }` value with no `light` has always applied in the light theme too: the unlayered :root
    // block beat index.css's light block. Writing it to both keeps that for a nested light region.
    return light.length ? { both: [], dark, light } : { both: dark, dark: [], light: [] };
  });
  if (config.colors?.neutral) {
    assertAllowedKeys({ object: config.colors.neutral, allowed: neutralSteps, label: 'colors.neutral' });
  }

  const css = `${sheet(':root, [data-theme]', [
    ...colorsByKey.flatMap(({ both }) => both),
    ...neutralSteps.flatMap((step) =>
      toDecls({
        name: cssVar(['colors', 'neutral', step]),
        path: `colors.neutral.${step}`,
        value: config.colors?.neutral?.[step],
        kind: 'color',
      }),
    ),
    // Same shape for every group; cssVar kebab-cases `fontSizes` to `font-sizes`.
    ...[
      ['radii', ['none', 'sm', 'md', 'lg', 'xl', 'full'], 'length'],
      // `base` rescales the whole type scale; the steps are ratios of it.
      [
        'fontSizes',
        ['base', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'],
        'length',
      ],
      // `unit` rescales every Fibonacci spacing and size step; `textUnit` the em-based text spacing.
      ['spacing', ['unit', 'textUnit', 'xs', 'sm', 'md', 'lg', 'xl'], 'length'],
      ['sizes', ['field'], 'length'],
      ['fonts', ['sans', 'mono'], 'font family'],
    ].flatMap(([group, keys, kind]) => {
      if (!config[group]) return [];
      assertAllowedKeys({ object: config[group], allowed: keys, label: group });
      return keys.flatMap((key) =>
        toDecls({
          name: cssVar([group, key]),
          path: `${group}.${key}`,
          value: config[group][key],
          kind,
        }),
      );
    }),
    ...Object.keys(densitySizes).flatMap((component) => {
      const sizes = config.density?.[component];
      if (!sizes) return [];
      assertAllowedKeys({ object: sizes, allowed: densitySizes[component], label: `density.${component}` });
      return densitySizes[component].flatMap((size) => {
        const box = sizes[size];
        if (!box) return [];
        assertAllowedKeys({ object: box, allowed: ['px', 'py'], label: `density.${component}.${size}` });
        return ['px', 'py'].flatMap((axis) =>
          toDecls({
            name: `--beckui-${component}-${axis}-${size}`,
            path: `density.${component}.${size}.${axis}`,
            value: box[axis],
            kind: 'length',
          }),
        );
      });
    }),
  ])}${sheet(
    ":root, [data-theme='dark']",
    colorsByKey.flatMap(({ dark }) => dark),
  )}${
    // Last: it ties with `:root` on specificity, so order lets <html data-theme='light'> win over the dark block.
    sheet(
      "[data-theme='light']",
      colorsByKey.flatMap(({ light }) => light),
    )
  }`;
  if (!css) {
    return '/* defineBecketTheme: empty config, Becket defaults unchanged */\n';
  }
  return css;
}

export const becketPublicColorKeys = [...colorFlat, ...colorThemed];
export const becketPublicNeutralSteps = neutralSteps;

/** @deprecated Use `becketPublicColorKeys`. Removed in 1.0. */
// style-check keep: public API, deprecated alias removed in MAV-288 (D19 B)
export const BECKET_PUBLIC_COLOR_KEYS = becketPublicColorKeys;

/** @deprecated Use `becketPublicNeutralSteps`. Removed in 1.0. */
// style-check keep: public API, deprecated alias removed in MAV-288 (D19 B)
export const BECKET_PUBLIC_NEUTRAL_STEPS = becketPublicNeutralSteps;
