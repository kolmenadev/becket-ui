import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// grep only finds candidate lines: BSD grep has no lookbehind, so the claim test runs in JS below.
const grep = spawnSync(
  'grep',
  [
    '-rniE',
    'pass',
    '--include=*.md',
    '--include=*.ts',
    '--include=*.tsx',
    '--include=*.mjs',
    '--exclude=CHANGELOG.md',
    '--exclude-dir=node_modules',
    '--exclude-dir=dist',
    'README.md',
    'docs',
    'packages',
  ],
  {
    cwd: join(dirname(fileURLToPath(import.meta.url)), '..'),
    encoding: 'utf8',
  },
);

if (grep.status !== 0 && grep.status !== 1) {
  process.stderr.write(grep.stderr ?? '');
  process.exit(grep.status ?? 1);
}

// Up to three words or Markdown marks may sit between "pass" and WCAG or AA ("passes the **WCAG 2.2 AA** criteria").
// A negation right before "pass" ("do not pass AA contrast checks") is guidance, not a claim.
const claims = (grep.stdout ?? '')
  .split('\n')
  .filter((line) =>
    /(?<!(?:\bnot|\bnever|n't)\s+)\bpass(?:es|ed)?\b[\s*_`]+(?:[\w.*_`-]+[\s*_`]+){0,3}?(?:WCAG|AA)\b/i.test(line),
  );

if (claims.length === 0) process.exit(0);
process.stdout.write(`${claims.join('\n')}\n`);
process.exit(1);
