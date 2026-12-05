#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const example = join(root, 'apps/next-example');
const vendor = join(example, 'vendor');

// style-check keep: used twice, and two copies of these 11 lines (the one-new-tarball check and the rename) would drift.
function pack(filter, tarball) {
  // style-check keep: the snapshot must be taken before `pnpm pack` runs, or the new tarball can't be told apart.
  const before = new Set(readdirSync(vendor));
  execSync(`pnpm --filter ${filter} pack --pack-destination ${vendor}`, {
    cwd: root,
    stdio: 'inherit',
  });
  const packed = readdirSync(vendor).filter((file) => file.endsWith('.tgz') && !before.has(file));
  if (packed.length !== 1) {
    throw new Error(`Expected one new tarball for ${filter} in vendor/, got: ${packed.join(', ') || '(none)'}`);
  }
  renameSync(join(vendor, packed[0]), join(vendor, tarball));
}

if (!existsSync(join(root, 'packages/react/dist/index.js'))) {
  execSync('pnpm --filter @becket-ui/tokens --filter @becket-ui/react build', {
    cwd: root,
    stdio: 'inherit',
  });
}

rmSync(vendor, { recursive: true, force: true });
mkdirSync(vendor, { recursive: true });
// Version-free names so apps/next-example/package.json survives every version bump.
pack('@becket-ui/tokens', 'becket-ui-tokens.tgz');
pack('@becket-ui/react', 'becket-ui-react.tgz');

// npm, not pnpm: nested dirs still pick up the parent workspace even with --ignore-workspace.
// The lockfile pins the whole `next` tree; the two packed tarballs are installed after it, outside
// the lockfile, because their integrity changes on every build.
rmSync(join(example, 'node_modules'), { recursive: true, force: true });
execSync('npm ci --ignore-scripts', { cwd: example, stdio: 'inherit' });
execSync(
  `npm install --no-save --ignore-scripts ${join(vendor, 'becket-ui-tokens.tgz')} ${join(vendor, 'becket-ui-react.tgz')}`,
  { cwd: example, stdio: 'inherit' },
);

const reactPkg = JSON.parse(
  readFileSync(join(example, 'node_modules/@becket-ui/react/package.json'), 'utf8'),
);
const entry = reactPkg.exports?.['.']?.import ?? reactPkg.main;
if (!String(entry).includes('dist/')) {
  throw new Error(`@becket-ui/react did not resolve to dist (got ${entry}). src/ leak?`);
}
if (existsSync(join(example, 'node_modules/@becket-ui/react/src/components'))) {
  throw new Error('@becket-ui/react still contains src/components — not a packed tarball');
}
if (!existsSync(join(example, 'node_modules/@becket-ui/tokens/index.css'))) {
  throw new Error('@becket-ui/tokens/index.css missing from packed install');
}
if (!existsSync(join(example, 'node_modules/@becket-ui/tokens/theme/index.mjs'))) {
  throw new Error('@becket-ui/tokens/theme missing from packed install');
}

console.log('next-example installed from packed tarballs (react dist + tokens CSS)');
