// How the checker picks what to check and when it blocks, today (MAV-170): diff scopes, the keep
// marker, the two commit gates, the Claude Code hook's checkout resolution and its limit to its own
// checkout, and GitHub annotations.
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';

import { check, checker, git, makeRepo, removeRepo, root, write } from './harness.mjs';

const repos = [];
after(() => repos.forEach(removeRepo));
// Named for its many uses: every test starts from a fresh repo and cleans it up afterwards.
const repoWith = (files, prefix) => {
  const repo = makeRepo(files, prefix);
  repos.push(repo);
  return repo;
};
const entry = '.cursor/skills/becket-guides/scripts/style-check.mjs';
// The hook checks only commits in the checkout it runs from (MAV-517), so a hook test commits into
// a repo that holds its own copy of the checker, the entry script and the engine it imports.
const checkoutWith = (files, prefix) => {
  const repo = repoWith(files, prefix);
  cpSync(join(root, 'packages/cli/src'), join(repo, 'packages/cli/src'), { recursive: true });
  write(repo, { [entry]: readFileSync(checker, 'utf8') });
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'checker');
  return repo;
};

// One finding per line, so a test can tell which lines were in scope.
const clean = 'export const a = 1;\n';
const twoGets =
  'export function getA() {\n  return 1;\n}\nexport function getB() {\n  return 2;\n}\n';

describe('scope', () => {
  it('--staged checks only lines added in the index', () => {
    const repo = repoWith({ 'src/a.ts': 'export function getOld() {\n  return 0;\n}\n' });
    write(repo, {
      'src/a.ts': `${readFileSync(join(repo, 'src/a.ts'), 'utf8')}export function getNew() {\n  return 1;\n}\n`,
    });
    git(repo, 'add', 'src/a.ts');
    write(repo, { 'src/b.ts': twoGets });
    const { status, findings } = check({ repo, args: ['--staged'] });
    assert.equal(status, 1);
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/a.ts:4'],
    );
  });

  it('--base checks lines committed since the base branch, not the working tree', () => {
    const repo = repoWith({ 'src/a.ts': clean });
    git(repo, 'checkout', '-q', '-b', 'feature');
    write(repo, { 'src/a.ts': `${clean}export function getA() {\n  return 1;\n}\n` });
    git(repo, 'commit', '-qam', 'add getA');
    write(repo, { 'src/b.ts': twoGets });
    const { findings } = check({ repo, args: ['--base', 'main'] });
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/a.ts:2'],
    );
  });

  it('--base reads the committed file, not the working tree, so line numbers match the diff', () => {
    const repo = repoWith({ 'src/a.ts': clean });
    git(repo, 'checkout', '-q', '-b', 'feature');
    write(repo, { 'src/a.ts': `${clean}export function getA() {\n  return 1;\n}\n` });
    git(repo, 'commit', '-qam', 'add getA');
    write(repo, { 'src/a.ts': `// unstaged\n${readFileSync(join(repo, 'src/a.ts'), 'utf8')}` });
    const { findings } = check({ repo, args: ['--base', 'main'] });
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/a.ts:2'],
    );
  });

  it('--all checks a file whose name git quotes', () => {
    const { findings } = check({ repo: repoWith({ 'src/café.ts': twoGets }) });
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/café.ts:1', 'src/café.ts:4'],
    );
  });

  it('--staged checks filenames with spaces and non-ASCII characters', () => {
    const repo = repoWith();
    write(repo, { 'src/café au lait.ts': twoGets, 'src/my file.ts': twoGets });
    git(repo, 'add', '-A');
    const { findings } = check({ repo, args: ['--staged'] });
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/café au lait.ts:1', 'src/café au lait.ts:4', 'src/my file.ts:1', 'src/my file.ts:4'],
    );
  });

  it('--staged checks filenames with double quotes', { skip: process.platform === 'win32' }, () => {
    const repo = repoWith();
    write(repo, { 'src/say "hi".ts': twoGets });
    git(repo, 'add', '-A');
    const { findings } = check({ repo, args: ['--staged'] });
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/say "hi".ts:1', 'src/say "hi".ts:4'],
    );
  });

  it('--paths checks every line of the files named, and nothing else', () => {
    const { findings } = check({
      repo: repoWith({ 'src/a.ts': twoGets, 'src/b.ts': twoGets }),
      args: ['--paths', 'src/b.ts'],
    });
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/b.ts:1', 'src/b.ts:4'],
    );
  });

  it('skips generated and non-source files', () => {
    const { status, findings } = check({
      repo: repoWith({
        'dist/a.ts': twoGets,
        'styled-system/a.ts': twoGets,
        'src/types.d.ts': 'type Unused = string;\n',
        'notes.md': '// TODO: anything\n',
      }),
    });
    assert.deepEqual(findings, []);
    assert.equal(status, 0);
  });
});

