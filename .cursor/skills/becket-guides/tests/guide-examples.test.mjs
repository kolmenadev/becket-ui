// An agent copies the app guide's "Prefer" examples, so the checker must pass them (MAV-574).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'node:test';

import { check, makeRepo, removeRepo, root } from './harness.mjs';

// LF, so the fences match on a Windows checkout too.
const guide = readFileSync(
  join(root, 'packages/react/guides/building-with-becket.md'),
  'utf8',
).replaceAll('\r\n', '\n');

for (const { name, text, expected } of [
  { name: 'passes every "Prefer" tsx block in the app guide', text: guide, expected: [] },
  {
    name: 'fails a "Prefer" block that breaks a rule, naming the block',
    text: `${guide}
## 99. Example: a list

### Avoid

\`\`\`tsx
export const Skipped = () => <button>Not checked</button>;
\`\`\`

### Prefer

\`\`\`tsx
export const Links = () =>
  [{ href: '/' }].map((link) => <Link key={link.href} href={link.href} />);
\`\`\`
`,
    expected: [
      '"Prefer" block 1 in "99. Example: a list", line 2: [prefer] .map() over a hand-written array of objects; write each row out, and extract a component at the third copy  — CODING-STYLE § Prefer to write static rows out',
    ],
  },
])
  it(name, () => {
    const blocks = text.split(/^## /m).flatMap((section) =>
      section
        .split(/^### /m)
        .filter((part) => part.startsWith('Prefer\n'))
        .flatMap((part) => [...part.matchAll(/^```tsx\n([\s\S]*?)^```$/gm)])
        .map(([, code], index) => ({
          code,
          label: `"Prefer" block ${index + 1} in "${section.split('\n')[0]}"`,
        })),
    );
    assert.ok(blocks.length > 0, 'the guide has no "Prefer" tsx block');
    const repo = makeRepo({
      'becket.config.json': '{ "preset": "becket", "appCode": ["**"] }',
      ...Object.fromEntries(blocks.map(({ code }, index) => [`${index}.tsx`, code])),
    });
    try {
      const { output, status, findings } = check({ repo });
      assert.deepEqual(
        findings.map((line) =>
          line.replace(
            /^(\d+)\.tsx:(\d+) {2}/,
            (_, index, at) => `${blocks[index].label}, line ${at}: `,
          ),
        ),
        expected,
      );
      // A crash reports no findings either.
      assert.equal(status, expected.length > 0 ? 1 : 0, output);
    } finally {
      removeRepo(repo);
    }
  });
