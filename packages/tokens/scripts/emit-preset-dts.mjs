// rollup-plugin-dts 6.1.1, as tsup 8.5.1 inlined it, cannot load TypeScript 7.
import { readFileSync, writeFileSync } from 'node:fs';
import { rollup } from 'rollup';
import { dts } from 'rollup-plugin-dts';

const outfile = 'dist/preset.d.ts';

const bundle = await rollup({
  input: 'preset/index.ts',
  external: ['@pandacss/dev'],
  plugins: [dts()],
});

await bundle.write({
  file: outfile,
  format: 'es',
});

await bundle.close();

let code = readFileSync(outfile, 'utf8');
if (/\bPreset\b/.test(code) && !code.includes('@pandacss/dev')) {
  code = `import type { Preset } from '@pandacss/dev';\n\n${code}`;
  writeFileSync(outfile, code);
}

// @becket-ui/react's prop types read the value lists from this entry: the preset's declarations
// import @pandacss/dev, which apps without Panda don't install.
const styleValues = await rollup({ input: 'preset/style-values.ts', plugins: [dts()] });
await styleValues.write({ file: 'dist/style-values.d.ts', format: 'es' });
await styleValues.close();
