import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const statuses = ['beta', 'stable', 'deprecated'];
const runtimes = ['none', 'optional', 'enhanced', 'required'];

export function checkStoryTags(dir) {
  const problems = [];
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.stories.tsx')).toSorted()) {
    const stories = readFileSync(join(dir, file), 'utf8');
    // The meta is the object after `const meta` or `export default`; story-level tags (exports below it) don't count.
    const [status, runtime] = ['status:', 'runtime:'].map((prefix) =>
      [
        ...(stories
          // Comments are cut first: a commented-out tags line must not count.
          .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
          .split(/^(?:const meta\b|export default \{)/m)[1]
          ?.split(/^export const /m)[0]
          .match(/\btags:\s*\[([^\]]*)\]/)?.[1]
          .matchAll(/(['"])(.+?)\1/g) ?? []),
      ]
        .map((match) => match[2])
        .filter((tag) => tag.startsWith(prefix)),
    );
    if (status.length !== 1) problems.push(`${file}: needs exactly one status: tag, found ${status.length}`);
    else if (!statuses.includes(status[0].slice(7))) problems.push(`${file}: unknown tag ${status[0]} (use ${statuses.join(', ')})`);
    if (runtime.length !== 1) problems.push(`${file}: needs exactly one runtime: tag, found ${runtime.length}`);
    else if (!runtimes.includes(runtime[0].slice(8))) problems.push(`${file}: unknown tag ${runtime[0]} (use ${runtimes.join(', ')})`);
    const source = join(dir, file.replace('.stories.tsx', '.tsx'));
    if (runtime.length !== 1 || !existsSync(source)) continue;
    const code = readFileSync(source, 'utf8');
    const hasClientCode = /^'use client'/m.test(code) || /\b(useState|useEffect|useLayoutEffect|useContext|useReducer)\(/.test(code);
    // none means it renders and works with no JS at all; every other tier ships client code.
    if (runtime[0] === 'runtime:none' && hasClientCode)
      problems.push(`${file}: runtime:none, but ${file.replace('.stories.tsx', '.tsx')} has 'use client' or a client hook`);
    if (runtime[0] !== 'runtime:none' && !hasClientCode)
      problems.push(`${file}: ${runtime[0]}, but ${file.replace('.stories.tsx', '.tsx')} ships no client code; use runtime:none`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkStoryTags(join(import.meta.dirname, '../packages/react/src/components'));
  if (process.argv.includes('--json')) console.log(JSON.stringify({ problems }, null, 2));
  else for (const problem of problems) console.error(problem);
  process.exit(problems.length ? 1 : 0);
}
