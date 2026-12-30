import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import {
  contrastPairs,
  contrastRatio,
  formatHex,
  formatOklch,
  parseColor,
} from '@becket-ui/tokens/theme';

import { parseColorAlpha } from '../theme/color.mjs';

const { values: options } = parseArgs({
  options: {
    preset: { type: 'string' },
    'root-px': { type: 'string', default: '16' },
    manifest: { type: 'string' },
    'tokens-json': { type: 'string' },
    dtcg: { type: 'string' },
    module: { type: 'string' },
    check: { type: 'boolean', default: false },
    root: { type: 'string' },
  },
});

function fail(message) {
  console.error(`export-tokens: ${message}`);
  process.exit(1);
}

if (!(Number(options['root-px']) > 0))
  fail(`--root-px needs a positive number of pixels, got "${options['root-px']}"`);
// No default paths: each package's build names the output it owns. design-system's dist/tokens.json
// falls under that package's `dist/**` Turbo output, so a cache hit restores it. figma/manifest.json
// is not in Turbo's outputs, so a hit leaves the committed file as it is.
if (
  !options.check &&
  !options.manifest &&
  !options['tokens-json'] &&
  !options.dtcg &&
  !options.module
)
  fail(
    'name an output (--manifest <path>, --tokens-json <path>, --dtcg <dir>, --module <path>) or pass --check',
  );

const { becketPreset } = await import(
  options.preset ? pathToFileURL(resolve(options.preset)).href : '@becket-ui/tokens/preset'
);

const leaves = new Map();
function collect(node, segments) {
  // Panda writes breakpoints as plain strings and every other token as `{ value }`.
  if (typeof node === 'string' || 'value' in node) {
    const path = segments.join('.');
    if (leaves.has(path)) fail(`${path} is defined twice`);
    leaves.set(path, { segments, source: typeof node === 'string' ? node : node.value });
    return;
  }
  for (const [key, child] of Object.entries(node)) collect(child, [...segments, key]);
}
// `colors` is a family in both tokens and semanticTokens, so each tree is walked on its own.
for (const tree of [
  becketPreset.theme.extend.tokens,
  becketPreset.theme.extend.semanticTokens,
  { breakpoints: becketPreset.theme.extend.breakpoints },
])
  collect(tree, []);

function resolvePath({ path, mode, from, depth = 0 }) {
  const leaf = leaves.get(path);
  if (!leaf) fail(`${from}: alias {${path}} does not resolve`);
  if (depth > 8) fail(`${from} refers to itself`);
  const source =
    typeof leaf.source === 'object'
      ? leaf.source[mode === 'dark' ? 'base' : '_light']
      : leaf.source;
  if (typeof source !== 'string') fail(`${from}: ${path} has no ${mode} value`);
  const reference = (target) => resolvePath({ path: target, mode, from, depth: depth + 1 });

  if (leaf.segments[0] === 'colors') {
    const alias = source.match(/^\{([\w.-]+)\}$/);
    if (alias) return reference(alias[1]);
    // OKLCH mix with white: white has no hue, so the hue stays the base's (CSS powerless hue).
    const mix = source.match(/^color-mix\(in oklch, \{([\w.-]+)\} ([\d.]+)%, white\)$/);
    if (mix) {
      const base = reference(mix[1]).color;
      const share = Number(mix[2]) / 100;
      // style-check keep: read twice, as the color and as its text.
      const color = { L: base.L * share + (1 - share), C: base.C * share, h: base.h };
      return { color, text: formatOklch(color) };
    }
    // The text stays as the preset writes it, which is what index.css declares (alpha included).
    return {
      color: parseColor(source) ?? fail(`${from}: can't parse the color "${source}"`),
      text: source,
    };
  }

  const calc = source.match(/^calc\(\{([\w.-]+)\} \* ([\d.]+)\)$/);
  if (calc) {
    // String() turns a color object into text the pattern rejects, so it fails with the token named.
    const [, magnitude, unit] =
      String(reference(calc[1])).match(/^(-?[\d.]+)(\D*)$/) ??
      fail(`${from}: calc() can only scale a length, and {${calc[1]}} isn't one`);
    return `${Number((magnitude * calc[2]).toFixed(4))}${unit}`;
  }
  return source.replace(/\{([\w.-]+)\}/g, (_, target) => {
    const resolved = reference(target);
    return typeof resolved === 'string' ? resolved : resolved.text;
  });
}

