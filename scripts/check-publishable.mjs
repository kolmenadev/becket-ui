#!/usr/bin/env node
// `changeset publish` publishes every package that isn't `"private": true` (Changesets' `ignore`
// only skips versioning), and a published package that depends on a private one breaks on install.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const publishable = new Set(['@becket-ui/react', '@becket-ui/tokens', '@becket-ui/mcp']);

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const packages = ['apps', 'packages']
  .filter((group) => existsSync(join(root, group)))
  .flatMap((group) =>
    readdirSync(join(root, group), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => {
        const dir = join(root, group, entry.name);
        const file = join(dir, 'package.json');
        return existsSync(file) ? { dir, json: JSON.parse(readFileSync(file, 'utf8')) } : null;
      }),
  )
  .filter(Boolean);

// style-check keep: read once, not on every pass of the loop below that checks each dependency.
const privateNames = new Set(packages.filter(({ json }) => json.private).map(({ json }) => json.name));
const errors = [];

if (!JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).private) errors.push('package.json (root): must be "private": true');

for (const { dir, json } of packages) {
  const where = relative(root, dir);
  if (!publishable.has(json.name)) {
    if (!json.private) {
      errors.push(`${where} (${json.name}): not in the publish allowlist, so it must be "private": true`);
    }
    continue;
  }
  if (json.private) errors.push(`${where} (${json.name}): in the publish allowlist but marked private`);
  // Trusted publishing adds provenance on its own; declaring it means losing it fails here instead of going unnoticed.
  if (json.publishConfig?.provenance !== true) errors.push(`${where} (${json.name}): publishConfig.provenance must be true`);
  if (!Array.isArray(json.files) || json.files.length === 0) {
    errors.push(`${where} (${json.name}): needs a "files" allowlist so only built output ships`);
  }
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const dependency of Object.keys(json[field] ?? {})) {
      if (privateNames.has(dependency)) {
        errors.push(`${where} (${json.name}): ${field} includes private package ${dependency}; npm installs would fail`);
      }
    }
  }
}

for (const name of publishable) {
  if (!packages.some(({ json }) => json.name === name)) errors.push(`publish allowlist names ${name}, but no package has that name`);
}

if (errors.length > 0) {
  console.error('publish check failed:\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log(`publish check ok: ${[...publishable].join(', ')} publishable; ${packages.length - publishable.size} private`);
