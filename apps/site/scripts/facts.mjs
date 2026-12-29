import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

// Everything but the MCP setup is read from the installed packages, with no network, so a version bump
// is the only way to change a number. The release date isn't in any of them, so it isn't a fact here.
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
  )
    .components.filter(({ name, exports }) => exports.includes(name))
    .map((component) => ({
      ...component,
      // A bare tag such as <figure> would be read as markup and vanish from the page. Inside code it
      // is safe, and a backslash would show.
      summary: component.summary.replace(/(`[^`]*`)|</g, (_match, code) => code ?? '\\<'),
      // Only the `type` statements: each `declare const` after them repeats the same props in full.
      types: component.dts.match(/^(?:export )?type (?:.*;$|[\s\S]*?^\}.*;$)/gm).join('\n'),
    }));
  const [withoutClientJS, ...withClientJS] = ['none', 'optional', 'enhanced', 'required'].map(
    (tier) => components.filter(({ runtime }) => runtime === tier).map(({ name }) => name),
  );
  if ([withoutClientJS, ...withClientJS].flat().length !== components.length) {
    throw new Error('A component has a runtime tier the status page does not list');
  }

  // From this repo, not from the package: 0.13.0 shipped its README before the setup pinned a version.
  // The pin it names is the repo's own release, so the site's takes its place.
  // style-check keep: searched twice below, for the setup blocks and for the pinning rule.
  const connect = readFileSync(new URL('../../../packages/mcp/README.md', import.meta.url), 'utf8')
    // Git on Windows can check the file out with CRLF.
    .replaceAll('\r\n', '\n')
    .match(/^## Connect\n([\s\S]*?)^## /m)[1]
    .replace(/@becket-ui\/mcp@[\w.-]+/g, `@becket-ui/mcp@${version}`);
  const setups = [...connect.matchAll(/^```(?:bash|json)\n([\s\S]*?)\n```$/gm)].map(
    ([, code]) => code,
  );
  if (setups.length !== 4) {
    throw new Error(`packages/mcp/README.md: expected 4 setup blocks, found ${setups.length}`);
  }
  // style-check keep: searched twice below, once per statement.
  const readme = readFileSync(new URL('react/README.md', packages), 'utf8').replace(/\s+/g, ' ');

  // The tool list comes from the server itself, over stdio as an agent gets it, not from its README.
  const server = spawn(process.execPath, [fileURLToPath(new URL('mcp/dist/server.js', packages))], {
    // review_usage only reads files under the folder the server starts in.
    cwd: fileURLToPath(new URL('../content/review/', import.meta.url)),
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
      ...['InviteCard.tsx', 'InviteCard.fixed.tsx'].map((file) => ({
        id: file,
        method: 'tools/call',
        params: { name: 'review_usage', arguments: { paths: [`src/${file}`] } },
      })),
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
  // style-check keep: the outputs go into two places below, and the check reads both.
  const reviews = ['InviteCard.tsx', 'InviteCard.fixed.tsx'].map((file) =>
    results[file]?.content.map(({ text }) => text).join('\n'),
  );
  if (!/^\d+ issue/.test(reviews[0]) || !reviews[1]?.startsWith('No issues found.')) {
    throw new Error(`review_usage must find issues, then none, got:\n${reviews.join('\n---\n')}`);
  }

  // style-check keep: searched once for each piece of code below.
  const installation = results.installation.content.map(({ text }) => text).join('\n');
  // /docs writes the steps for people, around the server's own code.
  const [installCommand, installStyles, installComponents] = [
    ['install command', /^pnpm add .*@becket-ui\/.*$/m],
    [
      'stylesheet imports',
      // Both files, because the step names them; and whatever import a later release adds to them.
      /^ {3}import '@becket-ui\/tokens\/index\.css';\n {3}import '@becket-ui\/tokens\/fonts\.css';(?:\n {3}import .*;)*$/m,
    ],
    ['component import', /^ {3}import \{.*\} from '@becket-ui\/react';$/m],
  ].map(([name, pattern]) => {
    const [code] = installation.match(pattern) ?? [];
    if (!code) {
      throw new Error(
        `/docs shows the ${name} from the @becket-ui/mcp server's installation text, and ${version} has none that matches ${pattern}`,
      );
    }
    return code;
  });

  // docs/ isn't in any package, so its guide comes from the release's tag, which a clone may have to
  // fetch: `git fetch origin tag <name>`. The three packages are tagged on one commit.
  // style-check keep: read twice from git, and named by every link the guides make to the repo.
  const tag = `@becket-ui/tokens@${version}`;

  return {
    facts: {
      version,
      componentCount: components.length,
      componentsWithoutClientJSCount: withoutClientJS.length,
      componentsWithoutClientJS: withoutClientJS,
      // All but the last tier: becket.mdc's "Runtime tiers" calls the first three usable without JS.
      componentsUsableWithoutJSCount: components.length - withClientJS[2].length,
      mcpToolCount: results.tools.tools.length,
      mcpTools: results.tools.tools.map(({ name }) => name),
    },
    reference: {
      installation,
      installCommand,
      // Indented like the numbered steps they sit in. Here and not in the content files, because
      // Prettier formats a TypeScript block there and breaks the placeholder in it.
      installStyles: `\`\`\`tsx\n${installStyles}\n   \`\`\``,
      installComponents: `\`\`\`tsx\n${installComponents}\n   \`\`\``,
      toolList: results.tools.tools
        // A bare tag such as <html> in a description would be read as markup and vanish from the page.
        .map(({ name, description }) => `- \`${name}\`: ${description.replace(/<[^>]+>/g, '`$&`')}`)
        .join('\n'),
      componentsOptionalJSCount: withClientJS[0].length,
      componentsEnhancedJSCount: withClientJS[1].length,
      componentsRequiredJSCount: withClientJS[2].length,
      ...Object.fromEntries(
        Object.entries({
          componentsWithoutClientJSNames: withoutClientJS,
          componentsOptionalJSNames: withClientJS[0],
          componentsEnhancedJSNames: withClientJS[1],
          componentsRequiredJSNames: withClientJS[2],
        }).map(([key, names]) => [key, names.map((name) => `\`${name}\``).join(' ')]),
      ),
      mcpClaudeCode: setups[0],
      mcpClaudeCodeWindows: setups[1],
      mcpCursor: setups[2],
      mcpVSCode: setups[3],
      mcpPinning: connect.match(/^The version is pinned[\s\S]*?(?=\n\n)/m)?.[0],
      reviewIssues: reviews[0],
      reviewIssueCount: Number.parseInt(reviews[0], 10),
      reviewClean: reviews[1],
      accessibilityStatement: readme.match(/Becket UI is designed toward WCAG.*?verified\./)?.[0],
      rtlStatement: readme.match(
        /Becket UI is tested left-to-right only.*? planned for 1\.0\./,
      )?.[0],
      guide: readFileSync(new URL('react/guides/building-with-becket.md', packages), 'utf8'),
      releaseDate: execFileSync('git', ['log', '-1', '--format=%cs', tag], {
        cwd: fileURLToPath(packages),
        encoding: 'utf8',
      }).trim(),
      ...Object.fromEntries(
        [
          {
            name: 'theming',
            folder: 'docs',
            guide: execFileSync('git', ['show', `${tag}:docs/THEMING.md`], {
              cwd: fileURLToPath(packages),
              encoding: 'utf8',
            }),
          },
          {
            name: 'appCode',
            folder: 'packages/react/guides',
            guide: readFileSync(new URL('react/guides/building-with-becket.md', packages), 'utf8'),
          },
        ].flatMap(({ name, folder, guide }) => {
          const [, heading, lead, body] = guide
            // A path beside the guide in the repo is nowhere on the site.
            .replace(
              /\]\((\.[^)]+)\)/g,
              (_link, path) =>
                `](${new URL(path, `https://github.com/kolmenadev/becket-ui/blob/${tag}/${folder}/`)})`,
            )
            .match(/^# (.+)\n([\s\S]*?)(^## [\s\S]*)/m);
          return [
            [`${name}Heading`, heading],
            [`${name}Lead`, lead.trim()],
            [`${name}Body`, body.trim()],
          ];
        }),
      ),
      propTypes: components
        .map(({ name, types }) => `## ${name}\n\n\`\`\`ts\n${types}\n\`\`\``)
        .join('\n\n'),
    },
    components,
  };
}
