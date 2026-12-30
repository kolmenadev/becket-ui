import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

// Without a timeout, a job that hangs holds its token, and its concurrency group, for GitHub's six
// hours.
test('every workflow job sets timeout-minutes', (t) => {
  const fixture = mkdtempSync(join(tmpdir(), 'becket-job-timeouts-'));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  writeFileSync(
    join(fixture, 'ci.yml'),
    `jobs:
  quick:
    timeout-minutes: 5
  none:
    runs-on: ubuntu-latest
  empty:
    timeout-minutes:
  zero:
    timeout-minutes: 0
  negative:
    timeout-minutes: -1
  word:
    timeout-minutes: soon
  commented:
    # timeout-minutes: 5
    runs-on: ubuntu-latest
  step-only:
    steps:
      - run: pnpm test
        timeout-minutes: 5
  in-a-script:
    steps:
      - run: |
          timeout-minutes: 5
  local-call:
    uses: ./.github/workflows/more.yaml
  outside-call:
    uses: octo-org/repo/.github/workflows/build.yml@v1
`,
  );
  writeFileSync(join(fixture, 'more.yaml'), 'jobs: { flow: { runs-on: ubuntu-latest } }');
  writeFileSync(join(fixture, 'notes.md'), 'jobs: { ignored: {} }');

  for (const [folder, missing] of [
    [fileURLToPath(new URL('../.github/workflows', import.meta.url)), []],
    [
      fixture,
      [
        'ci.yml: none',
        'ci.yml: empty',
        'ci.yml: zero',
        'ci.yml: negative',
        'ci.yml: word',
        'ci.yml: commented',
        'ci.yml: step-only',
        'ci.yml: in-a-script',
        'ci.yml: outside-call',
        'more.yaml: flow',
      ],
    ],
  ]) {
    assert.deepEqual(
      readdirSync(folder)
        .filter((file) => /\.ya?ml$/.test(file))
        .toSorted()
        .flatMap((file) =>
          Object.entries(parse(readFileSync(join(folder, file), 'utf8')).jobs)
            // GitHub rejects timeout-minutes on a job that calls another workflow. One in this repo
            // is checked in its own file; one from outside can't be, so it's reported.
            .filter(
              ([, job]) =>
                !(job['timeout-minutes'] > 0) && !job.uses?.startsWith('./.github/workflows/'),
            )
            .map(([name]) => `${file}: ${name}`),
        ),
      missing,
      `Jobs in ${folder} with no timeout-minutes don't match`,
    );
  }
});
