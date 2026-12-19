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

test("a type newer than the TypeScript 5.0 floor fails the check, naming the compiler and the file, and a dependency's type error doesn't", () => {
  const scratch = mkdtempSync(join(tmpdir(), 'becket-types-compat-test-'));
  try {
    // A checkout path can have spaces, and tsc prints them as they are.
    writeFileSync(join(scratch, 'third party.d.ts'), 'export declare const thirdParty: Missing;\n');
    // NoInfer arrived in TypeScript 5.4.
    writeFileSync(
      join(scratch, 'no-infer.tsx'),
      `/// <reference path=${JSON.stringify(join(scratch, 'third party.d.ts').replaceAll('\\', '/'))} />\nexport declare function pick<T>(options: T[], fallback: NoInfer<T>): T;\n`,
    );
    const run = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'types-compat.mjs'), join(scratch, 'no-infer.tsx')], { encoding: 'utf8' });
    assert.equal(run.status, 1, `${run.stdout}${run.stderr}`);
    assert.match(run.stdout, /^TypeScript 5\.0\.4 bundler +fail$/m);
    assert.match(run.stdout, /^TypeScript 5\.9\.3 bundler +ok$/m);
    assert.match(run.stderr, /^TypeScript 5\.0\.4 node16:\nno-infer\.tsx\(2,\d+\): error TS2304: Cannot find name 'NoInfer'\.$/m);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("a dependency's syntax error, which stops tsc before the type check, fails the check instead of hiding a Becket error", () => {
  const scratch = mkdtempSync(join(tmpdir(), 'becket-types-compat-test-'));
  try {
    writeFileSync(join(scratch, 'third-party.d.ts'), 'export type ThirdParty = ;\n');
    writeFileSync(
      join(scratch, 'hidden-error.tsx'),
      `/// <reference path=${JSON.stringify(join(scratch, 'third-party.d.ts').replaceAll('\\', '/'))} />\nexport { NotExported } from '@becket-ui/tokens/theme';\n`,
    );
    const run = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'types-compat.mjs'), join(scratch, 'hidden-error.tsx')], { encoding: 'utf8' });
    assert.equal(run.status, 1, `${run.stdout}${run.stderr}`);
    assert.equal(run.stdout.match(/ fail$/gm)?.length, 8, run.stdout);
    assert.match(run.stderr, /^TypeScript 5\.0\.4 bundler:\ntsc stopped before it finished checking Becket's types:\n\S*third-party\.d\.ts\(1,\d+\): error TS1110/m);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