const entries = new Map();
const colors = new Map();
const artifactOwners = new Map();
for (const [path, leaf] of leaves) {
  const [dark, light] = ['dark', 'light'].map((mode) => resolvePath({ path, mode, from: path }));
  const [darkText, lightText] = [dark, light].map((value) =>
    typeof value === 'string' ? value : value.text,
  );
  if (typeof dark !== 'string') colors.set(path, { dark: dark.color, light: light.color });
  // Only an alias, `calc(ref * n)` and `color-mix(in oklch, ref n%, white)` are resolved; anything
  // else would reach the outputs as an unresolved expression.
  for (const text of [darkText, lightText])
    if (/calc\(|color-mix\(/.test(text)) fail(`${path}: unsupported expression "${text}"`);

  // A var() value depends on the page, which no design tool can hold.
  const isTargetless = darkText.includes('var(');
  // Families without a prefix (font sizes, weights, gradients…) reach the artifact as type styles
  // or not at all.
  const prefix = isTargetless
    ? undefined
    : {
        colors: '',
        spacing: 'space-',
        sizes: 'size-',
        radii: 'radius-',
        shadows: 'shadow-',
        breakpoints: 'breakpoint-',
      }[leaf.segments[0]];
  const artifact = prefix === undefined ? null : `${prefix}${leaf.segments.slice(1).join('-')}`;
  // The artifact accepts names of at most 64 characters from this set; a family prefix can push a
  // long key over.
  if (artifact && !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(artifact))
    fail(`${path}: artifact name "${artifact}" is not 1 to 64 letters, digits, "_", "." or "-"`);
  if (artifact && artifactOwners.has(artifact))
    fail(`duplicate artifact name "${artifact}": ${artifactOwners.get(artifact)} and ${path}`);
  if (artifact) artifactOwners.set(artifact, path);

  entries.set(path, {
    panda: path,
    css: `--beckui--${leaf.segments
      .map((segment) => segment.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`))
      .join('-')}`,
    // Figma has no em or ch unit, so relative values stay out of the variables.
    figma: isTargetless || /^-?[\d.]+(em|ch)$/.test(darkText) ? null : leaf.segments.join('/'),
    artifact,
    type:
      {
        colors: 'color',
        gradients: 'gradient',
        fontWeights: 'fontWeight',
        lineHeights: 'number',
        fonts: 'fontFamily',
        shadows: 'shadow',
      }[leaf.segments[0]] ?? 'dimension',
    dark: darkText,
    light: lightText,
    source: leaf.source,
  });
}

const mixed = colors.get('colors.primaryHover')?.dark;
const written = colors.get('colors.linkHover')?.dark;
if (!mixed || !written) fail('the self-test needs colors.primaryHover and colors.linkHover');
const delta = {
  L: Math.abs(mixed.L - written.L),
  C: Math.abs(mixed.C - written.C),
  h: Math.abs(mixed.h - written.h),
};
// linkHover.base is primaryHover written with L and C to two decimals and the hue to a whole degree,
// so rounding alone can move L and C by up to 0.005 and h by up to 0.5. The hue difference is a plain
// absolute value with no wrap at 360, which holds because this hue is 78. Written as a negated <= so
// a NaN delta fails too.
if (!(delta.L <= 0.005) || !(delta.C <= 0.005) || !(delta.h <= 0.5))
  fail(
    `self-test failed: primaryHover resolves to ${formatOklch(mixed)}, linkHover.base is ${formatOklch(written)}`,
  );

const failures = [];
let requiredChecked = 0;
let knownGapsBelow = 0;
for (const mode of ['dark', 'light']) {
  for (const pair of contrastPairs) {
    const ratio = contrastRatio(
      ...[
        pair.foregroundByTheme?.[mode] ?? pair.foreground,
        pair.backgroundByTheme?.[mode] ?? pair.background,
      ].map((key) =>
        formatHex(colors.get(`colors.${key}`)?.[mode] ?? fail(`contrast pair needs colors.${key}`)),
      ),
    );
    if (pair.level === 'known-gap') {
      if (ratio < pair.minimum) knownGapsBelow += 1;
      continue;
    }
    requiredChecked += 1;
    if (ratio < pair.minimum)
      failures.push(
        `${mode} ${pair.use}: ${ratio.toFixed(2)} after hex rounding, needs ${pair.minimum}`,
      );
  }
}
if (requiredChecked === 0) fail('the contrast gate found no required pair to check');
if (failures.length > 0) fail(`contrast gate failed:\n  ${failures.join('\n  ')}`);

const list = {
  name: 'Becket UI',
  version: 1,
  color: {
    themes: [
      { id: 'dark', name: 'Dark' },
      { id: 'light', name: 'Light' },
    ],
    tokens: [],
  },
  // fonts hold woff2 files, which the artifact producer adds.
  type: { fonts: [], families: {}, groups: [] },
  spacing: { tokens: [] },
  size: { tokens: [] },
  radius: { tokens: [] },
  shadow: { tokens: [] },
  breakpoint: { tokens: [] },
};
// Written here rather than as Panda `description` fields in the preset: those would ship in the
// published preset, which waits for MAV-208 part 2.
// style-check keep: inlining would rebuild the table on every pass of the loop below.
const colorUsage = {
  'colors.brand.becketYellow':
    'Primary brand hue. Filled buttons and badges; always neutral-900 ink on it.',
  'colors.brand.hiveSage': 'Secondary brand hue.',
  'colors.brand.combAmber': 'Tertiary brand hue; gradient end.',
  'colors.primary': 'Primary brand color.',
  'colors.secondary': 'Secondary brand color.',
  'colors.tertiary': 'Tertiary brand color.',
  'colors.primaryHover': 'Hover fill for primary.',
  'colors.secondaryHover': 'Hover fill for secondary.',
  'colors.black': 'Near-black.',
  'colors.white': 'Near-white.',
  'colors.border': 'Decorative border: dividers and card outlines.',
  'colors.borderControl': 'Control outline: input, select, checkbox, radio, switch track.',
  'colors.surfaceRaised': 'Card fill raised above the canvas.',
  'colors.surfaceSubtle': 'Quiet panel fill: Box and Card subtle.',
  'colors.surfaceHover': 'Hovered row, menu item or outline Button.',
  'colors.fillNeutral': 'Neutral Button, Tag and Badge fill.',
  'colors.fillNeutralHover': 'Neutral Button fill on hover.',
  'colors.textOnNeutral': 'Label on a neutral fill.',
  'colors.textOnBrand': 'Label on a primary, secondary or tertiary fill.',
  'colors.backdrop': 'Dimmed layer behind a Dialog or Drawer.',
  'colors.warning': 'Warning state.',
  'colors.success': 'Success state.',
  'colors.info': 'Informational state.',
  'colors.background': 'Page background.',
  'colors.text': 'Body text on background.',
  'colors.muted': 'Secondary text on background.',
  'colors.surface': 'Dialog, field and menu fill.',
  'colors.danger': 'Error text and borders only.',
  'colors.accent': 'Accent text on the canvas: outline Button, Badge and Tag.',
  'colors.link': 'Link text.',
  'colors.linkHover': 'Link text on hover.',
  'colors.linkVisited': 'Visited link text.',
  'colors.focusRing': 'Focus ring around a focused control.',
  'colors.indicator':
    'Checked or selected mark: Checkbox, Radio, Switch track, Tabs underline, Steps, Pagination current page, Spinner arc.',
  'colors.textOnIndicator':
    'Check mark, radio dot, switch thumb, completed step check and current page number on an indicator fill.',
};
for (const entry of entries.values()) {
  if (!entry.artifact) continue;
  if (entry.type === 'color') {
    const [dark, light] = ['dark', 'light'].map((mode) => {
      const alias = (
        typeof entry.source === 'object'
          ? entry.source[mode === 'dark' ? 'base' : '_light']
          : entry.source
      ).match(/^\{(colors\.[\w.-]+)\}$/);
      const target = alias && entries.get(alias[1]);
      // The artifact grammar takes no percentages or alpha, so it gets the normalized color, not the text.
      return target?.artifact ? `{${target.artifact}}` : formatOklch(colors.get(entry.panda)[mode]);
    });
    // Only neutral steps share a generated line, so a new color can't ship with a wrong description.
    const usage =
      colorUsage[entry.panda] ??
      (entry.panda.startsWith('colors.neutral.')
        ? `Neutral scale step ${entry.panda.split('.').at(-1)}.`
        : undefined);
    if (!usage)
      fail(`${entry.panda} has no usage line for the artifact list; add it to colorUsage`);
    list.color.tokens.push({
      name: entry.artifact,
      // Chosen from the values written, not from how the source spells them: a color-mix of a themed
      // color differs by theme too. An alias of a themed color maps to the same reference in both.
      value: dark === light ? dark : { dark, light },
      usage: `CSS: \`var(${entry.css})\`. ${usage}`,
    });
    continue;
  }
  // The artifact's value grammar takes plain numeric arguments, so 0% lightness becomes 0.
  const normalized = entry.dark.replace(
    /oklch\(([\d.]+)%/g,
    (_, lightness) => `oklch(${Number(lightness) / 100}`,
  );
  list[
    {
      spacing: 'spacing',
      sizes: 'size',
      radii: 'radius',
      shadows: 'shadow',
      breakpoints: 'breakpoint',
    }[entry.panda.split('.')[0]]
  ].tokens.push({
    name: entry.artifact,
    value: normalized,
    usage: `CSS: \`var(${entry.css})\`. ${normalized}${entry.dark.endsWith('rem') ? `, ${Number.parseFloat(entry.dark) * Number(options['root-px'])}px at a ${options['root-px']}px root` : ''}.`,
  });
}

