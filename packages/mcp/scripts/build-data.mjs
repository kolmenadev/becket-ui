#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseRules } from './check-rules.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');
const reactDir = join(repo, 'packages', 'react');
const out = join(here, '..', 'dist', 'data');

const read = (path) => readFileSync(path, 'utf8');

// -- build -----------------------------------------------------------------
const recipes = Object.fromEntries(
  Object.entries(await import('@becket-ui/tokens/recipes'))
    .filter(([, recipe]) => recipe && recipe.variantMap)
    .map(([key, recipe]) => [key, recipe.variantMap]),
);
const pkg = JSON.parse(read(join(reactDir, 'package.json')));
const components = [];
const helpers = [];

// src/index.ts is the source of truth for the public API.
const byFile = new Map();
for (const [, isType, names, folder, file] of read(join(reactDir, 'src', 'index.ts')).matchAll(
  /export\s+(type\s+)?\{([^}]*)\}\s+from\s+'\.\/(components|helpers)\/([\w-]+)'/g,
)) {
  const key = `${folder}/${file}`;
  const entry = byFile.get(key) ?? { folder, file, values: [], types: [] };
  (isType ? entry.types : entry.values).push(
    ...names
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
  );
  byFile.set(key, entry);
}

for (const entry of byFile.values()) {
  if (entry.folder !== 'components') {
    helpers.push({ file: entry.file, exports: entry.values, types: entry.types });
    continue;
  }
  const dtsPath = join(reactDir, 'dist', 'components', `${entry.file}.d.ts`);
  const storiesPath = join(reactDir, 'src', 'components', `${entry.file}.stories.tsx`);
  if (!existsSync(dtsPath)) throw new Error(`Missing ${dtsPath}; build @becket-ui/react first.`);

  const source = read(join(reactDir, 'src', 'components', `${entry.file}.tsx`));
  // Components without stories get an empty source: no title, no examples.
  const storiesSource = existsSync(storiesPath) ? read(storiesPath) : '';
  const storyTitle = storiesSource.match(/title:\s*'([^']+)'/)?.[1] ?? null;
  // One example per exported story.
  const examples = [];
  const lines = storiesSource.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(/^export const (\w+)(?::\s*\w+(?:<[^>]*>)?)?\s*=/);
    if (!match) continue;
    // A story ends at the first top-level line that closes it.
    let end = i;
    while (
      end < lines.length &&
      !/^\};?\s*$/.test(lines[end]) &&
      !(end === i && /;\s*$/.test(lines[end]))
    )
      end += 1;
    examples.push({
      name: match[1],
      code: lines
        .slice(
          i > 0 && /^\s*\*\/\s*$/.test(lines[i - 1])
            ? lines.slice(0, i).findLastIndex((line) => /^\s*\/\*\*/.test(line))
            : i,
          end + 1,
        )
        .join('\n'),
    });
  }
  const componentExports = entry.values.filter((name) => /^[A-Z]/.test(name));
  // A file exporting a family (Glyphs: CheckIcon, CloseIcon, …) is listed under the file name.
  const primary =
    componentExports.includes(entry.file) || componentExports.length !== 1
      ? entry.file
      : componentExports[0];

  const camel = primary[0].toLowerCase() + primary.slice(1);
  const recipe = recipes[camel] ? camel : recipes[`${camel}Recipe`] ? `${camel}Recipe` : null;

  // A family file has no export by its name, so its summary is on its first export (Glyphs: GlyphProps).
  const summaryAt = [new RegExp(`export (?:const|function) ${primary}\\b`), /^export /m]
    .map((pattern) => source.search(pattern))
    .find((at) => at >= 0);
  const beforeSummary = source.slice(0, summaryAt).trimEnd();
  components.push({
    name: primary,
    file: entry.file,
    exports: componentExports,
    hooks: entry.values.filter((name) => /^use[A-Z]/.test(name)),
    types: entry.types,
    group: storyTitle ? storyTitle.split('/')[0] : null,
    storyTitle,
    client: /^\s*['"]use client['"]/.test(source),
    // The story meta's runtime tag (.cursor-config/becket.mdc, Runtime tiers); scripts/check-story-tags.mjs keeps it present and valid.
    runtime: storiesSource.match(/'runtime:(none|optional|enhanced|required)'/)?.[1] ?? null,
    summary:
      summaryAt !== undefined && beforeSummary.endsWith('*/')
        ? beforeSummary
            .slice(beforeSummary.lastIndexOf('/**'))
            .replace(/^\/\*\*|\*\/$/g, '')
            .replace(/^\s*\* ?/gm, '')
            // A tag line (`@public`) says nothing to an agent; a block of tags alone gives no summary.
            .replace(/^\s*@\w+.*$\n?/gm, '')
            .trim() || null
        : null,
    recipe,
    variants: recipe ? recipes[recipe] : null,
    dts: read(dtsPath).trim(),
    examples,
  });
}

