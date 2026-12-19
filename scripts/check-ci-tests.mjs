import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `exempt` maps a script to the reason no workflow runs it; an entry with no reason doesn't count.
export function findMissingTests(root, exempt) {
  // style-check keep: read once; inlined, every script would read every workflow again.
  const workflows = readdirSync(join(root, '.github/workflows'))
    .filter((name) => name.endsWith('.yml'))
    .flatMap((name) => readFileSync(join(root, '.github/workflows', name), 'utf8').split('\n'))
    // A commented-out step doesn't run.
    .map((line) => line.replace(/(?:^|\s)#.*/, ''))
    .join('\n');
  return Object.keys(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts).filter(
    (name) =>
      name.startsWith('test:') &&
      !exempt[name] &&
      // The lookahead keeps `pnpm test:api-report` from covering a script called `test:api`.
      !new RegExp(`\\bpnpm (?:run )?${name}(?![\\w:-])`).test(workflows),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const missing = findMissingTests(join(fileURLToPath(import.meta.url), '../..'), {});
  if (missing.length) {
    console.error(
      `No workflow runs these root scripts. Add a \`- run: pnpm <name>\` step to .github/workflows/ci.yml, or exempt them in scripts/check-ci-tests.mjs with a reason:\n${missing.map((name) => `- ${name}`).join('\n')}`,
    );
    process.exit(1);
  }
  console.log('Every root test:* script runs in a workflow.');
}
