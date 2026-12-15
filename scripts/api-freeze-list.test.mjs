import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { formatFreezeList } from './api-freeze-list.mjs';

// style-check keep: the script, run once on the real reports and read by three tests.
const page = execFileSync(
  process.execPath,
  [join(dirname(fileURLToPath(import.meta.url)), 'api-freeze-list.mjs')],
  { encoding: 'utf8' },
);

test('every variable in the report appears once in the grouped CSS table', () => {
  assert.deepEqual(
    page
      .slice(page.indexOf('## CSS variables'))
      .split('\n')
      .flatMap((line) => {
        const [, family, keys] = line.match(/^\| `([^`]+)`(?: ([^|]+))? \|/) ?? [];
        if (!family) return [];
        return keys
          ? keys
              .trim()
              .split(', ')
              .map((key) => `${family}${key}`)
          : [family];
      })
      .toSorted(),
    readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', 'api', 'tokens-css-vars.api.txt'),
      'utf8',
    )
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split(' ')[0])
      .toSorted(),
  );
});

test('aliased exports keep their public name and reachable types are marked not exported', () => {
  assert.match(page, /^\| `Text` \| const \| public \|$/m);
  assert.doesNotMatch(page, /Text_2/);
  assert.match(page, /^\| `ButtonOwnProps` \| type \| not exported \|$/m);
});

test('no entry is left without a decision', () => {
  assert.doesNotMatch(page, /open question|\| undefined \|/);
});

test('Becket scales are public and Panda preset leftovers internal', () => {
  assert.equal(
    formatFreezeList({
      reports: { react: '', preset: '', theme: '' },
      recipes: {},
      cssVars: [
        '--beckui--colors-primary',
        '--beckui--colors-neutral-50',
        '--beckui--colors-brand-becket-yellow',
        '--beckui--colors-amber-50',
        '--beckui--spacing-8',
        '--beckui--spacing-text-3',
        '--beckui--spacing-6',
        '--beckui-button-px-md',
        '--beckui-avatar-size',
        '--becket-dir',
      ],
      subpaths: { '@becket-ui/tokens': ['.', './css'] },
      commit: 'abc1234',
      date: '2026-12-08',
    })
      .split('## CSS variables')[1]
      .trim(),
    [
      '| Variables | 1.0 status |',
      '| --- | --- |',
      '| `--beckui--colors-` primary, neutral-50, brand-becket-yellow | public |',
      '| `--beckui--colors-amber-50` | internal (Panda palette) |',
      '| `--beckui--spacing-` 8, text-3 | public |',
      '| `--beckui--spacing-6` | internal (off-scale step) |',
      '| `--beckui-button-px-md` | public (density) |',
      '| `--beckui-avatar-size` | internal |',
      '| `--becket-dir` | internal |',
    ].join('\n'),
  );
});

test("Panda's leftover keys are internal and Becket's own stay public", () => {
  for (const [name, status] of [
    ['--beckui--radii-2xl', 'internal (Panda key)'],
    ['--beckui--font-sizes-9xl', 'internal (Panda key)'],
    ['--beckui--fonts-serif', 'internal (Panda key)'],
    ['--beckui--colors-neutral-950', 'internal (Panda palette)'],
    ['--beckui--radii-md', 'public'],
    ['--beckui--colors-neutral-900', 'public'],
  ]) {
    assert.ok(
      formatFreezeList({
        reports: { react: '', preset: '', theme: '' },
        recipes: {},
        cssVars: [name],
        subpaths: {},
        commit: 'abc1234',
        date: '2026-12-10',
      }).includes(`| \`${name}\` | ${status} |`),
      name,
    );
  }
});

test("every variable MAV-123 removed with Panda's preset was internal", () => {
  // Compared by name: a variable whose `@deprecated` note changed since c661de1 is still there.
  // style-check keep: read once; inlined into the filter, the report would be read for every name.
  const current = new Set(
    readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', 'api', 'tokens-css-vars.api.txt'),
      'utf8',
    )
      .split('\n')
      .map((line) => line.split(' ')[0]),
  );
  // c661de1 is main just before MAV-123, when the report still listed the preset's variables.
  const removed = execFileSync('git', ['show', 'c661de1:api/tokens-css-vars.api.txt'], {
    encoding: 'utf8',
  })
    .split('\n')
    .map((line) => line.split(' ')[0])
    .filter((name) => name && !current.has(name))
    // Public, deprecated in 0.12.0 and removed in the last breaking 0.x release (MAV-288), not by MAV-123.
    .filter(
      (name) =>
        ![
          '--beckui--colors-light-background',
          '--beckui--colors-light-text',
          '--beckui--shadows-outline',
        ].includes(name),
    );
  // MAV-123's 395, plus spacing-4 and spacing-6, which MAV-194 removed after Becket kept them.
  assert.equal(removed.length, 397);
  assert.doesNotMatch(
    formatFreezeList({
      reports: { react: '', preset: '', theme: '' },
      recipes: {},
      cssVars: removed,
      subpaths: {},
      commit: 'abc1234',
      date: '2026-12-10',
    }).split('## CSS variables')[1],
    /\| public/,
  );
});
