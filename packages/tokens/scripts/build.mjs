import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

await build({
  entryPoints: { preset: 'preset/index.ts', 'style-values': 'preset/style-values.ts' },
  outdir: 'dist',
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  bundle: true,
  sourcemap: true,
  // Both entries hold the value lists. Split, they would share a hashed chunk that a rebuild
  // leaves behind in dist, because this build doesn't clean it.
  splitting: false,
  mainFields: ['module', 'main'],
  // As tsup did: read from package.json, so a dependency added later stays external instead of
  // being inlined into dist.
  external: Object.entries(JSON.parse(readFileSync('package.json', 'utf8')))
    .filter(([field]) => field === 'dependencies' || field === 'peerDependencies')
    .flatMap(([, packages]) => Object.keys(packages)),
  plugins: [
    {
      name: 'strip-node-protocol',
      // Keeps `fs` rather than `node:fs` in dist, as the tsup build did, so dist stays unchanged.
      setup: ({ onResolve }) =>
        onResolve({ filter: /^node:/ }, ({ path }) => ({ path: path.slice(5), external: true })),
    },
  ],
});