function resolveDark(path) {
  return entries.get(path)?.dark ?? fail(`a type style needs ${path}, which the preset lacks`);
}
const { heading } = becketPreset.theme.extend.recipes;
list.type.families = { sans: resolveDark('fonts.sans'), mono: resolveDark('fonts.mono') };
list.type.groups.push(
  {
    name: 'Heading',
    family: 'sans',
    styles: Object.entries(heading.variants.size).map(([size, style]) => ({
      name: `heading-${size}`,
      fontSize: resolveDark(`fontSizes.${style.fontSize}`),
      lineHeight: Number(resolveDark(`lineHeights.${heading.base.lineHeight}`)),
      fontWeight: Number(resolveDark(`fontWeights.${heading.base.fontWeight}`)),
    })),
  },
  // Text has no recipe (it takes style props), so its styles are listed here.
  {
    name: 'Text',
    family: 'sans',
    styles: ['xs', 'sm', 'md', 'lg'].map((size) => ({
      name: `body-${size}`,
      fontSize: resolveDark(`fontSizes.${size}`),
      lineHeight: Number(resolveDark('lineHeights.normal')),
      fontWeight: Number(resolveDark('fontWeights.normal')),
    })),
  },
);

const dtcg = {
  primitives: {},
  'semantic.dark': {},
  'semantic.light': {},
  breakpoints: {},
  styles: {},
};
for (const entry of entries.values()) {
  if (!entry.figma) continue;
  const segments = entry.figma.split('/');
  // oklch() has no DTCG or Figma form: the value is sRGB hex, mapped into the gamut first.
  const toHex = (css) => {
    const parsed = parseColorAlpha(css) ?? fail(`${entry.panda}: can't parse the color "${css}"`);
    return `${formatHex(parsed.color)}${
      parsed.alpha < 1
        ? Math.round(parsed.alpha * 255)
            .toString(16)
            .padStart(2, '0')
        : ''
    }`;
  };
  // A token goes to the semantic sets when the preset makes it semantic or its value differs by theme.
  for (const [set, mode] of segments[0] === 'breakpoints'
    ? [['breakpoints', 'dark']]
    : entry.dark !== entry.light ||
        entry.panda
          .split('.')
          .reduce((node, key) => node?.[key], becketPreset.theme.extend.semanticTokens)
      ? [
          ['semantic.dark', 'dark'],
          ['semantic.light', 'light'],
        ]
      : // Figma keeps shadows and gradients as styles, not variables.
        [[['shadows', 'gradients'].includes(segments[0]) ? 'styles' : 'primitives', 'dark']]) {
    // Builds the nested groups of a set this script owns.
    const group = segments
      .slice(0, -1)
      .reduce((node, segment) => (node[segment] ??= {}), dtcg[set]);
    const target = entries.get(
      (typeof entry.source === 'object'
        ? entry.source[mode === 'dark' ? 'base' : '_light']
        : entry.source
      ).match(/^\{([\w.-]+)\}$/)?.[1],
    );
    // An alias stays an alias, so Figma variables keep pointing at each other.
    if (target?.figma) {
      group[segments.at(-1)] = {
        $type: entry.type,
        $value: `{${target.figma.replaceAll('/', '.')}}`,
      };
      continue;
    }
    const text = entry[mode];
    if (entry.type === 'color') {
      group[segments.at(-1)] = {
        $type: 'color',
        $value: toHex(text),
        $extensions: { 'com.becket': { oklch: text } },
      };
      continue;
    }
    if (entry.type === 'shadow') {
      group[segments.at(-1)] = {
        $type: 'shadow',
        // Commas inside oklch() don't split the list.
        $value: text.split(/,\s*(?![^()]*\))/).map((shadow) => {
          const [, offsetX, offsetY, blur, spread = '0', color] =
            shadow.match(/^(\S+) (\S+) (\S+)(?: (\S+))? (oklch\(.+\))$/) ??
            fail(`${entry.panda}: can't read the shadow "${shadow}"`);
          // DTCG dimensions need a unit, and CSS writes a zero without one.
          const [x, y, size, grow] = [offsetX, offsetY, blur, spread].map((length) =>
            length === '0' ? '0px' : length,
          );
          return { color: toHex(color), offsetX: x, offsetY: y, blur: size, spread: grow };
        }),
      };
      continue;
    }
    if (entry.type === 'gradient') {
      // The first part is the direction.
      const [, ...stops] =
        text.match(/^linear-gradient\((.+)\)$/)?.[1].split(/,\s*(?![^()]*\))/) ??
        fail(`${entry.panda}: can't read the gradient "${text}"`);
      group[segments.at(-1)] = {
        $type: 'gradient',
        $value: stops.map((color, index) => ({
          color: toHex(color),
          position: index / (stops.length - 1),
        })),
        // DTCG has no gradient direction, so the CSS keeps it.
        $extensions: { 'com.becket': { css: text } },
      };
      continue;
    }
    group[segments.at(-1)] = {
      $type: entry.type,
      $value: ['fontWeight', 'number'].includes(entry.type) ? Number(text) : text,
    };
  }
}
function toReference(path) {
  return `{${(entries.get(path)?.figma ?? fail(`a type style needs ${path} with a Figma name`)).replaceAll('/', '.')}}`;
}
dtcg.styles.typography = {
  heading: Object.fromEntries(
    Object.entries(heading.variants.size).map(([size, style]) => [
      size,
      {
        $type: 'typography',
        $value: {
          fontFamily: toReference('fonts.sans'),
          fontSize: toReference(`fontSizes.${style.fontSize}`),
          fontWeight: toReference(`fontWeights.${heading.base.fontWeight}`),
          lineHeight: toReference(`lineHeights.${heading.base.lineHeight}`),
        },
      },
    ]),
  ),
  body: Object.fromEntries(
    ['xs', 'sm', 'md', 'lg'].map((size) => [
      size,
      {
        $type: 'typography',
        $value: {
          fontFamily: toReference('fonts.sans'),
          fontSize: toReference(`fontSizes.${size}`),
          fontWeight: toReference('fontWeights.normal'),
          lineHeight: toReference('lineHeights.normal'),
        },
      },
    ]),
  ),
};

