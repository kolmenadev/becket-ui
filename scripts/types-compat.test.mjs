import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('the packed declarations typecheck on every pinned compiler, under bundler and node16', (t) => {
  const run = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'types-compat.mjs')], { encoding: 'utf8' });
  for (const line of run.stdout.trim().split('\n')) t.diagnostic(line);
  assert.equal(run.status, 0, `${run.stdout}${run.stderr}`);
  assert.equal(run.stdout.trim().split('\n').length, 8);
});

test('a type newer than the TypeScript 5.0 floor fails the check, naming the compiler and the file', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'becket-types-compat-test-'));
  try {
    // NoInfer arrived in TypeScript 5.4.
    writeFileSync(join(scratch, 'no-infer.tsx'), 'export declare function pick<T>(options: T[], fallback: NoInfer<T>): T;\n');
    const run = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'types-compat.mjs'), join(scratch, 'no-infer.tsx')], { encoding: 'utf8' });
    assert.equal(run.status, 1, `${run.stdout}${run.stderr}`);
    assert.match(run.stdout, /^TypeScript 5\.0\.4 bundler +fail$/m);
    assert.match(run.stdout, /^TypeScript 5\.9\.3 bundler +ok$/m);
    assert.match(run.stderr, /^TypeScript 5\.0\.4 node16:\nno-infer\.tsx\(1,\d+\): error TS2304: Cannot find name 'NoInfer'\.$/m);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
