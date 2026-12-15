import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Extractor, ExtractorConfig } from '@microsoft/api-extractor';

function checkFixture(fixture) {
  const folder = mkdtempSync(join(tmpdir(), 'becket-api-fixture-'));
  try {
    mkdirSync(join(folder, 'base'), { recursive: true });
    mkdirSync(join(folder, 'head'), { recursive: true });
    mkdirSync(join(folder, '.changeset'), { recursive: true });
    mkdirSync(join(folder, 'packages/react'), { recursive: true });
    mkdirSync(join(folder, 'packages/tokens'), { recursive: true });
    for (const fileName of [
      'react.api.md',
      'tokens-preset.api.md',
      'tokens-theme.api.md',
      'tokens-recipes.api.json',
      'tokens-css-vars.api.txt',
    ]) {
      // The recipes report is compared as JSON, so its stand-in has to parse.
      const unchanged = fileName.endsWith('.json') ? '{}\n' : 'same\n';
      writeFileSync(join(folder, 'base', fileName), fixture.base?.[fileName] ?? unchanged);
      writeFileSync(
        join(folder, 'head', fileName),
        fixture.head?.[fileName] ?? fixture.base?.[fileName] ?? unchanged,
      );
    }
    writeFileSync(
      join(folder, 'packages/react/package.json'),
      `${JSON.stringify({ name: '@becket-ui/react', version: fixture.reactVersion ?? '0.8.1' })}\n`,
    );
    writeFileSync(
      join(folder, 'packages/tokens/package.json'),
      `${JSON.stringify({ name: '@becket-ui/tokens', version: fixture.tokensVersion ?? '0.8.1' })}\n`,
    );
    if (fixture.changeset) writeFileSync(join(folder, '.changeset/change.md'), fixture.changeset);
    return spawnSync(
      process.execPath,
      [
        join(dirname(fileURLToPath(import.meta.url)), 'api-report.mjs'),
        '--check',
        '--classify',
        folder,
      ],
      { encoding: 'utf8' },
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('unchanged reports pass', () => {
  const result = checkFixture({});
  assert.equal(result.status, 0);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

test('an addition passes without a changeset', () => {
  const result = checkFixture({ head: { 'react.api.md': 'same\nexport const Added;\n' } });
  assert.equal(result.status, 0);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

test('documenting an export passes without a changeset', () => {
  const result = checkFixture({
    base: { 'react.api.md': '// @public (undocumented)\nexport const Field;\n' },
    head: { 'react.api.md': '// @public\nexport const Field;\n' },
  });
  assert.equal(result.status, 0);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

test('a literal moving from double to single quotes passes without a changeset', () => {
  const result = checkFixture({
    base: { 'tokens-preset.api.md': 'export const alignValues: readonly ["start", "end"];\n' },
    head: { 'tokens-preset.api.md': "export const alignValues: readonly ['start', 'end'];\n" },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

for (const [name, base] of [
  ['a single-quoted', "export const alignValues: readonly ['start'];\n"],
  ['a double-quoted', 'export const alignValues: readonly ["start"];\n'],
]) {
  for (const changeset of [undefined, '---\n"@becket-ui/tokens": minor\n---\n\nRenamed start.\n']) {
    test(`${name} literal changing its value ${changeset ? 'passes with' : 'fails without'} a minor changeset`, () => {
      const result = checkFixture({
        base: { 'tokens-preset.api.md': base },
        head: { 'tokens-preset.api.md': "export const alignValues: readonly ['begin'];\n" },
        changeset,
      });
      assert.equal(result.status, changeset ? 0 : 1);
      (changeset ? assert.doesNotMatch : assert.match)(
        result.stderr,
        /removed API without a minor\/major changeset for @becket-ui\/tokens/,
      );
    });
  }
}

for (const [name, base, head] of [
  ['a double quote', `export const quote: 'say "hi"';\n`, `export const quote: "say \\"hi\\"";\n`],
  ['a backslash', "export const escaped: 'it\\'s';\n", `export const escaped: "it's";\n`],
]) {
  test(`a literal holding ${name} is compared as written`, () => {
    const result = checkFixture({
      base: { 'tokens-preset.api.md': base },
      head: { 'tokens-preset.api.md': head },
    });
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /removed API without a minor\/major changeset for @becket-ui\/tokens/,
    );
  });
}

// A brace in the text is a character, not a `${}` boundary, so it can't switch the text to code.
for (const [name, before] of [
  ['one line', ''],
  ['several lines', '\n'],
  ['after a { in the text', '{'],
  ['after a } in the text', '}'],
]) {
  test(`quotes in the text of a template literal type ${name} are compared as written`, () => {
    const result = checkFixture({
      base: { 'tokens-preset.api.md': `export type Label<T> = \`${before}\${T}'start'\`;\n` },
      head: { 'tokens-preset.api.md': `export type Label<T> = \`${before}\${T}"start"\`;\n` },
    });
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /removed API without a minor\/major changeset for @becket-ui\/tokens/,
    );
  });
}

test('a literal inside a template literal placeholder moving quotes passes without a changeset', () => {
  const result = checkFixture({
    base: { 'tokens-theme.api.md': '```ts\ntype Shade = `neutral.${"50" | { a: "b" }}`;\n```\n' },
    head: { 'tokens-theme.api.md': "```ts\ntype Shade = `neutral.${'50' | { a: 'b' }}`;\n```\n" },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

test('a literal after a template literal holding a brace moving quotes passes without a changeset', () => {
  const result = checkFixture({
    base: { 'tokens-preset.api.md': "export type Edge = `}` | 'start';\n" },
    head: { 'tokens-preset.api.md': 'export type Edge = `}` | "start";\n' },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

test('a quote-only difference from the generated report is still stale', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const folder = mkdtempSync(join(tmpdir(), 'becket-api-stale-'));
  try {
    // The script finds the repo from its own path: a copy of it, with an api/ this test can edit,
    // over the repo's own built packages and dependencies.
    mkdirSync(join(folder, 'scripts'));
    mkdirSync(join(folder, 'api'));
    copyFileSync(join(root, 'scripts/api-report.mjs'), join(folder, 'scripts/api-report.mjs'));
    copyFileSync(join(root, 'tsconfig.base.json'), join(folder, 'tsconfig.base.json'));
    for (const name of ['packages', 'node_modules', 'api/config']) {
      symlinkSync(join(root, name), join(folder, name), 'junction');
    }
    for (const fileName of [
      'react.api.md',
      'tokens-theme.api.md',
      'tokens-recipes.api.json',
      'tokens-css-vars.api.txt',
    ]) {
      copyFileSync(join(root, 'api', fileName), join(folder, 'api', fileName));
    }
    writeFileSync(
      join(folder, 'api/tokens-preset.api.md'),
      readFileSync(join(root, 'api/tokens-preset.api.md'), 'utf8').replaceAll("'start'", '"start"'),
    );
    const result = spawnSync(
      process.execPath,
      [join(folder, 'scripts/api-report.mjs'), '--check'],
      {
        cwd: folder,
        encoding: 'utf8',
        // The base commit for the review half comes from the repo's history.
        env: {
          ...process.env,
          GIT_DIR: spawnSync('git', ['rev-parse', '--absolute-git-dir'], {
            cwd: root,
            encoding: 'utf8',
          }).stdout.trim(),
        },
      },
    );
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^-export const alignValues: readonly \["start", 'center'/m);
    assert.match(result.stdout, /^\+export const alignValues: readonly \['start', 'center'/m);
    assert.doesNotMatch(result.stderr, /removed API/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('moving an undocumented export from public to beta needs a changeset', () => {
  const result = checkFixture({
    base: { 'react.api.md': '// @public (undocumented)\nexport const Field;\n' },
    head: { 'react.api.md': '// @beta\nexport const Field;\n' },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /removed API without a minor\/major changeset for @becket-ui\/react/);
});

test('a removal without a changeset fails', () => {
  const result = checkFixture({ head: { 'react.api.md': 'changed\n' } });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /^-(?!-)/m);
  assert.match(result.stderr, /removed API without a minor\/major changeset for @becket-ui\/react/);
  assert.doesNotMatch(result.stderr, /for @becket-ui\/tokens/);
});

test('a removal with a minor changeset passes below 1.0', () => {
  const result = checkFixture({
    base: { 'tokens-recipes.api.json': '{\n  "outline": []\n}\n' },
    head: { 'tokens-recipes.api.json': '{\n}\n' },
    changeset: '---\n"@becket-ui/tokens": minor\n---\n\nRemoved outline.\n',
  });
  assert.equal(result.status, 0);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

test('a patch changeset does not acknowledge a removal', () => {
  const result = checkFixture({
    head: { 'react.api.md': 'changed\n' },
    changeset: '---\n"@becket-ui/react": patch\n---\n\nNot enough.\n',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /removed API without a minor\/major changeset for @becket-ui\/react/);
});

test('deprecating a CSS variable passes without a changeset, removing one does not', () => {
  const deprecated = checkFixture({
    base: { 'tokens-css-vars.api.txt': 'same\n--beckui--shadows-outline\n' },
    head: {
      'tokens-css-vars.api.txt':
        'same\n--beckui--shadows-outline  @deprecated Use `focusRing`. Removed in 1.0.\n',
    },
  });
  assert.equal(deprecated.status, 0, deprecated.stderr);
  const removed = checkFixture({
    base: { 'tokens-css-vars.api.txt': 'same\n--beckui--shadows-outline  @deprecated Gone.\n' },
    head: { 'tokens-css-vars.api.txt': 'same\n' },
  });
  assert.equal(removed.status, 1);
  assert.match(
    removed.stderr,
    /removed API without a minor\/major changeset for @becket-ui\/tokens/,
  );
});

test('a changeset for the other package does not acknowledge the removal', () => {
  const result = checkFixture({
    base: { 'tokens-css-vars.api.txt': 'same\n--beckui--colors-primary\n' },
    head: { 'tokens-css-vars.api.txt': 'same\n' },
    changeset: '---\n"@becket-ui/react": minor\n---\n\nReact only.\n',
  });
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /removed API without a minor\/major changeset for @becket-ui\/tokens/,
  );
  assert.doesNotMatch(result.stderr, /for @becket-ui\/react/);
});

test('from 1.0 a minor changeset does not acknowledge a removal', () => {
  const result = checkFixture({
    reactVersion: '1.0.0',
    head: { 'react.api.md': 'changed\n' },
    changeset: '---\n"@becket-ui/react": minor\n---\n\nToo small once stable.\n',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /removed API without a minor\/major changeset for @becket-ui\/react/);
});

test('from 1.0 a major changeset acknowledges a removal', () => {
  const result = checkFixture({
    reactVersion: '1.0.0',
    head: { 'react.api.md': 'changed\n' },
    changeset: '---\n"@becket-ui/react": major\n---\n\nBreaking.\n',
  });
  assert.equal(result.status, 0);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

test('a variant value added to the recipes passes without a changeset', () => {
  const result = checkFixture({
    base: {
      'tokens-recipes.api.json': `${JSON.stringify({ button: { size: ['md', 'sm'] } }, null, 2)}\n`,
    },
    head: {
      'tokens-recipes.api.json': `${JSON.stringify({ button: { size: ['md', 'sm', 'xl'] } }, null, 2)}\n`,
    },
  });
  assert.equal(result.status, 0);
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /removed API/);
});

for (const [name, head] of [
  ['a removed variant value', { button: { size: ['md'], defaultVariants: { size: 'md' } } }],
  ['a removed variant', { button: { defaultVariants: {} } }],
  ['a removed recipe', {}],
  ['a changed default', { button: { size: ['md', 'sm'], defaultVariants: { size: 'sm' } } }],
]) {
  test(`${name} in the recipes needs a changeset`, () => {
    const result = checkFixture({
      base: {
        'tokens-recipes.api.json': `${JSON.stringify(
          { button: { size: ['md', 'sm'], defaultVariants: { size: 'md' } } },
          null,
          2,
        )}\n`,
      },
      head: { 'tokens-recipes.api.json': `${JSON.stringify(head, null, 2)}\n` },
    });
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /removed API without a minor\/major changeset for @becket-ui\/tokens/,
    );
  });
}

for (const config of ['react', 'tokens-preset', 'tokens-theme']) {
  for (const [declaration, isTagged] of [
    ['export declare const untagged: number;\n', false],
    ['/** @public */\nexport declare const tagged: number;\n', true],
  ]) {
    test(`api/config/${config}.json ${isTagged ? 'passes a tagged export' : 'fails an export without a release tag'}`, () => {
      const folder = mkdtempSync(join(tmpdir(), 'becket-api-tag-'));
      try {
        writeFileSync(join(folder, 'index.d.ts'), declaration);
        writeFileSync(
          join(folder, 'package.json'),
          `${JSON.stringify({ name: 'fixture', version: '0.0.0' })}\n`,
        );
        // The real config with only its paths moved, so the fixture meets its message rules.
        const loaded = ExtractorConfig.loadFile(
          join(dirname(fileURLToPath(import.meta.url)), `../api/config/${config}.json`),
        );
        loaded.projectFolder = folder;
        loaded.mainEntryPointFilePath = join(folder, 'index.d.ts');
        loaded.compiler = { overrideTsconfig: { files: [join(folder, 'index.d.ts')] } };
        loaded.apiReport.reportFolder = folder;
        loaded.apiReport.reportTempFolder = folder;
        const messageIDs = [];
        assert.equal(
          Extractor.invoke(
            ExtractorConfig.prepare({
              configObject: loaded,
              configObjectFullPath: join(folder, 'api-extractor.json'),
              packageJsonFullPath: join(folder, 'package.json'),
            }),
            {
              localBuild: true,
              messageCallback: (message) => {
                messageIDs.push(message.messageId);
                // The error is counted before this runs; handling it only keeps it off the test output.
                message.handled = true;
              },
            },
          ).succeeded,
          isTagged,
        );
        assert.equal(messageIDs.includes('ae-missing-release-tag'), !isTagged);
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    });
  }
}
