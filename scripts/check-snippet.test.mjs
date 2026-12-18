import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// style-check keep: inlined in the loop below, the path would be rebuilt for every case.
const script = join(dirname(fileURLToPath(import.meta.url)), 'check-snippet.mjs');
const snippet =
  '```md claude-md\nUI code follows the guide. Run `review_usage` before you finish.\n```\n';

test('passes on the repo as it is', () => {
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

for (const { name, guide, design, mcp, status, reported } of [
  {
    name: 'passes when both docs carry the block, one nested in a list item',
    guide: `# Guide\n\n${snippet}`,
    design: `1. Add this:\n\n   ${snippet.replaceAll('\n', '\n   ')}`,
    mcp: `Add this:\n\n${snippet}`,
    status: 0,
    reported: [],
  },
  {
    name: 'fails naming the doc whose block drifted',
    guide: `# Guide\n\n${snippet}`,
    design: `Add this:\n\n${snippet}`,
    mcp: `Add this:\n\n${snippet.replace('before you finish', 'at the end')}`,
    status: 1,
    reported: ['packages/mcp/README.md'],
  },
  {
    name: 'passes when a Windows checkout has CRLF line ends',
    guide: `# Guide\n\n${snippet}`.replaceAll('\n', '\r\n'),
    design: `Add this:\n\n${snippet}`.replaceAll('\n', '\r\n'),
    mcp: `Add this:\n\n${snippet}`,
    status: 0,
    reported: [],
  },
  {
    name: 'fails a doc whose closing fence is broken',
    guide: `# Guide\n\n${snippet}`,
    design: `Add this:\n\n${snippet.replace(/```\n$/, '```broken\n')}`,
    mcp: `Add this:\n\n${snippet}`,
    status: 1,
    reported: ['docs/CLAUDE-DESIGN.md'],
  },
  {
    name: 'exits 2 when the guide has no block',
    guide: '# Guide\n\nUI code follows the guide.\n',
    design: `Add this:\n\n${snippet}`,
    mcp: `Add this:\n\n${snippet}`,
    status: 2,
    reported: [],
  },
]) {
  test(name, () => {
    // The check reads the tree around its own file, so each case runs a copy in a scratch repo.
    const root = mkdtempSync(join(tmpdir(), 'becket-check-snippet-'));
    try {
      mkdirSync(join(root, 'scripts'));
      mkdirSync(join(root, 'docs'));
      mkdirSync(join(root, 'packages/react/guides'), { recursive: true });
      mkdirSync(join(root, 'packages/mcp'), { recursive: true });
      copyFileSync(script, join(root, 'scripts/check-snippet.mjs'));
      writeFileSync(join(root, 'packages/react/guides/building-with-becket.md'), guide);
      writeFileSync(join(root, 'docs/CLAUDE-DESIGN.md'), design);
      writeFileSync(join(root, 'packages/mcp/README.md'), mcp);
      const result = spawnSync(process.execPath, [join(root, 'scripts/check-snippet.mjs')], {
        encoding: 'utf8',
      });
      assert.equal(result.status, status, result.stderr);
      assert.deepEqual(
        result.stderr
          .split('\n')
          .filter((line) => line.includes(': the claude-md block differs'))
          .map((line) => line.split(':')[0]),
        reported,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
