#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { becketPreset } from '../packages/tokens/dist/preset.js';
import { formatOklch, parseColorAlpha } from '../packages/tokens/theme/color.mjs';
import { resolveBecketColors } from '../packages/tokens/theme/contrast.mjs';

// Only the token values are generated. Every word around them, and every key, stays hand-written,
// so the token list in each file is whatever the file already names.
// style-check keep: exported for design-md.test.mjs.
export function generateDesignFiles({ design, sidecar, preset, colors }) {
  const { tokens, semanticTokens, breakpoints } = preset.theme.extend;
  // style-check keep: it calls itself, and spacing, type, radii and shadows all read it.
  const resolveToken = (path, mode = 'dark') => {
    const [, group, key] = path.match(/^(\w+)\.(.+)$/);
    // The semantic token comes first, as in the preset: shadows.raised is semantic, shadows.md isn't.
    const value = (semanticTokens[group]?.[key] ?? tokens[group]?.[key])?.value;
    if (value == null) throw new Error(`No Becket token "${path}".`);
    const raw =
      typeof value === 'object'
        ? ((mode === 'light' ? value._light : value._dark) ?? value.base)
        : value;
    const reference = raw.match(/^\{([\w.-]+)\}$/);
    if (reference) return resolveToken(reference[1], mode);
    const product = raw.match(/^calc\(\{([\w.-]+)\} \* ([\d.]+)\)$/);
    if (!product) return raw;
    const [, amount, unit] = resolveToken(product[1], mode).match(/^([\d.]+)([a-z%]*)$/);
    // toFixed drops float noise such as 0.25 * 3 = 0.75000000000000001.
    return `${Number((Number(amount) * Number(product[2])).toFixed(4))}${unit}`;
  };
  // style-check keep: DESIGN.md's colors, the sidecar's canonical values and its css fallbacks read it.
  const formatColor = (token, mode) => {
    if (!colors[mode][token]) throw new Error(`No Becket color token "${token}".`);
    // resolveBecketColors keeps L, C and h only, so alpha comes from the preset's own value. A
    // reference ("{colors.neutral.800}") parses to null: palette colors are opaque.
    const raw = (semanticTokens.colors[token] ?? tokens.colors[token])?.value;
    const alpha =
      parseColorAlpha(
        typeof raw === 'object' ? ((mode === 'light' ? raw._light : raw._dark) ?? raw.base) : raw,
      )?.alpha ?? 1;
    return alpha === 1
      ? formatOklch(colors[mode][token])
      : formatOklch(colors[mode][token]).replace(/\)$/, ` / ${alpha})`);
  };
  const text = design.replaceAll('\r\n', '\n');
  const end = text.indexOf('\n---\n', 4) + 1;
  const json = JSON.parse(sidecar);
  return {
    design: `${[
      [
        'colors',
        text
          .slice(0, end)
          .match(/^colors:\n((?: {2}.*\n)*)/m)[1]
          .split('\n')
          .map((line) => line.match(/^ {2}([\w-]+):/)?.[1])
          .filter((key) => key && !key.endsWith('-light'))
          .flatMap((key) =>
            formatColor(key, 'dark') === formatColor(key, 'light')
              ? [`${key}: ${JSON.stringify(formatColor(key, 'dark'))}`]
              : [
                  `${key}: ${JSON.stringify(formatColor(key, 'dark'))}`,
                  `${key}-light: ${JSON.stringify(formatColor(key, 'light'))}`,
                ],
          ),
      ],
      [
        'typography',
        // The one hand-written table: which font, size, weight and line-height token each role uses.
        Object.entries({
          display: ['sans', '4xl', 'bold', 'tight'],
          headline: ['sans', '2xl', 'bold', 'tight'],
          title: ['sans', 'lg', 'bold', 'tight'],
          body: ['sans', 'md', 'normal', 'normal'],
          label: ['sans', 'md', 'bold', 'normal'],
          code: ['mono', 'sm', 'normal', 'normal'],
        }).flatMap(([role, [font, size, weight, lineHeight]]) => [
          `${role}:`,
          `  fontFamily: ${JSON.stringify(resolveToken(`fonts.${font}`))}`,
          `  fontSize: ${JSON.stringify(resolveToken(`fontSizes.${size}`))}`,
          `  fontWeight: ${resolveToken(`fontWeights.${weight}`)}`,
          `  lineHeight: ${resolveToken(`lineHeights.${lineHeight}`)}`,
        ]),
      ],
      [
        'rounded',
        Object.keys(tokens.radii).map(
          (key) => `${key}: ${JSON.stringify(resolveToken(`radii.${key}`))}`,
        ),
      ],
      [
        'spacing',
        // The aliases (xs to 2xl) are the steps that point at a numbered one.
        Object.entries(tokens.spacing)
          .filter(([, { value }]) => /^\{spacing\.\d+\}$/.test(value))
          .map(([key]) => `${key}: ${JSON.stringify(resolveToken(`spacing.${key}`))}`),
      ],
    ].reduce(
      (head, [key, lines]) =>
        head.replace(
          new RegExp(`^${key}:\\n(?: {2}.*\\n)*`, 'm'),
          () => `${key}:\n${lines.map((line) => `  ${line}\n`).join('')}`,
        ),
      text.slice(0, end),
    )}${text.slice(end)}`,
    sidecar: `${JSON.stringify(
      {
        ...json,
        extensions: {
          ...json.extensions,
          colorMeta: Object.fromEntries(
            Object.entries(json.extensions.colorMeta).map(([token, meta]) => [
              token,
              { ...meta, canonical: formatColor(token, 'dark') },
            ]),
          ),
          shadows: json.extensions.shadows.map((shadow) =>
            // focus-ring isn't a shadow token: recipes build it from the focusRing color.
            shadow.name in tokens.shadows || shadow.name in semanticTokens.shadows
              ? {
                  ...shadow,
                  value: resolveToken(`shadows.${shadow.name}`),
                  purpose: shadow.purpose.replace(
                    /(Light theme: ).*\.$/,
                    (_, label) => `${label}${resolveToken(`shadows.${shadow.name}`, 'light')}.`,
                  ),
                }
              : shadow,
          ),
          breakpoints: Object.entries(breakpoints).map(([name, value]) => ({ name, value })),
        },
        components: json.components.map((component) => ({
          ...component,
          css: component.css.replace(
            /var\(--beckui--colors-([a-z0-9-]+), ([^()]*(?:\([^()]*\))?)\)/g,
            (_, name) =>
              `var(--beckui--colors-${name}, ${formatColor(
                name.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase()),
                'dark',
              )})`,
          ),
        })),
      },
      null,
      2,
    )}\n`,
  };
}

