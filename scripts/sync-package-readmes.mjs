#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Relative links break on npm, so every one points at the repo on GitHub.
// style-check keep: exported for sync-package-readmes.test.mjs.
export function packageReadme({ readme, name }) {
  const text = readme.replaceAll('\r\n', '\n');
  // The tokens page has no component to import, so its intro and install example differ.
  return `# ${name}\n\n${(name === '@becket-ui/tokens'
    ? text
        .replace('React components, compiled CSS', 'Design tokens, compiled CSS')
        .replace(
          /Chakra-shaped[\s\S]*?start building\.\n\nAimed at[^\n]*\n/,
          'The tokens, recipes and prebuilt CSS behind Becket UI. Import one stylesheet, set `data-theme`,\nand style with CSS variables. Apps that want components add `@becket-ui/react`.\n',
        )
        .replace('pnpm add @becket-ui/react @becket-ui/tokens', 'pnpm add @becket-ui/tokens')
        .replace('import { Button } from "@becket-ui/react";\n', '')
    : text
  )
    .replace(/<p align="center">\s*<picture>[\s\S]*?<\/picture>\s*<\/p>\s*/, '')
    .replace(/(!?)\[([^\]]*)\]\(\.\/([^)]*)\)/g, (_, image, text, path) =>
      image
        ? `![${text}](https://raw.githubusercontent.com/kolmenadev/becket-ui/main/${path})`
        : `[${text}](https://github.com/kolmenadev/becket-ui/blob/main/${path})`,
    )}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  let hasDrift = false;
  for (const name of ['react', 'tokens']) {
    const path = join(root, 'packages', name, 'README.md');
    const expected = packageReadme({
      readme: readFileSync(join(root, 'README.md'), 'utf8'),
      name: `@becket-ui/${name}`,
    });
    if (!process.argv.includes('--check')) {
      writeFileSync(path, expected);
      continue;
    }
    let current;
    try {
      current = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
    } catch {
      // A missing copy is drift too.
    }
    if (current !== expected) {
      console.error(`packages/${name}/README.md is out of date. Run: node scripts/sync-package-readmes.mjs`);
      hasDrift = true;
    }
  }
  if (hasDrift) process.exit(1);
}
