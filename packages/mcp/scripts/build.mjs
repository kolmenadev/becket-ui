import { rmSync } from 'node:fs';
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
  // Production dependencies stay external: the installed package resolves them, dist doesn't inline them.
  external: ['@modelcontextprotocol/sdk', 'jpeg-js', 'pngjs', 'unpdf', 'zod'],
  plugins: [
    {
      name: 'strip-node-protocol',
      // Keeps `fs` rather than `node:fs` in dist, as the tsup build did, so dist stays unchanged.
      setup: ({ onResolve }) =>
        onResolve({ filter: /^node:/ }, ({ path }) => ({ path: path.slice(5), external: true })),
    },
  ],
});