// realpath, because Node resolves the entry module through symlinks: a checkout reached through one
// would otherwise skip this block, and --check would pass without checking.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const current = {
    design: readFileSync(join(root, 'DESIGN.md'), 'utf8'),
    sidecar: readFileSync(join(root, '.impeccable/design.json'), 'utf8'),
  };
  const expected = generateDesignFiles({
    ...current,
    preset: becketPreset,
    colors: resolveBecketColors(),
  });
  let hasDrift = false;
  for (const [key, path] of [
    ['design', 'DESIGN.md'],
    ['sidecar', '.impeccable/design.json'],
  ]) {
    if (current[key].replaceAll('\r\n', '\n') === expected[key]) continue;
    if (!process.argv.includes('--check')) {
      writeFileSync(join(root, path), expected[key]);
      continue;
    }
    console.error(`${path} is out of date. Run: node scripts/design-md.mjs`);
    // git prints the diff because Node 22.12 has no text diff, and every clone of this repo has git.
    const scratch = mkdtempSync(join(tmpdir(), 'becket-design-md-'));
    writeFileSync(join(scratch, basename(path)), expected[key]);
    spawnSync(
      'git',
      ['diff', '--no-index', '--no-color', '--', join(root, path), join(scratch, basename(path))],
      {
        stdio: 'inherit',
      },
    );
    rmSync(scratch, { recursive: true, force: true });
    hasDrift = true;
  }
  if (hasDrift) process.exit(1);
}
