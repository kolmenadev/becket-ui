import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { packageReadme } from './sync-package-readmes.mjs';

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
    name: '@becket-ui/react',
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

test('the tokens page has its own intro and no component import with CRLF input', () => {
  const out = packageReadme({
    readme: readFileSync(rootReadme, 'utf8').replace(/\r?\n/g, '\r\n'),
    name: '@becket-ui/tokens',
  });
  assert.match(out, /Design tokens, compiled CSS/);
  assert.match(out, /pnpm add @becket-ui\/tokens\n/);
  assert.doesNotMatch(
    out,
    /React components, compiled CSS|Chakra-shaped|import \{ Button|By humans, for agents|Give it to your agent/,
  );
});

test('the tokens page fails when the README no longer has a text it rewrites', () => {
  assert.throws(
    () => packageReadme({ readme: '# Becket UI\n\nSomething else.\n', name: '@becket-ui/tokens' }),
    /README\.md no longer contains/,
  );
});

test('the react page keeps the component intro', () => {
  const out = packageReadme({ readme: readFileSync(rootReadme, 'utf8'), name: '@becket-ui/react' });
  assert.match(out, /Chakra-shaped/);
  assert.match(out, /By humans, for agents/);
  assert.match(out, /import \{ Button \} from "@becket-ui\/react"/);
});

test('--check accepts CRLF after a sync and rejects content drift', (test) => {
  // The real path, because the script only runs when argv[1] matches its own resolved URL, and macOS
  // reaches the temp folder through a symlink (/tmp, /var).
  const repo = realpathSync(mkdtempSync(join(tmpdir(), 'becket-readmes-')));
  test.after(() => rmSync(repo, { recursive: true, force: true }));
  for (const path of ['scripts', 'packages/react', 'packages/tokens']) {
    mkdirSync(join(repo, path), { recursive: true });
  }
  const copiedScript = join(repo, 'scripts', 'sync-package-readmes.mjs');
  const source = join(repo, 'README.md');
  copyFileSync(new URL('./sync-package-readmes.mjs', import.meta.url), copiedScript);
  copyFileSync(rootReadme, source);
  execFileSync(process.execPath, [copiedScript]);
  for (const name of ['react', 'tokens']) {
    const readme = join(repo, 'packages', name, 'README.md');
    writeFileSync(readme, readFileSync(readme, 'utf8').replaceAll('\n', '\r\n'));
  }
  assert.equal(spawnSync(process.execPath, [copiedScript, '--check']).status, 0);
  writeFileSync(source, `${readFileSync(source, 'utf8')}\nA drifting line.\n`);
  assert.equal(spawnSync(process.execPath, [copiedScript, '--check']).status, 1);
});
