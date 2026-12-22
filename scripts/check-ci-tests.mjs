import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `exempt` maps a script to the reason no workflow runs it; an entry with no reason doesn't count.
export function findMissingTests(root, exempt) {
  // style-check keep: read once; inlined, every script would read every workflow again.
  const invoked = new Set(
    readdirSync(join(root, '.github/workflows'))
      .filter((name) => /\.ya?ml$/.test(name))
      .flatMap((name) => readFileSync(join(root, '.github/workflows', name), 'utf8').split('\n'))
      .flatMap((line) => [
        ...line
          // A commented-out step doesn't run, and neither does a step's name.
          .replace(/(?:^|\s)#.*|^\s*(?:- )?name:.*/, '')
          .matchAll(/\bpnpm (?:(?:-w|--workspace-root) )?(?:run )?(test:[^\s;&|()'"]+)/g),
      ])
      .map(([, name]) => name),
  );
  return Object.keys(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts).filter(
    (name) => name.startsWith('test:') && !exempt[name] && !invoked.has(name),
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
