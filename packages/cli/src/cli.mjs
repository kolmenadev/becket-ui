#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { loadConfig } from './config.mjs';
import { check } from './engine.mjs';

const args = process.argv.slice(2);
let [repo, base] = [
  ['--repo', process.cwd()],
  ['--base', 'main'],
].map(([name, fallback]) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback));
let mode = ['--all', '--paths', '--staged'].find((flag) => args.includes(flag))?.slice(2) ?? 'base';

if (args.includes('--hook')) {
  const event = JSON.parse(readFileSync(0, 'utf8'));
  const command = event.tool_input?.command ?? '';
  // A quoted `-C` path may hold spaces; `\S+` alone would miss the commit and skip the check.
  // Named for its three uses: the gate, its `-C` operand, and where it starts in the command.
  const commit = command.match(/\bgit\b(?:\s+-C\s+("[^"]+"|'[^']+'|\S+))?\s+commit\b/);
  if (!commit) process.exit(0);
  // Commits run as `cd <checkout> && git commit …`, `git -C <checkout> commit …` or both. Resolve
  // them in Git's order: each `cd` before the commit, then that commit's own `-C` (an absolute path
  // wins). Text after the commit, like its message, can't move the checkout.
  repo = resolve(
    event.cwd ?? process.cwd(),
    ...[...command.slice(0, commit.index).matchAll(/\bcd\s+("[^"]+"|'[^']+'|\S+)\s*&&/g)].map(
      ([, path]) => path.replace(/^["']|["']$/g, ''),
    ),
    (commit[1] ?? '.').replace(/^["']|["']$/g, ''),
  );
  // A branch can change these rules, and the git hook always runs the committing checkout's copy.
  // Run that copy here too, so both gates report the same findings and pass on the same retry. The
  // copy sits where this entry script sits, relative to its checkout's root.
  // realpath follows an npm bin symlink to the script itself.
  const entry = realpathSync(process.argv[1]);
  // An entry outside any work tree (a global install) has no checkout copy to defer to.
  const entryRoot = spawnSync('git', ['-C', dirname(entry), 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
  });
  const own =
    entryRoot.status === 0 &&
    join(
      execFileSync('git', ['-C', repo, 'rev-parse', '--show-toplevel'], {
        encoding: 'utf8',
      }).trim(),
      relative(entryRoot.stdout.trim(), entry),
    );
  if (own && existsSync(own) && realpathSync(own) !== entry)
    process.exit(
      spawnSync(process.execPath, [own, ...args], {
        input: JSON.stringify(event),
        stdio: ['pipe', 'inherit', 'inherit'],
      }).status ?? 1,
    );
  // `commit -a` stages tracked changes at commit time, so check the working tree instead.
  mode = /\bcommit\b[^|;&]*\s-[a-zA-Z]*a/.test(command) ? 'head' : 'staged';
  base = 'HEAD';
}

repo = execFileSync('git', ['-C', repo, 'rev-parse', '--show-toplevel'], {
  encoding: 'utf8',
}).trim();
// The paths after --paths, up to the next flag; none means the whole repo (--all).
const paths = mode === 'paths' ? args.slice(args.indexOf('--paths') + 1) : [];
const { kept, blocking } = check({
  repo,
  mode,
  base,
  paths: paths
    .slice(0, paths.findIndex((arg) => arg.startsWith('--')) + 1 || paths.length)
    .filter((path) => !path.startsWith('--'))
    .map((path) => resolve(path)),
  config: loadConfig(repo, { staged: ':', base: 'HEAD:' }[mode]),
});

// Kept findings stay visible to a reviewer: listed in reports, and notices (not warnings) on a PR.
if (process.env.GITHUB_ACTIONS === 'true')
  for (const finding of kept)
    console.log(
      `::notice file=${finding.file},line=${finding.line}::kept: ${finding.reason} — [${finding.level}] ${finding.message}`,
    );
if (kept.length > 0 && !args.includes('--hook') && !args.includes('--once'))
  console.log(
    [
      `Kept on purpose: ${kept.length}`,
      ...kept
        .toSorted((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
        .map(
          (finding) =>
            `${finding.file}:${finding.line}  [${finding.level}] ${finding.message}\n    kept: ${finding.reason}`,
        ),
    ].join('\n'),
  );

// The exit code is set, not passed to process.exit(): exit drops whatever a pipe hasn't taken yet
// (about 64 KB), so a long report piped to `wc` or `tee` would arrive cut off (MAV-176).
if (blocking.length > 0) {
  const reportText = [
    `Becket guides check: ${blocking.length} finding(s) (${['must', 'prefer', 'review'].map((level) => `${blocking.filter((finding) => finding.level === level).length} ${level}`).join(', ')})`,
    ...blocking
      .toSorted((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
      .map(
        (finding) =>
          `${finding.file}:${finding.line}  [${finding.level}] ${finding.message}  — ${finding.rule}`,
      ),
  ].join('\n');

  // GitHub Actions turns these lines into annotations on the PR's changed lines.
  if (process.env.GITHUB_ACTIONS === 'true')
    for (const finding of blocking)
      console.log(
        `::warning file=${finding.file},line=${finding.line}::[${finding.level}] ${finding.message} — ${finding.rule}`,
      );
  if (!args.includes('--hook') && !args.includes('--once')) {
    console.log(reportText);
    process.exitCode = 1;
  } else {
    const seenPath = resolve(
      repo,
      execFileSync('git', ['-C', repo, 'rev-parse', '--git-path', 'becket-guides-seen'], {
        encoding: 'utf8',
      }).trim(),
    );
    const hash = createHash('sha256').update(reportText).digest('hex');
    if (!(existsSync(seenPath) && readFileSync(seenPath, 'utf8') === hash)) {
      writeFileSync(seenPath, hash);
      console.error(
        `${reportText}\n\nCommit blocked once by the becket-guides check. Fix every finding, restage and commit again. Keep something only for a reason the guide accepts (for names: 3+ uses, recursion, public API, or inlining would change behavior), written on the line above it as // style-check keep: <reason>. "review" items need a look, not necessarily a change. Re-running the same commit unchanged passes.`,
      );
      process.exitCode = 2;
    }
  }
}
