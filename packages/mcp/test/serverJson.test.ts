import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';

// The MCP Registry listing (MAV-456). `changeset version` bumps package.json but not server.json,
// so on every Version Packages PR this test fails until server.json carries the new version.
const server = JSON.parse(readFileSync(join(__dirname, '..', 'server.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));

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

  it('carries the version of the package it describes', () => {
    expect(
      [server.version, server.packages[0].version],
      'packages/mcp/server.json is stale: set its "version" and packages[0].version to the version in packages/mcp/package.json',
    ).toEqual([manifest.version, manifest.version]);
  });

  it('starts the way the README says: npx over stdio', () => {
    expect(readFileSync(join(__dirname, '..', 'README.md'), 'utf8')).toContain(`npx -y ${manifest.name}`);
    // npx runs a package's bin without naming it only when there is exactly one.
    expect(Object.keys(manifest.bin)).toHaveLength(1);
    expect(server.packages[0]).toMatchObject({ runtimeHint: 'npx', transport: { type: 'stdio' } });
  });
});
