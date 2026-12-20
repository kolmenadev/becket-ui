import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

// Everything here is read from the installed packages, with no network, so a version bump is the only
// way to change a number. The release date isn't in any of them, so it isn't a fact here.
export async function collectFacts() {
  // style-check keep: the folder every read below starts from.
  const packages = new URL('../node_modules/@becket-ui/', import.meta.url);
  const [version, ...others] = ['react', 'tokens', 'mcp'].map(
    (name) => JSON.parse(readFileSync(new URL(`${name}/package.json`, packages), 'utf8')).version,
  );
  // The MCP server describes the release with its own number; another one would count another library.
  if (others.some((other) => other !== version)) {
    throw new Error(`@becket-ui/* must be pinned to one version, got ${[version, ...others]}`);
  }

  // The catalog lists files. Glyphs is a file of icons with no component by that name, so it isn't one.
  const components = JSON.parse(
    readFileSync(new URL('mcp/dist/data/catalog.json', packages), 'utf8'),
  ).components.filter(({ name, exports }) => exports.includes(name));
  const withoutClientJS = components
    .filter(({ runtime }) => runtime === 'none')
    .map(({ name }) => name);

  // The tool list comes from the server itself, over stdio as an agent gets it, not from its README.
  const server = spawn(process.execPath, [fileURLToPath(new URL('mcp/dist/server.js', packages))], {
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  server.stdin.end(
    [
      {
        id: 'initialize',
        method: 'initialize',
        params: {
          protocolVersion: '2025-06-18',
          capabilities: {},
          clientInfo: { name: 'becket-ui-site', version },
        },
      },
      { method: 'notifications/initialized' },
      { id: 'tools', method: 'tools/list' },
      { id: 'installation', method: 'tools/call', params: { name: 'installation', arguments: {} } },
    ]
      .map((message) => `${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)
      .join(''),
  );
  // style-check keep: filled line by line until the server exits.
  const results = {};
  for await (const line of createInterface({ input: server.stdout })) {
    const { id, result } = JSON.parse(line);
    results[id] = result;
  }
  if (!results.tools?.tools.length || !results.installation?.content.length) {
    throw new Error('The @becket-ui/mcp server did not answer tools/list and installation');
  }

  return {
    facts: {
      version,
      componentCount: components.length,
      componentsWithoutClientJSCount: withoutClientJS.length,
      componentsWithoutClientJS: withoutClientJS,
      mcpToolCount: results.tools.tools.length,
      mcpTools: results.tools.tools.map(({ name }) => name),
    },
    reference: {
      installation: results.installation.content.map(({ text }) => text).join('\n'),
      toolList: results.tools.tools
        .map(({ name, description }) => `- \`${name}\`: ${description}`)
        .join('\n'),
      guide: readFileSync(new URL('react/guides/building-with-becket.md', packages), 'utf8'),
      // Only the `type` statements: each `declare const` after them repeats the same props in full.
      propTypes: components
        .map(
          ({ name, dts }) =>
            `## ${name}\n\n\`\`\`ts\n${dts
              .match(/^(?:export )?type (?:.*;$|[\s\S]*?^\}.*;$)/gm)
              .join('\n')}\n\`\`\``,
        )
        .join('\n\n'),
    },
  };
}
