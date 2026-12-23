import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('every source file of this repo passes', () => {
  const { status, stderr } = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('check-text-sources.mjs', import.meta.url))],
    { cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8' },
  );
  assert.equal(status, 0, stderr);
});

for (const [name, files, problems] of [
  [
    'a NUL byte in a comment on line 1 of a helper fails, which names the file',
    { 'src/helper.ts': '// \0\nexport const a = 1;\n', 'src/clean.ts': 'export const b = 1;\n' },
    ['src/helper.ts: holds a NUL byte'],
  ],
  [
    'every checked extension counts',
    Object.fromEntries(
      ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'yml', 'yaml', 'json', 'md', 'css'].map(
        (extension) => [`a.${extension}`, '\0'],
      ),
    ),
    ['cjs', 'css', 'js', 'json', 'jsx', 'md', 'mjs', 'ts', 'tsx', 'yaml', 'yml'].map(
      (extension) => `a.${extension}: holds a NUL byte`,
    ),
  ],
  [
    'a NUL byte is found in a file the attributes force to text',
    { 'a.ts': '// \0\n', '.gitattributes': '*.ts diff\n' },
    ['a.ts: holds a NUL byte'],
  ],
  [
    'a name with spaces and accents is printed as it is',
    { 'src/a and é.ts': '\0' },
    ['src/a and é.ts: holds a NUL byte'],
  ],
  [
    '-diff on *.ts fails',
    { 'a.ts': 'a;\n', '.gitattributes': '*.ts -diff\n' },
    ['a.ts: .gitattributes sets -diff'],
  ],
  [
    'binary fails',
    { 'a.json': '{}\n', '.gitattributes': '*.json binary\n' },
    ['a.json: .gitattributes sets -diff', 'a.json: .gitattributes sets -text'],
  ],
  [
    '-text fails',
    { 'a.css': 'a {}\n', '.gitattributes': '*.css -text\n' },
    ['a.css: .gitattributes sets -text'],
  ],
  [
    'a diff driver fails',
    { 'a.md': '# A\n', '.gitattributes': '*.md diff=hidden\n' },
    ['a.md: .gitattributes sets diff=hidden'],
  ],
  [
    'a macro, a path pattern and a nested .gitattributes fail',
    {
      'a.ts': 'a;\n',
      'src/b.ts': 'b;\n',
      'src/deep/c.ts': 'c;\n',
      '.gitattributes': '[attr]hidden -diff\n/a.ts hidden\nsrc/b.* -diff\n',
      'src/deep/.gitattributes': 'c.ts -diff\n',
    },
    [
      'a.ts: .gitattributes sets -diff',
      'src/b.ts: .gitattributes sets -diff',
      'src/deep/c.ts: .gitattributes sets -diff',
    ],
  ],
  [
    'binary images and line-ending attributes pass',
    {
      'a.ts': 'a;\n',
      'logo.png': '\0',
      '.gitattributes': '* text=auto eol=lf\n*.ts text diff\n*.png binary\n',
    },
    [],
  ],
]) {
  test(name, () => {
    const repo = mkdtempSync(join(tmpdir(), 'becket-text-sources-'));
    try {
      for (const [path, contents] of Object.entries(files)) {
        mkdirSync(dirname(join(repo, path)), { recursive: true });
        writeFileSync(join(repo, path), contents);
      }
      for (const args of [
        ['init', '-q'],
        ['add', '-A'],
      ])
        assert.equal(spawnSync('git', args, { cwd: repo }).status, 0);
      // Written after the add: an untracked file isn't part of the repo.
      writeFileSync(join(repo, 'untracked.ts'), '\0');
      const { status, stderr } = spawnSync(
        process.execPath,
        [fileURLToPath(new URL('check-text-sources.mjs', import.meta.url))],
        { cwd: repo, encoding: 'utf8' },
      );
      assert.deepEqual(stderr.match(/(?<=^- ).+$/gm) ?? [], problems);
      assert.equal(status, problems.length ? 1 : 0);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
}
