import { execFileSync, spawnSync } from 'node:child_process';

// git and GitHub show a file with a NUL byte or a `-diff` attribute as binary: a reviewer sees no
// code, and it still builds and ships.
const globs = ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'yml', 'yaml', 'json', 'md', 'css'].map(
  (extension) => `*.${extension}`,
);
// -a, because git grep would skip exactly these files as binary.
const nul = spawnSync('git', ['grep', '-a', '-l', '-z', '-P', '\\x00', '--', ...globs], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});
// 1 is "no match". Anything else is no answer (a git without PCRE), so it can't count as a pass.
if (nul.status !== 0 && nul.status !== 1) throw nul.error ?? new Error(nul.stderr);

const problems = [
  ...nul.stdout
    .split('\0')
    .filter(Boolean)
    .map((file) => `${file}: holds a NUL byte`),
  // check-attr, not a read of .gitattributes: it resolves macros, nested files, path patterns and
  // later lines that override earlier ones. A contributor's own attributes file doesn't count.
  ...[
    ...execFileSync(
      'git',
      ['-c', 'core.attributesFile=', 'check-attr', '-z', '--stdin', 'diff', 'text'],
      {
        input: execFileSync('git', ['ls-files', '-z', '--', ...globs], {
          maxBuffer: 64 * 1024 * 1024,
        }),
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
      },
    ).matchAll(/([^\0]+)\0(diff|text)\0([^\0]+)\0/g),
  ]
    .filter(
      ([, , attribute, value]) =>
        value === 'unset' || (attribute === 'diff' && !['set', 'unspecified'].includes(value)),
    )
    .map(
      ([, file, attribute, value]) =>
        `${file}: .gitattributes sets ${value === 'unset' ? `-${attribute}` : `${attribute}=${value}`}`,
    ),
];
if (problems.length) {
  console.error(
    `These source files hold a NUL byte or have an attribute that changes how git shows them, so a review can miss their code. Remove it:\n${problems.map((problem) => `- ${problem}`).join('\n')}`,
  );
  process.exit(1);
}
console.log('No source file holds a NUL byte or an attribute that hides its diff.');
