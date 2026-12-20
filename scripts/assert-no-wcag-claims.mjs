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
    '--include=*.txt',
    '--include=strings.json',
    '--exclude=CHANGELOG.md',
    '--exclude-dir=node_modules',
    '--exclude-dir=dist',
    // Paths named on the command line replace the defaults, so the site can check its copy alone.
    ...(process.argv.length > 2 ? process.argv.slice(2) : ['README.md', 'docs', 'packages']),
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

// A claim is "pass" followed by WCAG or AA in the same sentence, whatever sits between them: words, Markdown
// marks, a link, quotes or commas ("passes [WCAG 2.2 AA](…)"), across a soft line break too. A sentence ends at a
// full stop followed by a space, so "WCAG 2.2" stays whole, and at a blank line, so a match can't swallow a real
// claim in the next paragraph. A negation right before "pass", or before up to two qualifiers ("does not yet pass
// AA", "cannot pass"), is guidance, not a claim. Only qualifiers: in "labels that are not disabled pass AA" the
// negation belongs to another word, and the sentence is still a claim. "n’t" takes the typographic apostrophe too.
// The negation stays in the same table cell and paragraph as "pass", so "| not yet | passes AA |" is a claim.
const claims = (grep.stdout ?? '')
  .split('\n')
  .filter(Boolean)
  .flatMap((file) => {
    const text = readFileSync(join(root, file), 'utf8');
    return [
      ...text.matchAll(
        /(?<!(?:\b(?:not|never|cannot)|n['’]t)(?:(?:[^\w.!?|\n]|\n(?![^\S\n]*\n))+(?:yet|currently|always|fully|necessarily)){0,2}(?:[^\w.!?|\n]|\n(?![^\S\n]*\n))+)\bpass(?:es|ed)?\b(?:[^.!?\n]|[.!?](?!\s)|\n(?![^\S\n]*\n))*?\b(?:WCAG|AA)\b/gi,
      ),
    ].map(
        ({ 0: match, index }) =>
          `${file}:${text.slice(0, index).split('\n').length}: ${match.replace(/\s+/g, ' ')}`,
      );
  });

if (claims.length === 0) process.exit(0);
process.stdout.write(`${claims.join('\n')}\n`);
process.exit(1);
