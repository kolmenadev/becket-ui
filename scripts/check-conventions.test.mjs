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
  assert.deepEqual(
    findDeprecatedUses({
      conventions: '`Field` + `OldField`',
      apiReport: '// @public @deprecated\nexport const OldField: string;\n',
      sources:
        '/**\n * @deprecated Use `NewField`. Removed in 2.0.\n */\nexport const OldField = NewField;\n',
    }),
    ['conventions.md:1: OldField is deprecated. Use `NewField`. Removed in 2.0.'],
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
