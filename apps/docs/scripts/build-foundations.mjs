import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { checkBecketThemeContrast } from '@becket-ui/tokens/theme';

export function buildFoundations({ manifest, contrast }) {
  const pages = new Map(
    [
      ['color', 'Color', ['colors', 'gradients']],
      [
        'typography',
        'Typography',
        ['fonts', 'fontSizes', 'fontWeights', 'letterSpacings', 'lineHeights'],
      ],
      ['spacing', 'Spacing', ['spacing']],
      ['sizing', 'Sizing', ['sizes', 'breakpoints']],
      ['radii', 'Radii', ['radii']],
      ['shadows', 'Shadows', ['shadows']],
    ].map(([file, title, groups]) => [file, { title, groups, rows: [] }]),
  );
  for (const row of manifest) {
    const page = [...pages.values()].find(({ groups }) => groups.includes(row.panda.split('.')[0]));
    if (!page)
      throw new Error(
        `${row.panda}: no Foundations page takes the "${row.panda.split('.')[0]}" group.`,
      );
    page.rows.push(row);
  }
  return new Map(
    [...pages].map(([file, { title, rows }]) => [
      `${file}.mdx`,
      [
        "import { Meta } from '@storybook/addon-docs/blocks';",
        '',
        `<Meta title="Foundations/${title}" />`,
        '',
        `# ${title}`,
        '',
        'Generated from `packages/tokens/figma/manifest.json`, the same values as `@becket-ui/tokens/index.css`.',
        ...(file === 'spacing'
          ? [
              '',
              "16px (four spacing units) isn't a spacing step, on purpose: the scale stays Fibonacci. The medium button's inline padding, the one control inset that needs it, is a component token (`--beckui-button-px-md`) instead.",
            ]
          : []),
        ...[
          {
            intro: [],
            head: ['Token', 'CSS variable', 'Dark', 'Light'],
            rows: rows.map((row) => [row.panda, row.css, row.dark, row.light]),
          },
          ...(file === 'color'
            ? [
                {
                  intro: [
                    '## Contrast',
                    '',
                    'Every pair Becket checks, from `checkBecketThemeContrast()`. Ratios are floored to two decimals, so a ratio shown at the minimum passes.',
                    '',
                  ],
                  head: ['Foreground', 'Background', 'Theme', 'Ratio', 'Minimum', 'Pass'],
                  rows: contrast.results.map((result) => [
                    result.foreground,
                    result.background,
                    result.theme,
                    `${result.ratio}:1`,
                    `${result.minimum}:1`,
                    result.passes ? 'Yes' : 'No',
                  ]),
                },
              ]
            : []),
        ].flatMap(({ intro, head, rows: cells }) => [
          '',
          ...intro,
          // Storybook's MDX has no GFM tables, so they're JSX; each value is a JSON string expression, so MDX never reads it.
          '<table>',
          `  <thead><tr>${head.map((label) => `<th>${label}</th>`).join('')}</tr></thead>`,
          '  <tbody>',
          ...cells.map(
            (row) =>
              `    <tr>${row.map((value) => `<td>{${JSON.stringify(String(value))}}</td>`).join('')}</tr>`,
          ),
          '  </tbody>',
          '</table>',
        ]),
        '',
      ].join('\n'),
    ]),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = new URL('../docs/foundations/', import.meta.url);
  mkdirSync(out, { recursive: true });
  for (const [file, text] of buildFoundations({
    manifest: JSON.parse(
      readFileSync(
        new URL('../../../packages/tokens/figma/manifest.json', import.meta.url),
        'utf8',
      ),
    ),
    contrast: checkBecketThemeContrast(),
  }))
    writeFileSync(new URL(file, out), text);
}