const { colors: colorTokens } = becketPreset.theme.extend.tokens;
const semanticColorKeys = Object.keys(becketPreset.theme.extend.semanticTokens.colors);
const defaultColors = { dark: {}, light: {} };
// The flat keys are the brand roles (each points at a brand hue); black and white are raw values.
const colorFlat = Object.keys(colorTokens).filter((key) =>
  String(colorTokens[key].value).includes('{colors.'),
);
const neutralSteps = Object.keys(colorTokens.neutral);
const pending = [
  ...colorFlat,
  ...neutralSteps.map((step) => `neutral.${step}`),
  ...semanticColorKeys,
];
function toDefault(source) {
  const alias = source.match(/^\{colors\.([\w.-]+)\}$/)?.[1];
  // A theme sets primary, never the brand hue behind it, so a brand hue is written out.
  if (alias?.startsWith('brand.')) return toDefault(leaves.get(`colors.${alias}`).source);
  if (alias) {
    pending.push(alias);
    return `{${alias}}`;
  }
  const mix = source.match(/^color-mix\(in oklch, \{colors\.([\w.-]+)\} ([\d.]+)%, white\)$/);
  if (!mix) return source;
  pending.push(mix[1]);
  return { mixWithWhite: mix[1], amount: Number(mix[2]) / 100 };
}
// A referenced token (white) joins the table, so a reference always resolves.
while (pending.length > 0) {
  const key = pending.shift();
  if (key in defaultColors.dark) continue;
  const { source } = leaves.get(`colors.${key}`);
  defaultColors.dark[key] = toDefault(typeof source === 'object' ? source.base : source);
  // light holds only what [data-theme='light'] changes; the rest is inherited from dark.
  if (typeof source === 'object') defaultColors.light[key] = toDefault(source._light);
}

