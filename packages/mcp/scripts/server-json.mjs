import { readFileSync, writeFileSync } from 'node:fs';

// Writes the MCP Registry listing for the version in package.json. The repo's server.json leaves
// the version out, because Changesets bumps only package.json and a copied version would go stale
// on every release. Run it right before `mcp-publisher publish`, into a folder outside the repo.
if (!process.argv[2]) {
  process.stderr.write('Usage: node packages/mcp/scripts/server-json.mjs <output>/server.json\n');
  process.exit(2);
}
// style-check keep: inlined into the packages callback, package.json would be read per package.
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const { packages, ...listing } = JSON.parse(
  readFileSync(new URL('../server.json', import.meta.url), 'utf8'),
);
writeFileSync(
  process.argv[2],
  `${JSON.stringify(
    { ...listing, version, packages: packages.map((entry) => ({ ...entry, version })) },
    null,
    2,
  )}\n`,
);
