import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { becketPreset } from '../dist/preset.js';
import { formatOklch, parseColor, parseColorAlpha } from './color.mjs';
import { resolveBecketColors } from './contrast.mjs';

// DESIGN.md copies these values by hand until MAV-381 generates it, so drift fails here instead.
// Its frontmatter is two levels of quoted scalars, so it's read line by line instead of with YAML.
// style-check keep: every test below reads the parsed frontmatter.
const frontmatter = {};
let group;
for (const line of readFileSync(new URL('../../../DESIGN.md', import.meta.url), 'utf8')
  .split('\n---\n')[0]
  .split('\n')) {
  if (/^\w+:$/.test(line)) {
    group = line.slice(0, -1);
    frontmatter[group] = {};
    continue;
  }
  const entry = line.match(/^ {2}([\w-]+): "?([^"]*)"?$/);
  if (entry && group) frontmatter[group][entry[1]] = entry[2];
}

// style-check keep: both color tests compare against it; resolving once covers every key.
const resolved = resolveBecketColors();

test('every DESIGN.md color equals its token, a -light key in the light theme', () => {
  assert.deepEqual(
    Object.entries(frontmatter.colors)
      .map(([key, value]) => {
        const [token, mode] = key.endsWith('-light') ? [key.slice(0, -6), 'light'] : [key, 'dark'];
        if (!resolved[mode][token]) return `colors.${key}: no Becket color token "${token}"`;
        if (formatOklch(parseColor(value)) !== formatOklch(resolved[mode][token]))
          return `colors.${key}: DESIGN.md has ${value}, the token is ${formatOklch(resolved[mode][token])}`;
        // resolveBecketColors keeps L, C and h only, so alpha comes from the preset's own value. A
        // reference ("{colors.neutral.800}") parses to null: palette colors are opaque.
        const { tokens, semanticTokens } = becketPreset.theme.extend;
        const raw = (semanticTokens.colors[token] ?? tokens.colors[token])?.value;
        const alpha =
          parseColorAlpha(
            typeof raw === 'object' ? (mode === 'light' ? raw._light : raw.base) : raw,
          )?.alpha ?? 1;
        return parseColorAlpha(value).alpha === alpha
          ? null
          : `colors.${key}: DESIGN.md has alpha ${parseColorAlpha(value).alpha}, the token has ${alpha}`;
      })
      .filter(Boolean),
    [],
  );
});

test('DESIGN.md lists the light value of every listed token that changes in light', () => {
  assert.deepEqual(
    Object.keys(frontmatter.colors).filter(
      (key) =>
        !key.endsWith('-light') &&
        formatOklch(resolved.dark[key]) !== formatOklch(resolved.light[key]) &&
        !(`${key}-light` in frontmatter.colors),
    ),
    [],
  );
});

test('DESIGN.md radii and spacing aliases equal the preset', () => {
  // style-check keep: read for radii, the spacing unit and each alias's step.
  const { tokens } = becketPreset.theme.extend;
  assert.deepEqual(
    frontmatter.rounded,
    Object.fromEntries(Object.entries(tokens.radii).map(([key, { value }]) => [key, value])),
  );
  assert.deepEqual(
    frontmatter.spacing,
    Object.fromEntries(
      ['xs', 'sm', 'md', 'lg', 'xl', '2xl'].map((alias) => [
        alias,
        // An alias points at a numbered step, and a step is the unit times its number.
        `${Number(tokens.spacing[alias].value.match(/^\{spacing\.(\d+)\}$/)[1]) * Number.parseFloat(tokens.spacing.unit.value)}rem`,
      ]),
    ),
  );
});
