import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { attributeRenames } from './codemods/renames.mjs';

// .design-sync/conventions.md is the README of the Claude Design artifact: the first thing the
// design agent reads. A deprecated name there ends up in hand-off code that breaks in rc.1.
function findDeprecatedUses({ conventions, apiReport, sources }) {
  // style-check keep: built once; inlined, the map would be rebuilt for every line.
  const notes = new Map(
    [
      ...sources.matchAll(
        /@deprecated ([^\n]+)\n(?:[^\n]*\n){0,4}?export (?:const|type|function|interface) (\w+)/g,
      ),
    ].map(([, note, name]) => [name, note.trim()]),
  );
  // style-check keep: built once; inlined, the list would be rebuilt for every line.
  const deprecatedExports = [
    ...apiReport.matchAll(
      /\/\/ @\w+ @deprecated[^\n]*\n(?:\/\/[^\n]*\n)*export (?:declare )?(?:const|type|function|interface|class) (\w+)/g,
    ),
  ].map(([, name]) => name);
  return conventions.split('\n').flatMap((line, index) => [
    ...deprecatedExports
      .filter((name) => new RegExp(`\\b${name}\\b`).test(line))
      .map(
        (name) =>
          `conventions.md:${index + 1}: ${name} is deprecated. ${notes.get(name) ?? 'See api/react.api.md.'}`,
      ),
    // Merged into one object so a rename shared by several components is reported once.
    ...Object.entries(Object.assign({}, ...Object.values(attributeRenames)))
      // A camelCase prop (borderRadius, asContents) can't be an English word in the prose, and
      // asContents takes no value, but a style object key (`borderRadius: …`) is CSS, not the prop.
      // `visual` can be prose, so it counts only before `=`.
      .filter(([old]) =>
        new RegExp(`\\b${old}${/[A-Z]/.test(old) ? '\\b(?!\\s*:)' : '\\s*='}`).test(line),
      )
      .map(
        ([old, replacement]) =>
          `conventions.md:${index + 1}: the ${old} prop is deprecated. Use ${replacement}.`,
      ),
    // The API report lists deprecated exports but not deprecated prop values, so the device words
    // are written out here. MAV-288 removes them, and this list, in rc.1.
    ...Object.entries({ mobile: 'base', tablet: 'md', desktop: 'lg', largeDesktop: 'xl' })
      // Hide's `below` and `from` take a breakpoint, and so does a key in a responsive object
      // (`{ base: 1, tablet: 2 }`). Elsewhere a device word is prose or a free string
      // (`<Radio value="mobile">`).
      .filter(([word]) =>
        new RegExp(
          `\\b(?:below|from)\\s*=\\s*\\{?\\s*["']${word}["']|[{,]\\s*["']?${word}["']?\\s*:`,
        ).test(line),
      )
      .map(
        ([word, breakpoint]) =>
          `conventions.md:${index + 1}: the breakpoint "${word}" is deprecated. Use "${breakpoint}".`,
      ),
  ]);
}

// style-check keep: the repo root, joined in four paths below.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// style-check keep: the real files, read once for the passing case and reused as the fixtures'
// API report and sources so each failing case changes only the text it tests.
const repo = {
  conventions: readFileSync(join(root, '.design-sync', 'conventions.md'), 'utf8'),
  apiReport: readFileSync(join(root, 'api', 'react.api.md'), 'utf8'),
  sources: readdirSync(join(root, 'packages', 'react', 'src'), { recursive: true })
    .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\./.test(file))
    .map((file) => readFileSync(join(root, 'packages', 'react', 'src', file), 'utf8'))
    .join('\n'),
};

test('conventions.md names no deprecated export, prop or breakpoint', () => {
  assert.deepEqual(findDeprecatedUses(repo), []);
});

test('a deprecated prop prints its line and its replacement', () => {
  assert.deepEqual(
    findDeprecatedUses({
      ...repo,
      conventions:
        'Intro\n`Button visual = "primary"`, `<Hide asContents>` and `Tag borderRadius="md"`\n`<Heading withGradient>`',
    }),
    [
      'conventions.md:2: the visual prop is deprecated. Use variant.',
      'conventions.md:2: the borderRadius prop is deprecated. Use radius.',
      'conventions.md:2: the asContents prop is deprecated. Use contents.',
      'conventions.md:3: the withGradient prop is deprecated. Use gradient.',
    ],
  );
});

test('the word "visual" in prose and a borderRadius style key are not props', () => {
  assert.deepEqual(
    findDeprecatedUses({
      ...repo,
      conventions:
        "A visual design, made visually.\n`style={{ borderRadius: 'var(--beckui--radii-md)' }}`",
    }),
    [],
  );
});

test('a deprecated export prints the note from its JSDoc', () => {
  assert.deepEqual(findDeprecatedUses({ ...repo, conventions: '`Field` + `FieldControl`' }), [
    'conventions.md:1: FieldControl is deprecated. Use `FieldInput`. Removed in 1.0.',
  ]);
});

test('a device-word breakpoint, quoted or as a responsive key, prints the token breakpoint to use', () => {
  assert.deepEqual(
    findDeprecatedUses({
      ...repo,
      conventions: [
        '`Hide below="desktop"`',
        "`Hide from='tablet'`",
        '`SimpleGrid columns={{ base: 1, largeDesktop: 4 }}`',
        'On a tablet: two columns. On mobile, one.',
        '`<Radio value=\'mobile\' label="Phone" />`',
        "`Hide from={'tablet'}`",
      ].join('\n'),
    }),
    [
      'conventions.md:1: the breakpoint "desktop" is deprecated. Use "lg".',
      'conventions.md:2: the breakpoint "tablet" is deprecated. Use "md".',
      'conventions.md:3: the breakpoint "largeDesktop" is deprecated. Use "xl".',
      'conventions.md:6: the breakpoint "tablet" is deprecated. Use "md".',
    ],
  );
});

test('an export newly marked @deprecated in the API report is caught with no edit here', () => {
  assert.deepEqual(
    findDeprecatedUses({
      conventions: 'Use `NewThing` for this.',
      apiReport: '// @public @deprecated (undocumented)\nexport const NewThing: string;\n',
      sources: '',
    }),
    ['conventions.md:1: NewThing is deprecated. See api/react.api.md.'],
  );
});
