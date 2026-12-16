#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Relative links break on npm, so every one points at the repo on GitHub.
// style-check keep: exported for sync-package-readmes.test.mjs.
export function packageReadme({ readme, name }) {
  const text = readme.replaceAll('\r\n', '\n');
  // The tokens page has no component to import, so its intro and install example differ. Each
  // rewrite must match: a README edit that moves one of these texts fails the sync instead of
  // shipping the React intro on the tokens page.
  return `# ${name}\n\n${(name === '@becket-ui/tokens'
    ? [
        // The agent pitch and its prompt are about components, which this package has none of.
        [
          /\*\*By humans, for agents\.\*\*[^\n]*\n\n[\s\S]*?(?=Status:)/,
          'The design tokens, recipes and prebuilt CSS behind Becket UI. Import one stylesheet, set\n`data-theme`, and style with CSS variables. Apps that want components add `@becket-ui/react`.\n\n',
        ],
        [/## Give it to your agent\n[\s\S]*?(?=## Or install it yourself)/, ''],
        ['## Or install it yourself', '## Install'],
        ['React components, compiled CSS.', 'Design tokens, compiled CSS.'],
        [/Chakra-shaped[\s\S]*?start building\.\n\nAimed at[^\n]*\n\n/, ''],
        ['pnpm add @becket-ui/react @becket-ui/tokens', 'pnpm add @becket-ui/tokens'],
        ['import { Button } from "@becket-ui/react";\n', ''],
      ].reduce((page, [from, to]) => {
        if (typeof from === 'string' ? !page.includes(from) : !from.test(page))
          throw new Error(`README.md no longer contains ${from}; update scripts/sync-package-readmes.mjs.`);
        return page.replace(from, to);
      }, text)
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
