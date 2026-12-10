import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { contrastPairs } from '../theme/contrast.mjs';

// Runs the real script on a copy of the package, with at most one edit to one file, so each
// policy case is the build's own exit code and message, not a reimplementation of its rules.
function checkTokensWith(edit) {
  const copy = mkdtempSync(join(tmpdir(), 'becket-check-tokens-'));
  try {
    for (const file of [
      'package.json',
      'index.css',
      'scripts/check-tokens.mjs',
      'theme/color.mjs',
      'theme/contrast.mjs',
      'theme/scale.test.mjs',
    ]) {
      cpSync(new URL(`../${file}`, import.meta.url), join(copy, file), { recursive: true });
    }
    if (edit) {
      const source = readFileSync(join(copy, edit.file), 'utf8');
      assert.ok(source.includes(edit.find), `${edit.file} no longer contains ${edit.find}`);
      writeFileSync(join(copy, edit.file), source.replace(edit.find, edit.replace));
    }
    return spawnSync(process.execPath, [join(copy, 'scripts/check-tokens.mjs')], {
      encoding: 'utf8',
    });
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

// The gap cases add one that fails in both themes (no canvas text reaches 21:1), on top of the
// default theme's own known gaps (MAV-72, MAV-201).
function withSyntheticGap(fields) {
  return {
    file: 'theme/contrast.mjs',
    find: 'export const contrastPairs = [\n',
    replace: `export const contrastPairs = [\n  { foreground: 'text', background: 'background', level: 'known-gap', use: 'synthetic gap', ${fields} },\n`,
  };
}

test('the default theme passes, and its known gaps name the tickets that close them by 0.13.0', () => {
  const run = checkTokensWith();
  assert.equal(run.status, 0, run.stderr);
  for (const row of run.stdout.match(/^.* known gap$/gm) ?? [])
    assert.match(row, /known-gap MAV-(72|201) until 0\.13\.0/);
  // Every pair is checked in dark and light; counted from the table so a new pair doesn't break this.
  assert.match(
    run.stdout,
    new RegExp(`${contrastPairs.length * 2} contrast rows: 0 failures, \\d+ known gaps\\.`),
  );
});

test('a known gap before its until is tolerated in both themes', () => {
  const own = checkTokensWith().stdout.match(/ known gap$/gm)?.length ?? 0;
  const run = checkTokensWith(withSyntheticGap("minimum: 21, issue: 'MAV-1', until: '99.0.0'"));
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.match(/ known gap$/gm)?.length, own + 2);
  assert.ok(run.stdout.includes(`0 failures, ${own + 2} known gaps.`), run.stdout);
});

test('a known gap without an issue fails the build and names the pair', () => {
  const run = checkTokensWith(withSyntheticGap("minimum: 21, until: '99.0.0'"));
  assert.equal(run.status, 1);
  assert.match(
    run.stderr,
    /synthetic gap \(dark\) is [\d.]+:1, needs 21:1: a known gap needs an issue/,
  );
});

test('a known gap fails the build once the package reaches its until', () => {
  const run = checkTokensWith(
    withSyntheticGap(
      `minimum: 21, issue: 'MAV-1', until: '${JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version}'`,
    ),
  );
  assert.equal(run.status, 1);
  assert.match(
    run.stderr,
    /synthetic gap \(dark\) is [\d.]+:1, needs 21:1: known gap MAV-1 expired/,
  );
});

test('a known gap that now passes in every theme must be promoted to required', () => {
  const run = checkTokensWith(withSyntheticGap("minimum: 1, issue: 'MAV-1', until: '99.0.0'"));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /synthetic gap now passes: promote to required/);
});

test('a required pair below its minimum fails the build with its ratio', () => {
  const run = checkTokensWith({
    file: 'theme/contrast.mjs',
    find: "primary: 'oklch(0.75 0.15 78)'",
    replace: "primary: 'oklch(0.55 0.15 78)'",
  });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /label on a filled primary control\s+dark\s+3\.52:1\s+4\.5:1\s+required\s+FAIL/);
  assert.match(run.stderr, /label on a filled primary control \(dark\) is 3\.52:1, needs 4\.5:1/);
});

test('an off-scale key, a missing token or a raw length in a recipe fails the build', () => {
  const run = checkTokensWith({
    file: 'index.css',
    // The recipe rules, not the layer-order statement that also starts with `@layer recipes {`.
    find: '@layer recipes {\n  @layer base {',
    replace:
      '@layer recipes {\n  @layer base {\n    .injected { padding: 5px; margin: var(--beckui--spacing-6); color: var(--beckui--nope); }',
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /index\.css offScaleKeys: var\(--beckui--spacing-6\)/);
  assert.match(run.stderr, /index\.css missingTokens: --beckui--nope/);
  assert.match(run.stderr, /index\.css rawLengths: padding: 5px/);
});
