import { readFileSync, rmSync } from 'node:fs';
import { build } from 'esbuild';

// Cleaned here because build-data.mjs writes dist/data after this runs.
rmSync('dist', { recursive: true, force: true });

await build({
  entryPoints: { server: 'src/server.ts' },
  outdir: 'dist',
  format: 'esm',
  platform: 'node',
  target: 'node22',
  bundle: true,
  sourcemap: true,
  // The lazy extractPDF import() and the code shared with it each become a chunk in dist.
  splitting: true,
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
