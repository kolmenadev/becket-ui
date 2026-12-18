import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The guide's `claude-md` block is the line apps paste into their CLAUDE.md, and the two docs that
// hand it out must carry it word for word. Leading spaces are ignored, so a doc can nest the block
// in a list item.
// style-check keep: read three times, as the base of the guide and of both docs.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const block = readFileSync(join(root, 'packages/react/guides/building-with-becket.md'), 'utf8')
  .replace(/^[ \t]+/gm, '')
  .match(/^```md claude-md\n[\s\S]*?\n```$/m)?.[0];

if (!block) {
  process.stderr.write(
    'packages/react/guides/building-with-becket.md has no ```md claude-md block.\n',
  );
  process.exit(2);
}

const drifted = ['docs/CLAUDE-DESIGN.md', 'packages/mcp/README.md'].filter(
  (file) =>
    !readFileSync(join(root, file), 'utf8')
      .replace(/^[ \t]+/gm, '')
      .includes(block),
);
if (drifted.length === 0) process.exit(0);
process.stderr.write(
  drifted
    .map(
      (file) =>
        `${file}: the claude-md block differs from the one in packages/react/guides/building-with-becket.md.\n`,
    )
    .join(''),
);
process.exit(1);