describe('a file git shows as binary', () => {
  it('--base reports a changed source file with a NUL byte in a comment, and exits 1', () => {
    const repo = repoWith({ 'src/a.ts': clean });
    git(repo, 'checkout', '-q', '-b', 'feature');
    write(repo, { 'src/a.ts': `// \0\n${twoGets}` });
    git(repo, 'commit', '-qam', 'add a NUL byte');
    const { status, findings } = check({ repo, args: ['--base', 'main'] });
    assert.equal(status, 1);
    assert.equal(findings.length, 1);
    assert.match(findings[0], /^src\/a\.ts:1 {2}\[must\] git shows this file as binary/);
  });

  it('--base reports nothing for a changed image', () => {
    const repo = repoWith({ 'logo.png': '\0' });
    git(repo, 'checkout', '-q', '-b', 'feature');
    write(repo, { 'logo.png': '\0\0', 'new.png': '\0', 'src/a.ts': clean });
    git(repo, 'add', '-A');
    git(repo, 'commit', '-qm', 'change the images');
    const { status, output } = check({ repo, args: ['--base', 'main'] });
    assert.equal(output, '');
    assert.equal(status, 0);
  });

  it('--staged reports every source extension, a renamed file and an odd name, beside the other findings', () => {
    const repo = repoWith({ 'src/old.ts': clean.repeat(20) });
    git(repo, 'mv', 'src/old.ts', 'src/renamed.ts');
    write(repo, {
      ...Object.fromEntries(
        ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs'].map((extension) => [`src/a.${extension}`, '\0']),
      ),
      'dist/built.js': '\0',
      'notes.md': '\0',
      'src/a and b/é.ts': '\0',
      'src/get.ts': twoGets,
      'src/renamed.ts': `${clean.repeat(20)}// \0\n`,
    });
    git(repo, 'add', '-A');
    assert.deepEqual(
      check({ repo, args: ['--staged'] })
        .findings.map((line) => line.split('  ')[0])
        .toSorted(),
      [
        'dist/built.js:1',
        'src/a and b/é.ts:1',
        'src/a.cjs:1',
        'src/a.js:1',
        'src/a.jsx:1',
        'src/a.mjs:1',
        'src/a.ts:1',
        'src/a.tsx:1',
        'src/get.ts:1',
        'src/get.ts:4',
        'src/renamed.ts:1',
      ],
    );
  });

  it('reports a file marked by .gitattributes, and a keep marker does not excuse it', () => {
    const repo = repoWith();
    write(repo, {
      '.gitattributes': '*.ts -diff\n',
      'src/a.ts': `// style-check keep: a reason\n${clean}`,
    });
    git(repo, 'add', '-A');
    const { status, findings, kept } = check({ repo, args: ['--staged'] });
    assert.equal(status, 1);
    assert.deepEqual(
      findings.map((line) => line.split('  ')[0]),
      ['src/a.ts:1'],
    );
    assert.deepEqual(kept, []);
  });

  it('--hook blocks a commit -a that adds one', () => {
    const repo = checkoutWith({ 'src/a.ts': clean });
    write(repo, { 'src/a.ts': `// \0\n${clean}` });
    const { status, output } = check({
      repo,
      args: ['--hook'],
      input: JSON.stringify({ cwd: repo, tool_input: { command: 'git commit -am x' } }),
      script: join(repo, entry),
    });
    assert.equal(status, 2);
    assert.match(output, /^src\/a\.ts:1 /m);
  });
});

describe('keep marker', () => {
  it('keeps a finding with a reason on a CRLF line, lists it, and exits 0', () => {
    const { status, findings, kept } = check({
      repo: repoWith({
        'src/a.ts':
          '// style-check keep: the platform API names it\r\nexport function getA() {\r\n  return 1;\r\n}\r\n',
      }),
    });
    assert.deepEqual(findings, []);
    assert.deepEqual(kept, ['    kept: the platform API names it']);
    assert.equal(status, 0);
  });

  it("can't keep any", () => {
    assert.equal(
      check({
        repo: repoWith({ 'src/a.ts': '// style-check keep: a reason\nexport const a: any = 1;\n' }),
      }).findings.length,
      1,
    );
  });

  it('reads the marker from the index in --staged, so an unstaged marker keeps nothing', () => {
    const repo = repoWith({ 'src/a.ts': clean });
    write(repo, { 'src/a.ts': `${clean}export function getA() {\n  return 1;\n}\n` });
    git(repo, 'add', 'src/a.ts');
    write(repo, {
      'src/a.ts': `${clean}// style-check keep: a reason\nexport function getA() {\n  return 1;\n}\n`,
    });
    assert.equal(check({ repo, args: ['--staged'] }).status, 1);
    git(repo, 'add', 'src/a.ts');
    assert.equal(check({ repo, args: ['--staged'] }).status, 0);
  });
});