const json = (contents) => `${JSON.stringify(contents, null, 2)}\n`;
const outputs = {
  manifest: json([...entries.values()]),
  dtcg: Object.fromEntries(
    Object.entries({
      $metadata: {
        tokenSetOrder: Object.keys(dtcg),
        $extensions: {
          'com.becket': {
            note: 'Figma has no em or ch unit and no var(), so these tokens stay in CSS: see manifest.json.',
            skipped: [...entries.values()]
              .filter((entry) => !entry.figma)
              .map((entry) => entry.panda),
          },
        },
      },
      // Tokens Studio themes: the primitives in one collection, the semantic sets as its Dark and Light modes.
      $themes: [
        {
          id: 'primitives',
          name: 'Primitives',
          group: 'Primitives',
          selectedTokenSets: { primitives: 'enabled', breakpoints: 'enabled', styles: 'enabled' },
        },
        ...['dark', 'light'].map((mode) => ({
          id: mode,
          name: `${mode[0].toUpperCase()}${mode.slice(1)}`,
          group: 'Mode',
          selectedTokenSets: {
            primitives: 'source',
            breakpoints: 'source',
            styles: 'source',
            [`semantic.${mode}`]: 'enabled',
          },
        })),
      ],
      ...dtcg,
    }).map(([name, contents]) => [`${name}.json`, json(contents)]),
  ),
  module: [
    '// Generated from the preset by scripts/export-tokens.mjs. Edit the preset and rebuild: export-tokens.mjs --check fails on any drift.',
    `export const defaultColors = ${JSON.stringify(defaultColors, null, 2)};`,
    `export const colorFlat = ${JSON.stringify(colorFlat, null, 2)};`,
    // textOnIndicator is set as a CSS variable, not a defineBecketTheme key (THEMING.md, "Semantic tokens").
    `export const colorThemed = ${JSON.stringify(
      semanticColorKeys.filter((key) => key !== 'textOnIndicator'),
      null,
      2,
    )};`,
    `export const neutralSteps = ${JSON.stringify(neutralSteps, null, 2)};`,
    '',
  ].join('\n'),
};

