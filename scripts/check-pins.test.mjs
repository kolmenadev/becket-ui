import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// Exact everywhere but peers (MAV-154): a range in a published package's dependencies lets every
// install pick up whatever newer version exists that day.
test('every dependency, devDependency and override is pinned to an exact version', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  // style-check keep: tested once per entry in both loops; inlined, it would be rebuilt each time.
  // A SemVer prerelease and build may hold hyphens and dots (`1.2.3-rc-1+build.5`); a range can't
  // match, because it needs a space, `^`, `~`, `>`, `<`, `x`, `*` or `||`.
  const exact =
    /^(\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?|workspace:\*|npm:@?[^@]+@\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?)$/;
  // pnpm-workspace.yaml has no YAML parser at the root; the overrides are one `name: value` per
  // indented line, with comments and quoted names. The value runs to a comment or the line's end, so
  // `2.4.0 || ^3.0.0` is read whole, and \r?\n reads a CRLF checkout the same as LF.
  // style-check keep: the length check below catches a parse that finds nothing, which would pass.
  const overrides = readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8')
    .split(/^overrides:\r?\n/m)[1]
    // A comment at column zero can sit inside the mapping, so only a key ends it.
    .split(/^[^\s#]/m)[0]
    .split(/\r?\n/)
    .map((line) => line.match(/^ {2}'?([^'#:\s][^':]*)'?:\s*([^#]*?)\s*(?:#.*)?$/))
    .filter(Boolean);
  assert.ok(overrides.length > 0, 'pnpm-workspace.yaml lists no overrides');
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
      ...overrides
        .filter(([, , value]) => !exact.test(value))
        .map(([, name, value]) => `pnpm-workspace.yaml: ${name} ${value}`),
    ],
    [],
  );
});
