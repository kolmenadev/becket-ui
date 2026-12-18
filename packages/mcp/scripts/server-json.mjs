import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Writes the MCP Registry listing for the version in package.json. The repo's server.json leaves
// the version out, because Changesets bumps only package.json and a copied version would go stale
// on every release. Run it right before `mcp-publisher publish`, into a folder outside the repo.
if (!process.argv[2]) {
  process.stderr.write('Usage: node packages/mcp/scripts/server-json.mjs <output>/server.json\n');
  process.exit(2);
}
// style-check keep: read twice, for server.json and package.json.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// style-check keep: read for the server and for each package; inlined, package.json is read again.
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
// style-check keep: read twice, spread and for its packages; inlined, server.json is read again.
const server = JSON.parse(readFileSync(join(root, 'server.json'), 'utf8'));
writeFileSync(
  process.argv[2],
  `${JSON.stringify(
    { ...server, version, packages: server.packages.map((entry) => ({ ...entry, version })) },
    null,
    2,
  )}\n`,
);