console.log(
  `export-tokens: ${entries.size} manifest entries, ` +
    `${[...entries.values()].filter((entry) => entry.figma).length} with a Figma name, ` +
    `${artifactOwners.size} with an artifact name`,
);
console.log(
  `self-test: primaryHover ${formatOklch(mixed)} vs linkHover.base ${formatOklch(written)} ` +
    `(dL ${delta.L.toFixed(4)}, dC ${delta.C.toFixed(4)}, dh ${delta.h.toFixed(2)})`,
);
console.log(
  `contrast: ${requiredChecked} required pair checks pass after hex rounding; ` +
    `${knownGapsBelow} known-gap checks sit below their minimum`,
);

if (options.check) {
  const root = resolve(options.root ?? fileURLToPath(new URL('..', import.meta.url)));
  // Each leaf by its path, a manifest row by its Panda name, so a drift names the token.
  const flatten = (value, prefix) =>
    value && typeof value === 'object'
      ? Object.entries(value).flatMap(([key, child]) =>
          flatten(child, [...prefix, child?.panda ?? key]),
        )
      : [[prefix.join('.'), JSON.stringify(value)]];
  const drifts = [];
  for (const [file, text] of [
    ['figma/manifest.json', outputs.manifest],
    ...Object.entries(outputs.dtcg).map(([name, contents]) => [`figma/${name}`, contents]),
    ['theme/tokens.generated.mjs', outputs.module],
  ]) {
    const path = join(root, file);
    if (!existsSync(path)) {
      drifts.push(`${file} is missing`);
      continue;
    }
    // A Windows checkout with core.autocrlf has CRLF line ends, which aren't drift.
    const committed = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
    if (committed === text) continue;
    if (!file.endsWith('.json')) {
      drifts.push(`${file} differs`);
      continue;
    }
    const [before, after] = [committed, text].map(
      (contents) => new Map(flatten(JSON.parse(contents), [])),
    );
    const tokens = [...new Set([...before.keys(), ...after.keys()])].filter(
      (key) => before.get(key) !== after.get(key),
    );
    drifts.push(
      `${file} differs at ${tokens.slice(0, 8).join(', ') || 'its formatting'}${tokens.length > 8 ? ` and ${tokens.length - 8} more` : ''}`,
    );
  }

  const css = readFileSync(join(root, 'index.css'), 'utf8');
  // The first block of each selector is Panda's token layer; the blocks hold no nested braces.
  const [base, darkBlock, lightBlock] = [
    ':where(:root, :host) {',
    "[data-theme='dark'] {",
    "[data-theme='light'] {",
  ].map((selector) => {
    const start = css.indexOf(selector);
    return Object.fromEntries(
      start < 0
        ? []
        : [
            ...css
              .slice(start, css.indexOf('}', start))
              .matchAll(/(--beckui--[\w-]+):\s*([^;]+);/g),
          ].map(([, name, value]) => [name, value.trim()]),
    );
  });
  // Mirrors resolvePath on the CSS side: var() is substituted, then calc() and color-mix() computed.
  const evaluate = ({ table, value, depth = 0 }) =>
    depth > 8
      ? value
      : value
          .replace(/var\((--beckui--[\w-]+)\)/g, (whole, name) =>
            table[name] === undefined
              ? whole
              : evaluate({ table, value: table[name], depth: depth + 1 }),
          )
          .replace(
            /calc\((-?[\d.]+)([a-z%]*) \* ([\d.]+)\)/g,
            (_, magnitude, unit, factor) => `${Number((magnitude * factor).toFixed(4))}${unit}`,
          )
          .replace(
            /color-mix\(in oklch, (oklch\([^)]*\)) ([\d.]+)%, white\)/g,
            (whole, color, share) => {
              const mixed = parseColor(color);
              if (!mixed) return whole;
              return formatOklch({
                L: mixed.L * (share / 100) + (1 - share / 100),
                C: mixed.C * (share / 100),
                h: mixed.h,
              });
            },
          );
  const cssDrifts = new Set();
  for (const entry of entries.values()) {
    if (base[entry.css] === undefined) {
      cssDrifts.add(`index.css: ${entry.panda} (${entry.css}) is not declared`);
      continue;
    }
    // A value the preset sets for `_dark` or `_light` has to be declared in that block, so a region
    // nested in the other theme resets it; the merged tables below would fill a gap from the base.
    for (const [condition, block] of [
      ['_dark', darkBlock],
      ['_light', lightBlock],
    ])
      if (Object.hasOwn(Object(entry.source), condition) && block[entry.css] === undefined)
        cssDrifts.add(
          `index.css: ${entry.panda} (${entry.css}) is not declared in [data-theme='${condition.slice(1)}']`,
        );
    for (const [mode, table] of [
      ['dark', base],
      ['dark', { ...base, ...darkBlock }],
      ['light', { ...base, ...lightBlock }],
    ]) {
      const declared = evaluate({ table, value: table[entry.css] });
      if (declared !== entry[mode])
        cssDrifts.add(
          `index.css: ${entry.panda} (${entry.css}) is ${declared} in ${mode}; the preset gives ${entry[mode]}`,
        );
    }
  }
  drifts.push(...cssDrifts);
  if (drifts.length > 0)
    fail(
      `--check found drift from the preset. Run \`pnpm --filter @becket-ui/tokens build\` and commit the result.\n  ${drifts.join('\n  ')}`,
    );
  console.log(
    `check: manifest, ${Object.keys(outputs.dtcg).length} DTCG files, tokens.generated.mjs and index.css match the preset`,
  );
  process.exit(0);
}

for (const [path, contents] of [
  [options['tokens-json'], json(list)],
  [options.manifest, outputs.manifest],
  [options.module, outputs.module],
  ...Object.entries(outputs.dtcg).map(([name, contents]) => [
    options.dtcg && join(options.dtcg, name),
    contents,
  ]),
]) {
  if (!path) continue;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
  console.log(`wrote ${path}`);
}
