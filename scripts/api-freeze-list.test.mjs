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
      '| `--beckui--spacing-6` | internal (Panda step) |',
      '| `--beckui-button-px-md` | public (density) |',
      '| `--beckui-avatar-size` | internal |',
      '| `--becket-dir` | internal |',
    ].join('\n'),
  );
});