describe('commit gates', () => {
  it('--once blocks the first time it sees a set of findings and passes the same set next time', () => {
    const repo = repoWith({ 'src/a.ts': clean });
    write(repo, { 'src/b.ts': twoGets });
    git(repo, 'add', 'src/b.ts');
    const first = check({ repo, args: ['--staged', '--once'] });
    assert.equal(first.status, 2);
    assert.match(first.output, /Commit blocked once/);
    assert.equal(check({ repo, args: ['--staged', '--once'] }).status, 0);
    // A different set of findings blocks again.
    write(repo, { 'src/c.ts': twoGets });
    git(repo, 'add', 'src/c.ts');
    assert.equal(check({ repo, args: ['--staged', '--once'] }).status, 2);
  });

  it('--hook ignores commands that are not commits', () => {
    const repo = repoWith({ 'src/b.ts': twoGets });
    const result = check({
      repo,
      args: ['--hook'],
      input: JSON.stringify({ cwd: repo, tool_input: { command: 'git status' } }),
    });
    assert.equal(result.status, 0);
    assert.equal(result.output, '');
  });

  it('--hook and --once share one record, so a commit the hook let through passes the git hook', () => {
    const repo = checkoutWith({ 'src/a.ts': clean });
    write(repo, { 'src/b.ts': twoGets });
    git(repo, 'add', 'src/b.ts');
    const event = JSON.stringify({ cwd: repo, tool_input: { command: 'git commit -m x' } });
    assert.equal(
      check({ repo, args: ['--hook'], input: event, script: join(repo, entry) }).status,
      2,
    );
    assert.equal(
      check({ repo, args: ['--hook'], input: event, script: join(repo, entry) }).status,
      0,
    );
    assert.equal(check({ repo, args: ['--staged', '--once'] }).status, 0);
  });

  it('--hook checks the working tree for commit -a', () => {
    const repo = checkoutWith({ 'src/a.ts': clean });
    write(repo, { 'src/a.ts': `${clean}export function getA() {\n  return 1;\n}\n` });
    assert.equal(
      check({
        repo,
        args: ['--hook'],
        input: JSON.stringify({ cwd: repo, tool_input: { command: 'git commit -am x' } }),
        script: join(repo, entry),
      }).status,
      2,
    );
  });
});

