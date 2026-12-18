import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { checkMigration, templateHeadings } from './check-migration.mjs';

const isBuilt = existsSync(
  join(import.meta.dirname, '..', 'packages', 'react', 'dist', 'index.d.ts'),
);

function check({
  headings = templateHeadings,
  row = '| 1 | Prop renamed | `<A old />` | `<A new />` | Type error | None | Rename it |',
  after = '',
  apiDiff,
}) {
  const folder = mkdtempSync(join(tmpdir(), 'becket-migration-fixture-'));
  try {
    writeFileSync(
      join(folder, '1.0-to-2.0.md'),
      headings
        .map((heading) =>
          heading === 'Breaking changes'
            ? `## ${heading}\n\n| # | Change | Before | After | Detection | Automated | Manual |\n| - | - | - | - | - | - | - |\n${row}\n${after}`
            : `## ${heading}\n\nText.\n`,
        )
        .join('\n'),
    );
    return checkMigration({ files: [join(folder, '1.0-to-2.0.md')], apiDiff });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test(
  'passes for the guides in the repo',
  { skip: !isBuilt && 'run pnpm build first: the guides have after snippets' },
  () => {
    const result = spawnSync(process.execPath, [join(import.meta.dirname, 'check-migration.mjs')], {
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
  },
);

test('--template checks TEMPLATE.md and finds the ten headings in order', () => {
  const result = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'check-migration.mjs'), '--template', '--json'],
    {
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, result.stdout);
  assert.deepEqual(JSON.parse(result.stdout), { files: ['TEMPLATE.md'], problems: [] });
});

test('passes a guide with every heading in order and every cell filled', () => {
  assert.deepEqual(check({}), []);
});

test('names the missing heading', () => {
  assert.deepEqual(
    check({ headings: templateHeadings.filter((heading) => heading !== 'Verify') }),
    ['1.0-to-2.0.md: no "## Verify" heading'],
  );
});

test('fails when the headings are out of order', () => {
  assert.match(
    check({ headings: templateHeadings.toReversed() })[0],
    /1\.0-to-2\.0\.md: the template headings are out of order \(Help, Verify/,
  );
});

test('does not count a heading inside a code fence', () => {
  assert.deepEqual(
    check({
      headings: templateHeadings.filter((heading) => heading !== 'Help'),
      after: '\n```md\n## Help\n```\n',
    }),
    ['1.0-to-2.0.md: no "## Help" heading'],
  );
});

test('does not count a heading inside a tilde fence or a longer backtick fence', () => {
  for (const after of ['\n~~~md\n## Help\n```\n~~~\n', '\n````md\n```md\n## Help\n```\n````\n'])
    assert.deepEqual(
      check({ headings: templateHeadings.filter((heading) => heading !== 'Help'), after }),
      ['1.0-to-2.0.md: no "## Help" heading'],
      after,
    );
});

test('names the file, the row and the column of an empty cell', () => {
  assert.deepEqual(
    check({ row: '| 7 | Prop renamed | `<A old />` | `<A new />` |  | None | Rename it |' }),
    ['1.0-to-2.0.md:17: row 7 has an empty "Detection" cell'],
  );
});

test('names each column a short row leaves out', () => {
  assert.deepEqual(check({ row: '| 7 | Prop renamed | `<A old />` |' }), [
    '1.0-to-2.0.md:17: row 7 has an empty "After" cell',
    '1.0-to-2.0.md:17: row 7 has an empty "Detection" cell',
    '1.0-to-2.0.md:17: row 7 has an empty "Automated" cell',
    '1.0-to-2.0.md:17: row 7 has an empty "Manual" cell',
  ]);
});

test('checks a row that leaves out its outer pipes', () => {
  assert.deepEqual(
    check({ row: '| 7 | Prop renamed | `<A old />` | `<A new />` | Type error | None' }),
    ['1.0-to-2.0.md:17: row 7 has an empty "Manual" cell'],
  );
});

test('checks a line without pipes under a table as a row, as GitHub renders it', () => {
  assert.deepEqual(
    check({
      row: '| 7 | Prop renamed | `<A old />` | `<A new />` | Type error | None | Rename it |\ncontinued text',
    }),
    ['Change', 'Before', 'After', 'Detection', 'Automated', 'Manual'].map(
      (title) => `1.0-to-2.0.md:18: row continued text has an empty "${title}" cell`,
    ),
  );
});

test('ends a table at a fence or another block', () => {
  for (const after of [
    '```md\n## Help\n```\nText.\n',
    '> Note.\n',
    '- Item\n',
    '1. Step\n',
    '***\n',
    '- - -\n',
    '<div>Note.</div>\n',
    '</details>\n',
    '<!-- note -->\n',
  ])
    assert.deepEqual(check({ after }), [], after);
});

test('keeps a row that starts with inline HTML in the table', () => {
  assert.deepEqual(
    check({
      row: '<code>7</code> | Prop renamed | `<A old />` | `<A new />` | Type error | None |',
    }),
    ['1.0-to-2.0.md:17: row <code>7</code> has an empty "Manual" cell'],
  );
});

test('checks a row whose cells are all empty, not only a delimiter row', () => {
  assert.deepEqual(
    check({ row: '|  |  |  |  |  |  |  |' }),
    ['#', 'Change', 'Before', 'After', 'Detection', 'Automated', 'Manual'].map(
      (title) => `1.0-to-2.0.md:17: row ? has an empty "${title}" cell`,
    ),
  );
});

test('keeps an escaped pipe inside its cell', () => {
  assert.deepEqual(
    check({ row: "| 1 | Union narrowed | `'a' \\| 'b'` | `'a'` | Type error | None | Drop `b` |" }),
    [],
  );
});

test(
  'fails an after snippet that uses a removed prop, with the file and row',
  { skip: !isBuilt && 'run pnpm build first' },
  () => {
    const [problem, ...rest] = check({
      after:
        '\n```tsx after 1\nimport { Button } from \'@becket-ui/react\';\nexport const save = <Button visual="primary">Save</Button>;\n```\n',
    });
    assert.match(
      problem,
      /^1\.0-to-2\.0\.md:21: row 1: the after snippet doesn't typecheck: error TS2322/,
    );
    assert.deepEqual(rest, []);
  },
);

test(
  'typechecks an after snippet in a tilde fence',
  { skip: !isBuilt && 'run pnpm build first' },
  () => {
    assert.match(
      check({
        after:
          '\n~~~tsx after 1\nimport { Button } from \'@becket-ui/react\';\nexport const save = <Button visual="primary">Save</Button>;\n~~~\n',
      })[0],
      /^1\.0-to-2\.0\.md:21: row 1: the after snippet doesn't typecheck: error TS2322/,
    );
  },
);

test(
  'passes an after snippet that typechecks, and ignores other fences',
  { skip: !isBuilt && 'run pnpm build first' },
  () => {
    assert.deepEqual(
      check({
        after:
          '\n```tsx after 1\nimport { Button } from \'@becket-ui/react\';\nexport const save = <Button variant="primary">Save</Button>;\n```\n\n```tsx\n<Button visual="primary" />\n```\n',
      }),
      [],
    );
  },
);

test('fails an API diff entry that no Breaking changes row names', () => {
  assert.deepEqual(
    check({
      apiDiff: [
        { export: 'Gone', change: 'removed' },
        { export: 'APrefix', change: 'renamed' },
      ],
    }),
    [
      'Gone (removed) has no row under "Breaking changes" in 1.0-to-2.0.md',
      'APrefix (renamed) has no row under "Breaking changes" in 1.0-to-2.0.md',
    ],
  );
});

test('a row that names the component covers its Props type', () => {
  assert.deepEqual(check({ apiDiff: [{ export: 'AProps', change: 'narrowed' }] }), []);
});

test('rejects an API diff entry that is not an export and a change', () => {
  assert.deepEqual(check({ apiDiff: [{ export: 'A', change: 'moved' }] }), [
    'API diff entry 1 is not { "export": string, "change": "removed|renamed|narrowed|signature" }',
  ]);
});

test('rejects an empty --api-diff path instead of skipping the API check', () => {
  const result = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'check-migration.mjs'), '--template', '--api-diff='],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stderr, /^Usage: node scripts\/check-migration\.mjs/);
});
