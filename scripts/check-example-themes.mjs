#!/usr/bin/env node
// Themes made with defineBecketTheme are never contrast-checked by the build, so this checks the ones
// we ship or document: the Next example's theme and the config shown in docs/THEMING.md.
import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { checkBecketThemeContrast } from '../packages/tokens/theme/contrast.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Files named on the command line replace the defaults, so a test can point the script at a theme of its own.
const themes = await Promise.all(
  (process.argv.length > 2 ? process.argv.slice(2) : [join(root, 'apps/next-example/app/theme.mjs'), join(root, 'docs/THEMING.md')]).map(
    async (file) => {
      if (!file.endsWith('.md')) return { name: relative(root, resolve(file)), theme: (await import(pathToFileURL(resolve(file)).href)).theme };
      // The first defineBecketTheme({ … }) call in the fenced example is the documented brand theme.
      const literal = readFileSync(file, 'utf8').match(/defineBecketTheme\((\{[\s\S]*?\})\);/)?.[1];
      if (!literal) throw new Error(`${file} has no defineBecketTheme({ … }) example to check.`);
      // The literal is repo-owned documentation and holds plain values only, so evaluating it is the smallest way to read it.
      return { name: relative(root, resolve(file)), theme: new Function(`return ${literal}`)() };
    },
  ),
);

let failed = false;
for (const { name, theme } of themes) {
  const report = checkBecketThemeContrast(theme);
  for (const gap of report.knownGaps) console.log(`${name}: known gap ${gap.issue} until ${gap.until}: ${gap.theme} ${gap.foreground}/${gap.background} ${gap.ratio}:1`);
  for (const failure of report.failures) {
    console.error(`${name}: ${failure.theme} ${failure.foreground}/${failure.background} ${failure.ratio}:1, needs ${failure.minimum}:1 (${failure.use})`);
    failed = true;
  }
}
if (failed) process.exit(1);
console.log(`theme contrast ok: ${themes.map(({ name }) => name).join(', ')}`);
