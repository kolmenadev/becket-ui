// How the checker picks what to check and when it blocks, today (MAV-170): diff scopes, the keep
// marker, the two commit gates, the Claude Code hook's checkout resolution and hand-off, and
// GitHub annotations.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
    const repo = repoWith({ 'src/a.ts': clean });
    write(repo, { 'src/b.ts': twoGets });
    git(repo, 'add', 'src/b.ts');
    const event = JSON.stringify({ cwd: repo, tool_input: { command: 'git commit -m x' } });
    assert.equal(check({ repo, args: ['--hook'], input: event }).status, 2);
    assert.equal(check({ repo, args: ['--hook'], input: event }).status, 0);
    assert.equal(check({ repo, args: ['--staged', '--once'] }).status, 0);
  });

  it('--hook checks the working tree for commit -a', () => {
    const repo = repoWith({ 'src/a.ts': clean });
    write(repo, { 'src/a.ts': `${clean}export function getA() {\n  return 1;\n}\n` });
    assert.equal(
      check({
        repo,
        args: ['--hook'],
        input: JSON.stringify({ cwd: repo, tool_input: { command: 'git commit -am x' } }),
      }).status,
      2,
    );
  });
});

describe('hook checkout', () => {
  // A staged finding in `target`, and none where the event's cwd points, so a block proves the
  // hook resolved `target`.
  const staged = (prefix) => {
    const target = repoWith({ 'src/a.ts': clean }, prefix);
    write(target, { 'src/b.ts': twoGets });
    git(target, 'add', 'src/b.ts');
    return target;
  };
  const hook = ({ cwd, command, target }) =>
    check({
      repo: target,
      args: ['--hook'],
      input: JSON.stringify({ cwd, tool_input: { command } }),
    });

  it('follows an unquoted relative cd path', () => {
    const target = staged();
    assert.equal(
      hook({
        cwd: repoWith(),
        command: `cd ${join('..', basename(target))} && git commit -m x`,
        target,
      }).status,
      2,
    );
  });

  it('follows a quoted cd path with a space', () => {
    const target = staged('style check ');
    assert.equal(
      hook({ cwd: repoWith(), command: `cd "${target}" && git commit -m x`, target }).status,
      2,
    );
  });

  it('follows a quoted -C path with a space', () => {
    const target = staged('style check ');
    assert.equal(
      hook({ cwd: repoWith(), command: `git -C "${target}" commit -m x`, target }).status,
      2,
    );
  });

  it('resolves -C from the cd before it, as git does', () => {
    const target = staged();
    assert.equal(
      hook({
        cwd: repoWith(),
        command: `cd "${dirname(target)}" && git -C ${basename(target)} commit -m x`,
        target,
      }).status,
      2,
    );
  });

  it('ignores -C and cd inside the commit message', () => {
    const target = staged();
    const result = hook({
      cwd: repoWith(),
      command: `cd "${target}" && git commit -m "Document git -C /tmp and cd /tmp && make"`,
      target,
    });
    assert.equal(result.status, 2);
    assert.doesNotMatch(result.output, /fatal/);
  });

  it("hands off to the committing checkout's own checker", () => {
    const target = staged();
    // The checkout's own copy is the entry script and the engine it imports.
    cpSync(join(root, 'packages/cli/src'), join(target, 'packages/cli/src'), { recursive: true });
    const [shebang, ...rest] = readFileSync(join(root, 'packages/cli/src/cli.mjs'), 'utf8').split(
      /\r?\n/,
    );
    write(target, {
      '.cursor/skills/becket-guides/scripts/style-check.mjs': readFileSync(checker, 'utf8'),
      'packages/cli/src/cli.mjs': [shebang, 'console.error("target copy ran");', ...rest].join(
        '\n',
      ),
    });
    const result = hook({ cwd: target, command: 'git commit -m x', target });
    assert.equal(result.output.match(/target copy ran/g)?.length, 1);
    assert.equal(result.status, 2);
  });

  it('checks the target itself when the entry script sits outside any checkout', () => {
    const target = staged();
    // An installed bin outside a git work tree, such as a global npm install.
    const outside = mkdtempSync(join(tmpdir(), 'style-check-bin-'));
    cpSync(join(root, 'packages/cli/src'), outside, { recursive: true });
    const result = check({
      repo: target,
      args: ['--hook'],
      input: JSON.stringify({ cwd: target, tool_input: { command: 'git commit -m x' } }),
      script: join(outside, 'cli.mjs'),
    });
    rmSync(outside, { recursive: true, force: true });
    assert.equal(result.status, 2);
    assert.match(result.output, /Commit blocked once/);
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
