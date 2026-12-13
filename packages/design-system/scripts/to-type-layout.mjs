import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runInContext } from 'node:vm';

import * as recipes from '@becket-ui/tokens/recipes';

import { buildBundle } from './bundle.mjs';
import { checkSystem, loadBundle } from './checkSystem.mjs';
import { buildReactLibs } from './reactLibs.mjs';

function exitWith({ code, message }) {
  console.error(`to-type-layout: ${message}`);
  process.exit(code);
}

let args;
try {
  args = parseArgs({
    options: {
      in: { type: 'string' },
      out: { type: 'string' },
      tokens: { type: 'string' },
      sha: { type: 'string' },
      check: { type: 'boolean' },
    },
  }).values;
} catch (error) {
  exitWith({ code: 2, message: error.message });
}

for (const name of ['in', 'out', 'tokens'])
  if (!args[name]) exitWith({ code: 2, message: `--${name} is required` });

const inDir = resolve(args.in);
const outDir = resolve(args.out);
const project = join(outDir, 'project');
const repoRoot = join(import.meta.dirname, '..', '..', '..');

async function read(path) {
  return readFile(path, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') exitWith({ code: 2, message: `${path} does not exist` });
    throw error;
  });
}

async function list(path) {
  return readdir(path, { withFileTypes: true }).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
}

async function write(path, contents) {
  const file = join(project, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, contents);
}

// style-check keep: read before anything is deleted or built, so a missing input exits 2 with the output untouched
const inputReadme = await read(join(inDir, 'README.md'));
let tokens;
try {
  tokens = JSON.parse(await read(resolve(args.tokens)));
} catch (error) {
  exitWith({ code: 2, message: `${args.tokens} is not valid JSON: ${error.message}` });
}
if (!Array.isArray(tokens?.color?.themes)) exitWith({ code: 2, message: `${args.tokens} has no color.themes list` });
let overrides;
try {
  overrides = JSON.parse(await read(join(repoRoot, '.design-sync', 'config.json')))?.overrides ?? {};
} catch (error) {
  exitWith({ code: 2, message: `.design-sync/config.json is not valid JSON: ${error.message}` });
}

let sha = args.sha;
if (!sha) {
  try {
    sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim();
  } catch {
    exitWith({ code: 2, message: 'pass --sha: git could not read HEAD' });
  }
}
if (!/^[0-9a-f]{40}$/.test(sha)) exitWith({ code: 2, message: `--sha must be 40 hex characters, got "${sha}"` });

const cards = [];
const groupOfCard = new Map();
for (const group of (await list(join(inDir, 'components'))).filter((entry) => entry.isDirectory())) {
  for (const component of (await list(join(inDir, 'components', group.name))).filter((entry) => entry.isDirectory()))
    groupOfCard.set(component.name, group.name);
}
const names = [...groupOfCard.keys()].toSorted();
if (names.length === 0) exitWith({ code: 2, message: `${inDir}/components has no <group>/<Name> folders` });

const sources = new Map();
for (const name of names) {
  const folder = join(inDir, 'components', groupOfCard.get(name), name);
  sources.set(name, {
    declaration: await read(join(folder, `${name}.d.ts`)),
    // Story comments carry repo tickets (keep reasons, TODOs); the repo is public, its tickets aren't.
    readme: (await read(join(folder, `${name}.prompt.md`))).replace(/^[ \t]*\/\/ style-check keep:.*\n/gm, '').replace(/ \(MAV-\d+\)/g, ''),
  });
}

await rm(project, { recursive: true, force: true });
await rm(join(outDir, 'sync-draft.json'), { force: true });

await buildReactLibs(join(project, 'components', 'lib'));
await buildBundle(join(project, 'components'));
const bundlePath = join(project, 'components', 'bundle.js');
const bundle = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: 'Becket', components: names.map((name) => ({ name })) })} */\n${await readFile(bundlePath, 'utf8')}`;
await writeFile(bundlePath, bundle);
const bundleSha256 = createHash('sha256').update(bundle).digest('hex');

const reactVersion = createRequire(import.meta.url)('react/package.json').version;
const { version } = JSON.parse(await readFile(join(repoRoot, 'packages', 'react', 'package.json'), 'utf8'));
const synced = new Date().toISOString();

await write(
  'tokens.json',
  `${JSON.stringify(
    {
      ...tokens,
      // Dark is Becket's default theme, and the page's token browser opens on the first one listed.
      color: { ...tokens.color, themes: tokens.color.themes.toSorted((a, b) => (b.id === 'dark') - (a.id === 'dark')) },
      meta: {
        source: 'github',
        repo: 'kolmenadev/becket-ui',
        ref: `main@${sha}`,
        package: '@becket-ui/react',
        synced,
        bundleSha256,
      },
    },
    null,
    2,
  )}\n`,
);

// The converter appends a provider paragraph that is wrong for Becket (it has no provider).
await write(
  'README.md',
  inputReadme
    .split(/\n{2,}/)
    .filter((paragraph) => !paragraph.includes('theme/i18n providers'))
    .join('\n\n'),
);

const declarations = [];
for (const name of names) {
  declarations.push(sources.get(name).declaration);
  await write(`components/${name}/${name}.d.ts`, sources.get(name).declaration);
  // The recipe is what renders, so its variant axes replace the converter's reading of the prop
  // types, which can lag it. A recipe with no axes (Dialog) or no recipe adds no section.
  const axes = Object.entries(
    ['', 'Recipe'].map((suffix) => recipes[`${name[0].toLowerCase()}${name.slice(1)}${suffix}`]).find(Boolean)?.variantMap ?? {},
  );
  await write(
    `components/${name}/README.md`,
    axes.length === 0
      ? sources.get(name).readme
      : `${sources.get(name).readme.replace(/^(?:Visuals|Sizes):.*$\n?/gm, '').trimEnd()}\n\n## Variants\n\n${axes
          .map(([axis, values]) => `- ${axis}: ${values.toSorted().join() === 'false,true' ? 'boolean' : values.join(' | ')}`)
          .join('\n')}\n`,
  );

  const script = await readFile(join(inDir, '_preview', `${name}.js`), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
  // A component without a preview script has no card; MAV-68 reports it.
  if (script === undefined) continue;
  cards.push(name);
  let stories = [];
  try {
    const exports = runInContext(`${script}\n;window.__dsPreview`, loadBundle(bundle)) ?? {};
    stories = Object.keys(exports).filter((key) => /^[A-Z]/.test(key) && typeof exports[key] === 'function');
  } catch {
    // --check runs the script again and reports why it throws; the card falls back to Default.
  }
  const group = groupOfCard.get(name);
  await write(
    `components/${name}/preview.html`,
    `<!-- @dsCard group="${group[0].toUpperCase()}${group.slice(1).replaceAll('-', ' ')}" height=240 -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${name} preview</title>
