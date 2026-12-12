import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The 1.0 API freeze list (MAV-341) is a Confluence page; this prints it as markdown from the
// API reports, so it can be regenerated whenever they change (MAV-292):
// node scripts/api-freeze-list.mjs > freeze-list.md

// style-check keep: wraps every name, key and path on the page.
const code = (text) => `\`${text}\``;

// style-check keep: prints the decisions, the summary and the six section tables.
function table(header, rows) {
  return [header, header.map(() => '---'), ...rows]
    .map((row) => `| ${row.join(' | ')} |`)
    .join('\n');
}

// style-check keep: parses the react, preset and theme reports.
function parseReport(text) {
  // api-extractor renames a declaration that clashes with a global (`Text_2`) and exports it
  // under its own name on a separate line.
  // style-check keep: built once; inlined, the map would be rebuilt for every declaration.
  const aliases = new Map(
    [...text.matchAll(/^export \{ (\w+) as (\w+) \}/gm)].map(([, local, name]) => [local, name]),
  );
  return [
    ...text.matchAll(
      /^\/\/ @(public|internal|beta|alpha)( @deprecated)?[^\n]*\n(?:\/\/[^\n]*\n)*(export )?(?:declare )?(?:abstract )?(const|function|type|interface|class|enum|namespace) (\w+)/gm,
    ),
  ].map(([, tag, deprecated, exported, kind, local]) => [
    code(aliases.get(local) ?? local),
    kind,
    // A declaration the report lists but the barrel doesn't export is a type a public prop
    // uses: apps reach it only through `ComponentProps<typeof X>['prop']`.
    !exported && !aliases.has(local)
      ? 'not exported'
      : tag === 'internal'
        ? `internal${deprecated ? ', deprecated; leaves the barrel in rc.1' : ''}`
        : deprecated
          ? 'deprecated; removed in rc.1'
          : 'public',
  ]);
}

