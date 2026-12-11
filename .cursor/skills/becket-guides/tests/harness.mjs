// Runs today's style checker against throwaway git repos, so tests pin what it does (MAV-170)
// before MAV-171 splits it into an engine. Each repo is a real `git init` with real commits, because
// the checker reads scope from git (ls-files, diffs, the index).
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../../../', import.meta.url));
export const checker = join(root, '.cursor/skills/becket-guides/scripts/style-check.mjs');

// Throws on failure, so a broken setup step names itself instead of surfacing later as a confusing
// checker error.
export function git(repo, ...args) {
  const result = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr.trim()}`);
  return result;
}

export function write(repo, files) {
  for (const [path, contents] of Object.entries(files)) {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), contents);
  }
}

// The checker loads TypeScript from the checked project and Becket's paths from its
// becket.config.json, so each repo gets both, the TypeScript linked from this repo.
export function makeRepo(files = {}, prefix = 'style-check-') {
  const repo = mkdtempSync(join(tmpdir(), prefix));
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'user.name', 'Style check tests');
  // No hooks: the repo under test must not run this repo's own pre-commit gate.
  mkdirSync(join(repo, '.git', 'empty-hooks'));
  git(repo, 'config', 'core.hooksPath', '.git/empty-hooks');
  // A global commit.gpgsign would make every commit here prompt or fail.
  git(repo, 'config', 'commit.gpgsign', 'false');
  write(repo, {
    'becket.config.json': readFileSync(join(root, 'becket.config.json'), 'utf8'),
    ...files,
  });
  mkdirSync(join(repo, 'node_modules/@typescript'), { recursive: true });
  symlinkSync(
    join(root, 'node_modules/@typescript/typescript6'),
    join(repo, 'node_modules/@typescript/typescript6'),
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'base');
  return repo;
}

export const removeRepo = (repo) => rmSync(repo, { recursive: true, force: true });

export function check({ repo, args = ['--all'], input, env = {}, script = checker }) {
  const result = spawnSync(process.execPath, [script, '--repo', repo, ...args], {
    cwd: repo,
    input,
    encoding: 'utf8',
    // A report over 64 KB is the case the pipe test needs; spawnSync's default cap is 1 MB.
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, GITHUB_ACTIONS: '', ...env },
  });
  const output = result.stdout + result.stderr;
  return {
    status: result.status,
    output,
    findings: output
      .split('\n')
      // A path can contain a space, so it runs up to the last `:line` before the level.
      .filter((line) => /^\S.*:\d+ {2}\[(must|prefer|review)\] .+ {2}— /.test(line)),
    kept: output.split('\n').filter((line) => /^ {4}kept: /.test(line)),
  };
}