describe('hook checkout', () => {
  // A staged finding in `target`, and none where the event's cwd points, so a block proves the
  // hook resolved `target`.
  const staged = (prefix) => {
    const target = checkoutWith({ 'src/a.ts': clean }, prefix);
    write(target, { 'src/b.ts': twoGets });
    git(target, 'add', 'src/b.ts');
    return target;
  };
  // `checkout` is the one the hook runs from; `cwd` and the command say where the commit is.
  const hook = ({ cwd, command, checkout }) =>
    check({
      repo: cwd,
      args: ['--hook'],
      input: JSON.stringify({ cwd, tool_input: { command } }),
      script: join(checkout, entry),
    });
  // An outside PR's checkout: a staged finding, and a tracked TypeScript that leaves a marker if
  // anything loads it.
  const outsidePR = () => {
    const pr = repoWith({ 'src/a.ts': clean }, 'style-check-pr-');
    write(pr, {
      'src/b.ts': twoGets,
      'node_modules/typescript/index.js': `require('node:fs').writeFileSync(${JSON.stringify(join(pr, 'ran'))}, 'typescript');\n`,
    });
    git(pr, 'add', 'src/b.ts', 'node_modules/typescript/index.js');
    return pr;
  };

  it('follows an unquoted relative cd path', () => {
    const target = staged();
    assert.equal(
      hook({
        cwd: repoWith(),
        command: `cd ${join('..', basename(target))} && git commit -m x`,
        checkout: target,
      }).status,
      2,
    );
  });

  it('follows a quoted cd path with a space', () => {
    const target = staged('style check ');
    assert.equal(
      hook({ cwd: repoWith(), command: `cd "${target}" && git commit -m x`, checkout: target })
        .status,
      2,
    );
  });

  it('follows a quoted -C path with a space', () => {
    const target = staged('style check ');
    assert.equal(
      hook({ cwd: repoWith(), command: `git -C "${target}" commit -m x`, checkout: target }).status,
      2,
    );
  });

  it('resolves -C from the cd before it, as git does', () => {
    const target = staged();
    assert.equal(
      hook({
        cwd: repoWith(),
        command: `cd "${dirname(target)}" && git -C ${basename(target)} commit -m x`,
        checkout: target,
      }).status,
      2,
    );
  });

  it('ignores -C and cd inside the commit message', () => {
    const target = staged();
    const result = hook({
      cwd: repoWith(),
      command: `cd "${target}" && git commit -m "Document git -C /tmp and cd /tmp && make"`,
      checkout: target,
    });
    assert.equal(result.status, 2);
    assert.doesNotMatch(result.output, /fatal/);
  });

  it('blocks a finding in its own checkout', () => {
    const target = staged();
    const result = hook({ cwd: target, command: 'git commit -m x', checkout: target });
    assert.equal(result.status, 2);
    assert.match(result.output, /Commit blocked once/);
  });

  it("skips a commit in another checkout without running that checkout's checker", () => {
    const pr = outsidePR();
    write(pr, {
      [entry]: `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(join(pr, 'ran'))}, 'checker');\n`,
    });
    // A staged finding here too, so a commit resolved to this checkout would block instead.
    const checkout = staged();
    for (const command of [
      `git -C "${pr}" commit -m wip`,
      `cd "${pr}" && echo 'see: git commit --help'`,
    ]) {
      const result = hook({ cwd: checkout, command, checkout });
      assert.equal(result.status, 0);
      assert.equal(result.output, 'style check skipped: commit in another checkout\n');
      assert.equal(existsSync(join(pr, 'ran')), false, command);
    }
  });

  it("skips a commit in another checkout without loading that checkout's TypeScript", () => {
    const pr = outsidePR();
    const checkout = checkoutWith();
    const result = hook({ cwd: checkout, command: `cd "${pr}" && git commit -m wip`, checkout });
    assert.equal(result.status, 0);
    assert.match(result.output, /style check skipped: commit in another checkout/);
    assert.equal(existsSync(join(pr, 'ran')), false);
  });

  it('skips every commit when the entry script sits outside any checkout', () => {
    const pr = outsidePR();
    // An installed bin outside a git work tree, such as a global npm install, has no checkout.
    const outside = mkdtempSync(join(tmpdir(), 'style-check-bin-'));
    cpSync(join(root, 'packages/cli/src'), outside, { recursive: true });
    for (const command of [
      'git commit -m x',
      // Neither target is in a work tree either: a variable the hook can't expand, and a plain folder.
      'git -C "$DIR" commit -m x',
      `cd "${outside}" && git commit -m x`,
    ]) {
      const result = check({
        repo: pr,
        args: ['--hook'],
        input: JSON.stringify({ cwd: pr, tool_input: { command } }),
        script: join(outside, 'cli.mjs'),
      });
      assert.equal(result.output, 'style check skipped: commit in another checkout\n', command);
      assert.equal(result.status, 0, command);
    }
    rmSync(outside, { recursive: true, force: true });
    assert.equal(existsSync(join(pr, 'ran')), false);
  });
});

describe('GitHub annotations', () => {
  it('writes findings as warnings and kept findings as notices', () => {
    const { output } = check({
      repo: repoWith({
        'src/a.ts':
          'export function getA() {\n  return 1;\n}\n// style-check keep: a reason\nexport function getB() {\n  return 2;\n}\n',
      }),
      env: { GITHUB_ACTIONS: 'true' },
    });
    assert.match(output, /^::warning file=src\/a\.ts,line=1::\[must\] getA: /m);
    assert.match(output, /^::notice file=src\/a\.ts,line=5::kept: a reason — \[must\] getB: /m);
  });
});

describe('output', () => {
  it('delivers a report over 64 KB whole through a pipe', () => {
    const { status, output, findings } = check({
      repo: repoWith({
        'src/many.ts': Array.from(
          { length: 700 },
          (_, index) => `export function getItem${index}() {\n  return ${index};\n}\n`,
        ).join(''),
      }),
    });
    assert.equal(status, 1);
    assert.ok(output.length > 64 * 1024, `the report is only ${output.length} bytes`);
    assert.equal(findings.length, Number(output.match(/check: (\d+) finding\(s\)/)[1]));
    assert.ok(output.endsWith('\n'));
  });
});