export function formatFreezeList({ reports, recipes, cssVars, subpaths, commit, date }) {
  // style-check keep: the summary counts each variable and the table groups them by family.
  const variables = cssVars.map((name) => {
    // Becket's keys in preset/theme-tokens.ts. Panda's preset added the rest (radii-2xl,
    // font-sizes-9xl, fonts-serif…) until MAV-123 removed it.
    if (
      /^--beckui--(radii-(none|sm|md|lg|xl|full)|font-sizes-(base|xs|sm|md|lg|xl|[2-6]xl|text-(xs|sm|md|lg|xl|2xl))|fonts-(sans|mono))$/.test(
        name,
      ) ||
      name === '--beckui--sizes-field'
    ) {
      return [name, 'public'];
    }
    if (/^--beckui--(radii|font-sizes|fonts)-/.test(name)) return [name, 'internal (Panda key)'];
    // The keys defineBecketTheme accepts. Other component variables are recipe arithmetic.
    if (/^--beckui-(button|field|tag)-p[xy]-(sm|md|lg)$/.test(name)) {
      return [name, 'public (density)'];
    }
    // Becket defines brand-*, neutral-50 to neutral-900 and the semantic colors. Every other
    // `<hue>-<step>` palette, neutral-950, current and transparent came from Panda's preset.
    if (name.startsWith('--beckui--colors-')) {
      if (/^--beckui--colors-((?!neutral-)[a-z]+-\d+|neutral-950)$/.test(name)) {
        return [name, 'internal (Panda palette)'];
      }
      return [
        name,
        /^--beckui--colors-(current|transparent)$/.test(name) ? 'internal (Panda key)' : 'public',
      ];
    }
    // Becket's spacing is the Fibonacci steps of spacing-unit, the semantic steps and the em
    // steps for running text; 4 and 6 stay off the scale for `gap` until MAV-194 removes them.
    if (name.startsWith('--beckui--spacing-')) {
      return [
        name,
        /^--beckui--spacing-(0|1|2|3|5|8|13|21|34|55|xs|sm|md|lg|xl|2xl|unit|text-unit|text-\d+)$/.test(
          name,
        )
          ? 'public'
          : 'internal (off-scale step)',
      ];
    }
    return [name, 'internal'];
  });
  // style-check keep: the summary counts these sections and the page prints them; inlined, every
  // report would be parsed twice.
  const sections = [
    [
      'Package subpaths',
      '`package.json` exports',
      ['Package', 'Subpath', '1.0 status'],
      Object.entries(subpaths).flatMap(([name, paths]) =>
        paths.map((path) => [
          code(name),
          code(path),
          // Panda generates these. A Panda major can change them in a Becket 1.x minor, announced
          // in the changelog.
          [
            './css',
            './patterns',
            './jsx',
            './types',
            './tokens',
            './styles.css',
            './recipes',
          ].includes(path)
            ? 'public for Panda users, no semver'
            : 'public',
        ]),
      ),
    ],
    [
      '@becket-ui/react exports',
      'api/react.api.md',
      ['Export', 'Kind', '1.0 status'],
      parseReport(reports.react),
    ],
    [
      '@becket-ui/tokens/preset exports',
      'api/tokens-preset.api.md',
      ['Export', 'Kind', '1.0 status'],
      parseReport(reports.preset),
    ],
    [
      '@becket-ui/tokens/theme exports',
      'api/tokens-theme.api.md',
      ['Export', 'Kind', '1.0 status'],
      parseReport(reports.theme),
    ],
    [
      'Recipes and variant keys',
      'api/tokens-recipes.api.json',
      ['Recipe', 'Variants (keys and values)', '1.0 status'],
      Object.entries(recipes).map(([name, variants]) => [
        code(name),
        Object.entries(variants)
          .filter(([key]) => key !== 'defaultVariants')
          .map(([key, values]) => `${key}: ${values.join(', ')}`)
          .join('; ') || 'none',
        'public',
      ]),
    ],
    [
      'CSS variables',
      'api/tokens-css-vars.api.txt',
      ['Variables', '1.0 status'],
      // One row per family and status, so 554 variables fit on a page; each still appears once.
      [
        ...Map.groupBy(
          variables,
          ([name, status]) =>
            `${
              name.match(
                /^(--beckui--(?:animations|aspect-ratios|blurs|borders|breakpoints|colors|durations|easings|font-sizes|font-weights|fonts|gradients|letter-spacings|line-heights|radii|shadows|sizes|spacing)-|--beckui-[a-z]+-)/,
              )?.[1] ?? name
            }\n${status}`,
        ),
      ].map(([key, members]) => {
        const [family] = key.split('\n');
        return [
          members.length === 1
            ? code(members[0][0])
            : `${code(family)} ${members.map(([name]) => name.slice(family.length)).join(', ')}`,
          members[0][1],
        ];
      }),
      variables.map(([, status]) => status),
    ],
  ];

  return `Generated by \`node scripts/api-freeze-list.mjs\` from the API reports at main ${commit} on ${date}. It lists every entry in the reports with its 1.0 status. Deprecated entries are removed in rc.1 (MAV-288); the internal responsive helpers leave the barrel then, and components import them from \`helpers/responsive\`. Regenerate this page when the reports change.

## Decisions applied

${table(
  ['Surface', '1.0 status'],
  [
    [
      'Components, parts, Props types, `useField`, `FieldContextValue`, `FieldSize`, glyph icons, `LabelCustomColors`, the responsive and spacing types',
      'public',
    ],
    [
      '`normalizeResponsiveValue`, `normalizeGapValue`, `resolveBreakpointAlias`',
      'internal, deprecated; leave the barrel in rc.1',
    ],
    [
      "Types public props use that the barrel doesn't export",
      'not exported; the variant and size unions and a shared `Radius` are exported before rc.1 (MAV-365)',
    ],
    [
      '`@becket-ui/tokens/preset`, `./theme`, `./index.css`, `./theme.example.css`, recipe names and variant keys',
      'public',
    ],
    [
      '`./css`, `./patterns`, `./jsx`, `./types`, `./tokens`, `./styles.css`, `./recipes` runtime',
      'public for Panda users, not covered by Becket semver',
    ],
    [
      "Becket's own scales: `--beckui--colors-*` (brand, neutral, semantic), `--beckui--spacing-*` (Fibonacci, semantic, text, the units), `--beckui--radii-*`, `--beckui--font-sizes-*`, `--beckui--fonts-*`, `--beckui--sizes-field`, density `--beckui-button-*`, `--beckui-field-*`, `--beckui-tag-*`",
      'public',
    ],
    [
      'Panda preset palettes, spacing steps and other keys, other component variables, `--becket-dir`, every other variable and utility class',
      'internal',
    ],
    ['Exports tagged `@deprecated`', 'deprecated; removed in rc.1'],
  ],
)}

## Summary

${table(
  ['Report', 'Entries', 'Public', 'Deprecated', 'Internal or not exported'],
  sections.map(([title, source, , rows, statuses = rows.map((row) => row.at(-1))]) => [
    `${title} (${source.startsWith('`') ? source : code(source)})`,
    statuses.length,
    statuses.filter((status) => status.startsWith('public')).length,
    statuses.filter((status) => status.startsWith('deprecated')).length,
    statuses.filter((status) => !/^(public|deprecated)/.test(status)).length,
  ]),
)}

${sections.map(([title, , header, rows]) => `## ${title}\n\n${table(header, rows)}`).join('\n\n')}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // style-check keep: the repo root, read from nine times below.
  const read = (file) =>
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', file), 'utf8');
  process.stdout.write(
    formatFreezeList({
      reports: {
        react: read('api/react.api.md'),
        preset: read('api/tokens-preset.api.md'),
        theme: read('api/tokens-theme.api.md'),
      },
      recipes: JSON.parse(read('api/tokens-recipes.api.json')),
      // A line is the variable, then its `@deprecated` note when it has one (MAV-364).
      cssVars: read('api/tokens-css-vars.api.txt')
        .split('\n')
        .filter(Boolean)
        .map((line) => line.split(' ')[0]),
      subpaths: Object.fromEntries(
        ['react', 'tokens'].map((name) => [
          `@becket-ui/${name}`,
          Object.keys(JSON.parse(read(`packages/${name}/package.json`)).exports),
        ]),
      ),
      commit: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
      date: new Date().toISOString().slice(0, 10),
    }),
  );
}
