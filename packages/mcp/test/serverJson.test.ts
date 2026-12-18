import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';

// The MCP Registry listing (MAV-456). server.json leaves the version out, so a release can't leave
// it stale; scripts/server-json.mjs adds package.json's version when the listing is published.
const manifest = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));
// style-check keep: one generated listing, read by every test below.
const server = (() => {
  const folder = mkdtempSync(join(tmpdir(), 'becket-server-json-'));
  try {
    execFileSync(process.execPath, [
      join(__dirname, '..', 'scripts', 'server-json.mjs'),
      join(folder, 'server.json'),
    ]);
    return JSON.parse(readFileSync(join(folder, 'server.json'), 'utf8'));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
})();

describe('server.json', () => {
  it('validates against the Registry schema it names', () => {
    // The schema is generated from OpenAPI and carries its `example` keyword, which strict mode rejects.
    const ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(ajv);
    // A verbatim copy of the URL in its $id, so the test runs offline and a schema bump is a reviewed
    // diff. Ajv files it under that $id, so a server.json naming any other schema finds none.
    ajv.addSchema(JSON.parse(readFileSync(join(__dirname, 'server.schema.json'), 'utf8')));
    const validate = ajv.getSchema(server.$schema);

    expect(validate, `no pinned copy of ${server.$schema} in packages/mcp/test`).toBeDefined();
    expect(validate?.(server), ajv.errorsText(validate?.errors)).toBe(true);
  });

  it('names the server the way npm ownership verification expects', () => {
    expect(server.name).toBe(manifest.mcpName);
    expect(server.packages).toEqual([
      expect.objectContaining({
        registryType: 'npm',
        registryBaseUrl: 'https://registry.npmjs.org',
        identifier: manifest.name,
      }),
    ]);
  });

  it('takes its version from package.json when generated, never from the repo copy', () => {
    expect([server.version, server.packages[0].version]).toEqual([
      manifest.version,
      manifest.version,
    ]);
    // style-check keep: read twice, for the server and its package.
    const committed = JSON.parse(readFileSync(join(__dirname, '..', 'server.json'), 'utf8'));
    expect(
      [committed.version, committed.packages[0].version],
      'packages/mcp/server.json carries a version: remove it; scripts/server-json.mjs adds it on publish',
    ).toEqual([undefined, undefined]);
  });

  it('refuses to run without an output path', () => {
    expect(() =>
      execFileSync(process.execPath, [join(__dirname, '..', 'scripts', 'server-json.mjs')], {
        stdio: 'pipe',
      }),
    ).toThrow(/Usage: node packages\/mcp\/scripts\/server-json\.mjs/);
  });

  it('starts the way the README says: npx over stdio', () => {
    expect(readFileSync(join(__dirname, '..', 'README.md'), 'utf8')).toContain(
      `npx -y ${manifest.name}`,
    );
    // npx runs a package's bin without naming it only when there is exactly one.
    expect(Object.keys(manifest.bin)).toHaveLength(1);
    expect(server.packages[0]).toMatchObject({ runtimeHint: 'npx', transport: { type: 'stdio' } });
  });
});