mkdirSync(out, { recursive: true });
writeFileSync(
  join(out, 'catalog.json'),
  JSON.stringify({ package: pkg.name, version: pkg.version, components, helpers }, null, 2) + '\n',
);
const css = read(join(repo, 'packages', 'tokens', 'index.css'));
const [base, lightOverrides] = [':where(:root, :host) {', "[data-theme='light'] {"].map(
  (selector) => {
    let text = '';
    const start = css.indexOf(selector);
    if (start >= 0) {
      const open = css.indexOf('{', start);
      let depth = 0;
      for (let i = open; i < css.length; i += 1) {
        if (css[i] === '{') depth += 1;
        if (css[i] === '}' && --depth === 0) {
          text = css.slice(open + 1, i);
          break;
        }
      }
    }
    return Object.fromEntries(
      [...text.matchAll(/(--beckui--[\w-]+):\s*([^;}]+);?/g)].map(([, name, value]) => [
        name,
        value.trim(),
      ]),
    );
  },
);
const light = { ...base, ...lightOverrides };
// Scales are `calc(<unit> * n)`; the second replace shows the computed length so agents see 1.25rem, not a formula.
const resolve = ({ table, value, depth = 0 }) =>
  depth > 5
    ? value
    : value
        .replace(/var\((--beckui--[\w-]+)\)/g, (whole, name) =>
          table[name] ? resolve({ table, value: table[name], depth: depth + 1 }) : whole,
        )
        .replace(
          /^calc\(([\d.]+)(r?em) \* ([\d.]+)\)$/,
          (_, unit, suffix, factor) => `${Number((unit * factor).toFixed(4))}${suffix}`,
        );

// style-check keep: imported once; the token map below reads it for every token.
const presetTheme = (await import('@becket-ui/tokens/preset')).becketPreset.theme.extend;
writeFileSync(
  join(out, 'theme.json'),
  JSON.stringify(
    Object.fromEntries(
      Object.entries({
        colors: [
          'background',
          'text',
          'muted',
          'surface',
          'border',
          'primary',
          'secondary',
          'tertiary',
          'accent',
          'danger',
          'warning',
          'success',
          'info',
          'link',
          'link-hover',
          'link-visited',
          'border-control',
          'focus-ring',
          'indicator',
          'surface-raised',
          'surface-subtle',
          'surface-hover',
          'fill-neutral',
          'fill-neutral-hover',
          'text-on-neutral',
          'text-on-brand',
          'backdrop',
        ],
        spacing: [
          'unit',
          'xs',
          'sm',
          'md',
          'lg',
          'xl',
          '2xl',
          '0',
          '1',
          '2',
          '3',
          '5',
          '8',
          '13',
          '21',
          '34',
          'text-unit',
          'text-1',
          'text-2',
          'text-3',
          'text-5',
          'text-8',
          'text-13',
        ],
        radii: ['none', 'sm', 'md', 'lg', 'xl', 'full'],
        sizes: [
          '5',
          '8',
          '13',
          '21',
          '34',
          '55',
          'xs',
          'sm',
          'md',
          'lg',
          'xl',
          '2xl',
          '3xl',
          '4xl',
          '5xl',
          '6xl',
          '7xl',
          '8xl',
          'prose',
          'field',
        ],
        'font-sizes': [
          'base',
          'xs',
          'sm',
          'md',
          'lg',
          'xl',
          '2xl',
          '3xl',
          '4xl',
          '5xl',
          '6xl',
          'text-xs',
          'text-sm',
          'text-md',
          'text-lg',
          'text-xl',
          'text-2xl',
        ],
        shadows: ['sm', 'md', 'lg', 'elevated', 'raised', 'overlay'],
        fonts: ['sans', 'mono'],
      }).map(([group, keys]) => [
        group,
        keys
          .map((key) => `--beckui--${group}-${key}`)
          .filter((name) => base[name])
          .map((name) => {
            const dark = resolve({ table: base, value: base[name] });
            const lightValue = resolve({ table: light, value: light[name] });
            // style-check keep: read twice below, for the token and for the semantic token of that name.
            const [groupKey, tokenKey] = [group, name.replace(`--beckui--${group}-`, '')].map(
              (part) => part.replace(/-(\w)/g, (_, char) => char.toUpperCase()),
            );
            // The preset's `deprecated` note, so agents see the replacement before its removal (MAV-364).
            const deprecated =
              presetTheme.tokens[groupKey]?.[tokenKey]?.deprecated ??
              presetTheme.semanticTokens[groupKey]?.[tokenKey]?.deprecated;
            return {
              token: name.replace(`--beckui--${group}-`, ''),
              cssVar: `var(${name})`,
              value: dark,
              ...(lightValue !== dark ? { light: lightValue } : {}),
              ...(deprecated ? { deprecated } : {}),
            };
          }),
      ]),
    ),
    null,
    2,
  ) + '\n',
);
copyFileSync(join(reactDir, 'guides', 'building-with-becket.md'), join(out, 'guidelines.md'));
// Each rule's kind, id and lines in guidelines.md, so get_guidelines can return one kind (MAV-102).
const { rules, problems } = parseRules({
  guide: read(join(reactDir, 'guides', 'building-with-becket.md')),
  codingStyle: read(join(repo, 'docs', 'CODING-STYLE.md')),
});
if (problems.length > 0)
  throw new Error(
    `building-with-becket.md has ${problems.length} rule tag problem(s); run node packages/mcp/scripts/check-rules.mjs.`,
  );
writeFileSync(join(out, 'rules.json'), JSON.stringify(rules, null, 2) + '\n');
// The style-prop values index.css ships a class for (MAV-359). review_usage flags any other literal:
// the types reject it (MAV-194), but plain JavaScript and casts don't.
writeFileSync(
  join(out, 'style-values.json'),
  JSON.stringify(
    Object.fromEntries(
      Object.entries(await import('@becket-ui/tokens/preset')).filter(([name]) =>
        ['gapValues', 'textFontSizeValues', 'textColorValues'].includes(name),
      ),
    ),
    null,
    2,
  ) + '\n',
);

console.log(
  `mcp data: ${components.length} component files, ${components.reduce((n, c) => n + c.exports.length, 0)} component exports, @becket-ui/react ${pkg.version}`,
);
