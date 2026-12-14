import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { brandManualPDF } from './brandFixtures';

// End to end: spawn the built server the way Claude Code / Cursor / VS Code do.
let client: Client;

beforeAll(async () => {
  client = new Client({ name: 'becket-mcp-test', version: '0.0.0' });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [join(__dirname, '..', 'dist', 'server.js')],
    }),
  );
});

afterAll(async () => {
  await client.close();
});

const textOf = (result: Awaited<ReturnType<Client['callTool']>>) =>
  // `content` is a union of block types; this server only returns text blocks.
  (result.content as { type: string; text: string }[]).map((part) => part.text).join('\n');

describe('stdio server', () => {
  it('lists the tools', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).toSorted()).toEqual([
      'doctor',
      'get_component_example',
      'get_component_props',
      'get_guidelines',
      'get_theme',
      'installation',
      'list_components',
      'review_usage',
      'set_theme',
      'suggest_theme',
    ]);
  });

  it('runs doctor over the wire on an app in its working directory', async () => {
    const app = mkdtempSync(join(tmpdir(), 'becket-doctor-stdio-'));
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'app' }));
    const inApp = new Client({ name: 'becket-mcp-test', version: '0.0.0' });
    await inApp.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [join(__dirname, '..', 'dist', 'server.js')],
        cwd: app,
      }),
    );
    try {
      const result = await inApp.callTool({ name: 'doctor', arguments: {} });
      expect(result.structuredContent).toMatchObject({ failed: 3 });
      expect(textOf(result)).toContain('[becket-installed] Becket UI is not installed');
    } finally {
      await inApp.close();
    }
  });

  it('sets a theme over the wire', async () => {
    const text = textOf(
      await client.callTool({ name: 'set_theme', arguments: { fonts: { sans: 'Inter' } } }),
    );
    expect(text).toContain('All 100 required pairs reach their threshold in dark and light.');
    // The default theme has no known gap left (MAV-401), so a font-only theme lists none.
    expect(text).not.toMatch(/known gap/i);
    expect(text).toContain('--beckui--fonts-sans: Inter, system-ui');
    expect(text).toContain('## DESIGN.md');
    expect(text).toContain('```md\n---\nname: Becket UI theme');
    expect(existsSync(join(process.cwd(), 'DESIGN.md'))).toBe(false);
  });

  it('refuses an oversized set_theme value or key and stays up', async () => {
    for (const fonts of [{ sans: 'a'.repeat(65) }, { ['a'.repeat(33)]: 'Inter' }]) {
      const result = await client.callTool({ name: 'set_theme', arguments: { fonts } });
      expect(result.isError).toBe(true);
      expect(textOf(result)).toContain('Input validation error');
    }
    expect(
      textOf(await client.callTool({ name: 'set_theme', arguments: { brand: ['#0a3d91'] } })),
    ).toContain('required pairs reach their threshold in dark and light');
  });

  it('answers get_component_props for Button and Field', async () => {
    expect(
      textOf(await client.callTool({ name: 'get_component_props', arguments: { name: 'Button' } })),
    ).toContain('export type ButtonProps');
    expect(
      textOf(
        await client.callTool({ name: 'get_component_props', arguments: { name: 'FieldLabel' } }),
      ),
    ).toContain('# Field');
  });

  it('suggests a theme from a brand manual over the wire', async () => {
    expect(
      textOf(
        await client.callTool({
          name: 'suggest_theme',
          arguments: { base64: brandManualPDF().toString('base64') },
        }),
      ),
    ).toContain('Your manual uses Open Sans');
  });

  it('reviews code over the wire', async () => {
    expect(
      textOf(
        await client.callTool({
          name: 'review_usage',
          arguments: { code: "<h1 style={{ color: '#fff' }}>Hi</h1>" },
        }),
      ),
    ).toContain('[no-raw-heading]');
  });

  it('returns the counts and findings as structured content, and refuses a path outside the working directory', async () => {
    expect(
      (await client.callTool({ name: 'review_usage', arguments: { code: '<h1>Hi</h1>' } }))
        .structuredContent,
    ).toMatchObject({
      primary: 1,
      advisory: 0,
      findings: [{ line: 1, rule: 'no-raw-heading', severity: 'primary' }],
    });
    const emptyPaths = await client.callTool({
      name: 'review_usage',
      arguments: { code: '<h1>Hi</h1>', paths: [] },
    });
    expect(emptyPaths.isError).toBeFalsy();
    expect(emptyPaths.structuredContent).toMatchObject({ primary: 1 });
    const refused = await client.callTool({ name: 'review_usage', arguments: { paths: ['/etc'] } });
    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toContain('outside the working directory');
  });

  it('refuses an oversize input and keeps serving', async () => {
    // A validation failure comes back as an error result or as a rejection, depending on the SDK version; both refuse.
    expect(
      await client
        .callTool({ name: 'review_usage', arguments: { code: 'a'.repeat(500_001) } })
        .then(
          (result) => result.isError === true,
          () => true,
        ),
    ).toBe(true);
    expect(
      (await client.callTool({ name: 'review_usage', arguments: { code: '<p>ok</p>' } })).isError,
    ).not.toBe(true);
    expect(
      await client
        .callTool({ name: 'get_component_props', arguments: { name: 'a'.repeat(129) } })
        .then(
          (result) => result.isError === true,
          () => true,
        ),
    ).toBe(true);
  });
});
