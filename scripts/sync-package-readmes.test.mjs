import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { packageReadme } from './sync-package-readmes.mjs';

const script = fileURLToPath(new URL('./sync-package-readmes.mjs', import.meta.url));
const rootReadme = new URL('../README.md', import.meta.url);

test('names the package on the first line and drops the centered logo', () => {
  assert.equal(
    packageReadme({
      readme: '<p align="center">\n  <picture>\n    <img src="./logo.svg" />\n  </picture>\n</p>\n\n# Title\n',
      name: '@becket-ui/react',
    }),
    '# @becket-ui/react\n\n# Title\n',
  );
});

test('points relative links at GitHub and relative images at raw', () => {
  const out = packageReadme({
    readme: 'See [Theming](./docs/THEMING.md) and ![shot](./docs/shot.png).\n',
    name: '@becket-ui/tokens',
  });
  assert.match(out, /\[Theming\]\(https:\/\/github\.com\/kolmenadev\/becket-ui\/blob\/main\/docs\/THEMING\.md\)/);
  assert.match(out, /!\[shot\]\(https:\/\/raw\.githubusercontent\.com\/kolmenadev\/becket-ui\/main\/docs\/shot\.png\)/);
  assert.doesNotMatch(out, /\]\(\.\.?\//);
});

test('leaves absolute links alone', () => {
  assert.match(
    packageReadme({ readme: '[Source](https://example.com/a)\n', name: '@becket-ui/react' }),
    /\]\(https:\/\/example\.com\/a\)/,
  );
});

test('the tokens page has its own intro and no component import', () => {
  const out = packageReadme({ readme: readFileSync(rootReadme, 'utf8'), name: '@becket-ui/tokens' });
  assert.match(out, /Design tokens, compiled CSS/);
  assert.match(out, /pnpm add @becket-ui\/tokens\n/);
  assert.doesNotMatch(out, />React components|Chakra-shaped|import \{ Button/);
});

test('the react page keeps the component intro', () => {
  const out = packageReadme({ readme: readFileSync(rootReadme, 'utf8'), name: '@becket-ui/react' });
  assert.match(out, /Chakra-shaped/);
  assert.match(out, /import \{ Button \} from "@becket-ui\/react"/);
});

test('--check exits 1 on drift and 0 after a sync', () => {
  const original = readFileSync(rootReadme, 'utf8');
  try {
    execFileSync('node', [script]);
    assert.equal(spawnSync('node', [script, '--check']).status, 0);
    writeFileSync(rootReadme, `${original}\nA drifting line.\n`);
    assert.equal(spawnSync('node', [script, '--check']).status, 1);
  } finally {
    writeFileSync(rootReadme, original);
  }
});
