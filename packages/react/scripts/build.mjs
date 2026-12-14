import { readdirSync, rmSync } from 'node:fs';
import { build } from 'esbuild';

rmSync('dist', { recursive: true, force: true });

await build({
  // esbuild takes no negated globs, so the stories and tests are filtered out here.
  entryPoints: [
    'src/index.ts',
    ...readdirSync('src/components')
      .filter((file) => file.endsWith('.tsx') && !/\.(stories|test)\.tsx$/.test(file))
      .map((file) => `src/components/${file}`),
    ...readdirSync('src/helpers')
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
      .map((file) => `src/helpers/${file}`),
  ],
  outdir: 'dist',
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  // Unbundled: every source file stays its own module with its imports.
  bundle: false,
  sourcemap: true,
  tsconfig: 'tsconfig.build.json',
});
