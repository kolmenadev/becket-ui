import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// grep only finds candidate files: BSD grep has no lookbehind, and a claim can wrap onto the next
// line, so the claim test reads each whole file in JS below.
// style-check keep: read twice, as the cwd of grep and the base of every file it lists.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const grep = spawnSync(
  'grep',
  [
    '-rliE',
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
    cwd: root,
    encoding: 'utf8',
  },
);

if (grep.status !== 0 && grep.status !== 1) {
  process.stderr.write(grep.stderr ?? '');
  process.exit(grep.status ?? 1);
}

// Up to three words or Markdown marks may sit between "pass" and WCAG or AA ("passes the **WCAG 2.2 AA** criteria"),
// across a soft line break too. A negation right before "pass" ("do not **pass AA** contrast checks") is guidance,
// not a claim. A separator never crosses a blank line: a paragraph ends there, and a match that ran past it would
// swallow a real claim in the next paragraph before it could be tested.
const claims = (grep.stdout ?? '')
  .split('\n')
  .filter(Boolean)
  .flatMap((file) => {
    const text = readFileSync(join(root, file), 'utf8');
    return [
      ...text.matchAll(
        /(?<!(?:\bnot|\bnever|n't)[\s*_`]+)\bpass(?:es|ed)?\b(?:[^\S\n]|[*_`]|\n(?![^\S\n]*\n))+(?:[\w.*_`-]+(?:[^\S\n]|[*_`]|\n(?![^\S\n]*\n))+){0,3}?(?:WCAG|AA)\b/gi,
      ),
    ].map(
        ({ 0: match, index }) =>
          `${file}:${text.slice(0, index).split('\n').length}: ${match.replace(/\s+/g, ' ')}`,
      );
  });

if (claims.length === 0) process.exit(0);
process.stdout.write(`${claims.join('\n')}\n`);
process.exit(1);
