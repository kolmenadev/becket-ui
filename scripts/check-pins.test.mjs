import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

// Exact everywhere but peers (MAV-154): a range in a published package's dependencies lets every
// install pick up whatever newer version exists that day.
test('every dependency, devDependency and override is pinned to an exact version', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  // style-check keep: tested once per entry in both loops; inlined, it would be rebuilt each time.
  // A SemVer prerelease and build may hold hyphens and dots (`1.2.3-rc-1+build.5`); a range can't
  // match, because it needs a space, `^`, `~`, `>`, `<`, `x`, `*` or `||`.
  const exact =
    /^(\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?|workspace:\*|npm:@?[^@]+@\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?)$/;
  assert.deepEqual(
    [
      ...[
        'package.json',
        ...['packages', 'apps'].flatMap((folder) =>
          readdirSync(join(root, folder))
            .map((name) => `${folder}/${name}/package.json`)
            .filter((file) => existsSync(join(root, file))),
        ),
      ].flatMap((file) => {
        const manifest = JSON.parse(readFileSync(join(root, file), 'utf8'));
        return [manifest.dependencies, manifest.devDependencies].flatMap((deps) =>
          Object.entries(deps ?? {})
            .filter(([, value]) => !exact.test(value))
            .map(([name, value]) => `${file}: ${name} ${value}`),
        );
      }),
      // A real YAML parse: a line regex missed explicit keys (`? body-parser`), kept the quotes of
      // `'2.4.0'`, and needed fixes for CRLF and comments. A parse error throws, and a file with no
      // overrides has nothing to pin.
      ...Object.entries(
        parse(readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8')).overrides ?? {},
      )
        .filter(([, value]) => !exact.test(value))
        .map(([name, value]) => `pnpm-workspace.yaml: ${name} ${value}`),
    ],
    [],
  );
});

// MAV-545. Before 12.23.0, pnpm doesn't hold lockfile entries to blockExoticSubdeps: a frozen
// install runs a dependency the lockfile moved to another host, a git repo or a local file.
// exotic-subdeps.test.mjs shows the pinned version refusing each.
test('packageManager is pnpm 12.23.0 or newer', () => {
  for (const [packageManager, isAllowed] of [
    [
      JSON.parse(
        readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8'),
      ).packageManager,
      true,
    ],
    ['pnpm@12.23.0', true],
    ['pnpm@12.100.0', true],
    ['pnpm@13.0.0', true],
    ['pnpm@12.26.0+sha512.0123abcd', true],
    ['pnpm@12.22.0', false],
    // A string comparison would put 12.9 above 12.23.
    ['pnpm@12.9.0', false],
    ['pnpm@11.99.0', false],
    ['pnpm@12.23.0-rc.1', false],
    ['yarn@13.0.0', false],
    [undefined, false],
  ]) {
    const version = /^pnpm@(\d+)\.(\d+)\.\d+(\+[0-9A-Za-z.]+)?$/.exec(packageManager ?? '');
    assert.equal(
      Boolean(version) &&
        (Number(version[1]) > 12 || (Number(version[1]) === 12 && Number(version[2]) >= 23)),
      isAllowed,
      `packageManager ${packageManager}: the floor is pnpm 12.23.0`,
    );
  }
});