<link rel="stylesheet" href="../bundle.css">
</head>
<body>
<div id="root"></div>
<script src="../lib/react.js"></script>
<script src="../lib/react-dom.js"></script>
<script src="../bundle.js"></script>
<script>
${script.replace(/<\/(script)/gi, '<\\/$1')}
</script>
<script>
var storyName = ${
    // JSON.stringify leaves "<" alone, so a primaryStory holding "</script>" would end this script early.
    JSON.stringify(overrides[name]?.primaryStory ?? (stories.includes('Default') ? 'Default' : (stories[0] ?? 'Default'))).replaceAll('<', '\\u003c')
  };
var story = window.__dsPreview && window.__dsPreview[storyName];
if (typeof story === 'function') ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(story));
else document.getElementById('root').textContent = '_preview/${name}.js exports no story named "' + storyName + '", so this card has nothing to show.';
</script>
</body>
</html>
`,
  );
}
await write('components/index.d.ts', declarations.join('\n'));

await write(
  'components/Cover/preview.html',
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Becket UI cover</title>
<link rel="stylesheet" href="../bundle.css">
</head>
<body>
<div id="root"></div>
<script src="../lib/react.js"></script>
<script src="../lib/react-dom.js"></script>
<script src="../bundle.js"></script>
<script>
  var B = window.Becket, h = React.createElement;
  ReactDOM.createRoot(document.getElementById('root')).render(
    h(B.Stack, { gap: 'sm', padding: 'xl' },
      h(B.Heading, { as: 'h1', size: '4xl', gradient: true }, 'Becket UI'),
      h(B.Text, { color: 'muted' }, 'React components ${version} on compiled CSS tokens.')));
</script>
</body>
</html>
`,
);

for (const font of (await list(join(inDir, 'fonts'))).filter((entry) => entry.name.endsWith('.woff2'))) {
  await mkdir(join(project, 'fonts'), { recursive: true });
  await copyFile(join(inDir, 'fonts', font.name), join(project, 'fonts', font.name));
}

const brand = join(repoRoot, 'apps', 'docs', 'public', 'brand');
for (const logo of (await list(brand)).filter((entry) => entry.name.endsWith('.svg'))) {
  await mkdir(join(project, 'assets', 'Logos'), { recursive: true });
  await copyFile(join(brand, logo.name), join(project, 'assets', 'Logos', logo.name));
}

await mkdir(join(project, 'assets', 'Notes'), { recursive: true });
for (const note of ['COMPONENTS.md', 'MIGRATION-REPORT.md']) {
  const text = await readFile(join(inDir, note), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
  if (text !== undefined) await writeFile(join(project, 'assets', 'Notes', note), text);
}

await writeFile(
  join(outDir, 'sync-draft.json'),
  `${JSON.stringify({ version, sha, bundleSha256, components: names, cards }, null, 2)}\n`,
);

await write(
  'design-system.json',
  `${JSON.stringify(
    {
      v: 3,
      layout: 'files',
      createdOnFiles: { v: 1, at: synced },
      title: 'Becket UI',
      namespace: 'Becket',
      libraries: [
        { name: 'react', version: reactVersion, global: 'React', file: 'components/lib/react.js' },
        { name: 'react-dom', version: reactVersion, global: 'ReactDOM', file: 'components/lib/react-dom.js' },
      ],
      sections: {},
      groups: [],
      assetGroups: {},
      blobs: {},
      docs: { readme: 'README.md', sections: [] },
      lastChange: {
        by: 'to-type-layout',
        at: synced,
        // A "CI" prefix makes the page show a "may be overwritten" banner.
        via: `Claude Code · kolmenadev/becket-ui@${sha}`,
        note: `re-synced to ${sha.slice(0, 7)}`,
      },
    },
    null,
    2,
  )}\n`,
);

console.log(`wrote ${project}: ${names.length} components, ${cards.length} cards`);

if (args.check) {
  const failures = await checkSystem(outDir);
  for (const { file, message } of failures) console.error(`FAIL ${file}: ${message}`);
  if (failures.length > 0) exitWith({ code: 1, message: `${failures.length} check(s) failed` });
  console.log('check passed');
}
