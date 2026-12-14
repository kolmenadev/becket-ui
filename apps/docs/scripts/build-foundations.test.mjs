import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { checkBecketThemeContrast } from '@becket-ui/tokens/theme';

import { buildFoundations } from './build-foundations.mjs';

const manifest = JSON.parse(
  readFileSync(new URL('../../../packages/tokens/figma/manifest.json', import.meta.url), 'utf8'),
);
const contrast = checkBecketThemeContrast();

test('puts sample manifest rows on their page with the CSS variable and both values', () => {
  // style-check keep: built once for the eleven rows below; inlined, the loop would rebuild every page each pass.
  const pages = buildFoundations({ manifest, contrast });
  for (const [prefix, file] of [
    ['colors.text', 'color'],
    ['colors.danger', 'color'],
    ['gradients.', 'color'],
    ['fonts.sans', 'typography'],
    ['fontSizes.md', 'typography'],
    ['fontWeights.', 'typography'],
    ['letterSpacings.wide', 'typography'],
    ['spacing.md', 'spacing'],
    ['sizes.', 'sizing'],
    ['radii.md', 'radii'],
    ['shadows.md', 'shadows'],
  ]) {
    const row = manifest.find(({ panda }) => panda.startsWith(prefix));
    assert.ok(row, `the manifest has a ${prefix} row`);
    assert.ok(
      pages
        .get(`${file}.mdx`)
        .includes(
          `<tr>${[row.panda, row.css, row.dark, row.light].map((value) => `<td>{${JSON.stringify(value)}}</td>`).join('')}</tr>`,
        ),
      `${row.panda} is on ${file}.mdx`,
    );
  }
});

test('lists every color token, and one contrast row per checked pair with its ratio', () => {
  const color = buildFoundations({ manifest, contrast }).get('color.mdx');
  for (const { panda } of manifest.filter(({ panda }) => panda.startsWith('colors.')))
    assert.ok(color.includes(`<tr><td>{${JSON.stringify(panda)}}</td>`), panda);
  const rows = color
    .slice(color.indexOf('## Contrast'))
    .split('\n')
    .filter((line) => line.trim().startsWith('<tr><td>'));
  assert.equal(rows.length, contrast.results.length);
  contrast.results.forEach((result, index) =>
    assert.equal(
      rows[index].trim(),
      `<tr>${[
        result.foreground,
        result.background,
        result.theme,
        `${result.ratio}:1`,
        `${result.minimum}:1`,
        result.passes ? 'Yes' : 'No',
      ]
        .map((value) => `<td>{${JSON.stringify(value)}}</td>`)
        .join('')}</tr>`,
    ),
  );
});

test('refuses a token group no page takes', () => {
  assert.throws(
    () =>
      buildFoundations({
        manifest: [
          { panda: 'zIndex.modal', css: '--beckui--z-index-modal', dark: '1400', light: '1400' },
        ],
        contrast,
      }),
    /zIndex\.modal: no Foundations page takes the "zIndex" group/,
  );
});
