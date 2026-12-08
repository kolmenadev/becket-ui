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
      // asContents takes no value; `visual` can, so it counts only with `=`.
      .filter(([old]) => new RegExp(`\\b${old}${/[A-Z]/.test(old) ? '\\b' : '='}`).test(line))
      .map(
        ([old, replacement]) =>
          `conventions.md:${index + 1}: the ${old} prop is deprecated. Use ${replacement}.`,
      ),
    // The API report lists deprecated exports but not deprecated prop values, so the device words
    // are written out here. MAV-288 removes them, and this list, in rc.1.
    ...Object.entries({ mobile: 'base', tablet: 'md', desktop: 'lg', largeDesktop: 'xl' })
      .filter(([word]) => line.includes(`"${word}"`))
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
        'Intro\n`Button visual="primary"`, `<Hide asContents>` and `Tag borderRadius="md"`',
    }),
    [
      'conventions.md:2: the visual prop is deprecated. Use variant.',
      'conventions.md:2: the borderRadius prop is deprecated. Use radius.',
      'conventions.md:2: the asContents prop is deprecated. Use contents.',
    ],
  );
});

test('the word "visual" in prose is not a prop', () => {
  assert.deepEqual(
    findDeprecatedUses({ ...repo, conventions: 'A visual design, made visually.' }),
    [],
  );
});

test('a deprecated export prints the note from its JSDoc', () => {
  assert.deepEqual(findDeprecatedUses({ ...repo, conventions: '`Field` + `FieldControl`' }), [
    'conventions.md:1: FieldControl is deprecated. Use `FieldInput`. Removed in 1.0.',
  ]);
});

test('a device-word breakpoint prints the token breakpoint to use', () => {
  assert.deepEqual(findDeprecatedUses({ ...repo, conventions: '`Hide below="desktop"`' }), [
    'conventions.md:1: the breakpoint "desktop" is deprecated. Use "lg".',
  ]);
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
