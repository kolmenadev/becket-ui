#!/usr/bin/env node
// pnpm pack has no --dry-run: pack to a temp dir and delete after.
import { execSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dest = mkdtempSync(join(tmpdir(), 'becket-pack-'));

function packedFiles(filter) {
  const raw = execSync(`pnpm --filter ${filter} pack --json --pack-destination ${dest}`, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  // The report's top-level `{` sits on a line of its own. pnpm 12.26 nests the package's manifest,
  // with its own "files", inside the report, so searching back from "files" lands inside it.
  const start = [...raw.matchAll(/^\{\r?$/gm)].at(-1)?.index ?? -1;
  if (start < 0) {
    throw new Error(`No JSON in pack output for ${filter}:\n${raw.slice(0, 400)}`);
  }
  return (JSON.parse(raw.slice(start)).files ?? []).map((f) => (typeof f === 'string' ? f : f.path));
}

function assertIncludes({ files, needles, label }) {
  const missing = needles.filter((n) => !files.some((f) => String(f).includes(n)));
  if (missing.length) {
    console.error(`${label} pack is missing:\n  ${missing.join('\n  ')}`);
    console.error('Files seen:\n  ' + files.slice(0, 50).join('\n  '));
    process.exit(1);
  }
}

function assertNone({ files, needles, label }) {
  const found = needles.filter((n) => files.some((f) => String(f).includes(n)));
  if (found.length) {
    console.error(`${label} pack should not include:\n  ${found.join('\n  ')}`);
    process.exit(1);
  }
}

// Plain Node ESM import (MAV-120): bundlers forgive extensionless imports; Node doesn't.
// style-check keep: inlined, these 150 lines would sit a level deeper inside the main try; the guide's goal (read it top to bottom) wins.
function assertConsumer() {
  const consumer = mkdtempSync(join(tmpdir(), 'becket-import-'));
  try {
    const modules = join(consumer, 'node_modules');
    mkdirSync(join(modules, '@becket-ui'), { recursive: true });
    for (const tarball of readdirSync(dest).filter((name) => name.endsWith('.tgz'))) {
      const unpacked = mkdtempSync(join(tmpdir(), 'becket-tgz-'));
      execSync(`tar -xzf ${JSON.stringify(join(dest, tarball))} -C ${JSON.stringify(unpacked)}`);
      const { name } = JSON.parse(readFileSync(join(unpacked, 'package', 'package.json'), 'utf8'));
      renameSync(join(unpacked, 'package'), join(modules, name));
      rmSync(unpacked, { recursive: true, force: true });
    }
    // BECKET_PROBE_REACT=<version> installs that React into a scratch dir and probes it instead of the workspace's (MAV-17).
    const probe = process.env.BECKET_PROBE_REACT;
    const reactRoot = probe && probe !== 'installed' ? mkdtempSync(join(tmpdir(), 'becket-react-')) : undefined;
    if (reactRoot) {
      const minor = probe.split('.').slice(0, 2).join('.');
      execSync(
        `npm install --prefix ${JSON.stringify(reactRoot)} --ignore-scripts react@${probe} react-dom@${probe} @types/react@~${minor} @types/react-dom@~${minor}`,
        { stdio: 'inherit' },
      );
    }
    const reactModules = reactRoot ? join(reactRoot, 'node_modules') : join(root, 'packages', 'react', 'node_modules');
    for (const peer of ['react', 'react-dom']) {
      symlinkSync(realpathSync(join(reactModules, peer)), join(modules, peer));
    }
    // The server's runtime dependencies, read from its manifest so a new one can't be missed.
    for (const dependency of Object.keys(
      JSON.parse(readFileSync(join(root, 'packages', 'mcp', 'package.json'), 'utf8')).dependencies ?? {},
    )) {
      if (dependency.includes('/')) mkdirSync(join(modules, dependency.split('/')[0]), { recursive: true });
      symlinkSync(realpathSync(join(root, 'packages', 'mcp', 'node_modules', dependency)), join(modules, dependency));
    }
    writeFileSync(join(consumer, 'package.json'), '{"type":"module","private":true}\n');
    let exportCount;
    try {
      exportCount = execSync(`node --input-type=module -e ${JSON.stringify("const m = await import('@becket-ui/react'); if (!m.Button || !m.Container) throw new Error('missing exports'); console.log(Object.keys(m).length);")}`, { cwd: consumer, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    } catch (error) {
      console.error(`@becket-ui/react can't be imported with Node ESM:\n${String(error.stderr || error.message).split('\n').slice(0, 3).join('\n')}`);
      process.exit(1);
    }
    // A server render from the tarballs (MAV-291): the classes the recipes give, and no React warning, which is how a bad peer range shows up.
    try {
      execSync(
        `node --input-type=module -e ${JSON.stringify(
          [
            "import { createElement } from 'react';",
            "import { renderToString } from 'react-dom/server';",
            "import { Button, Dialog, TextField } from '@becket-ui/react';",
            'const warnings = [];',
            "console.error = console.warn = (...args) => warnings.push(args.join(' '));",
            "const html = renderToString(createElement('div', null, createElement(Button, null, 'Go'), createElement(TextField, { label: 'Name' }), createElement(Dialog, { defaultOpen: true, title: 'Hi' }, 'Body')));",
            "for (const name of ['beckui--button', 'beckui--field__label', 'beckui--textField', 'beckui--dialog__root']) if (!html.includes(name)) throw new Error('server render has no ' + name);",
            "if (warnings.length) throw new Error('React warned during the server render: ' + warnings[0]);",
          ].join(' '),
        )}`,
        { cwd: consumer, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );
    } catch (error) {
      // Node prints the whole one-line script before the Error line, so the first lines would show source, not the cause; a crash or signal has no such line, hence the fallback.
      console.error(`The packed components don't render on the server:\n${String(error.stderr || error.message).split('\n').filter((line) => /^\w*Error\b/.test(line)).slice(0, 2).join('\n') || `no Error line; exit status ${error.status}, signal ${error.signal}`}`);
      process.exit(1);
    }
    // A Vite app from the tarballs (MAV-391): fonts.css brings the four faces and their files resolve,
    // and an app that imports only index.css ships no font file.
    // style-check keep: resolved once; inlined, the loop below would resolve it for each build.
    const vite = join(realpathSync(join(root, 'packages', 'react', 'node_modules', 'vite')), 'bin', 'vite.js');
    writeFileSync(join(consumer, 'index.html'), '<!doctype html><script type="module" src="./main.js"></script>\n');
    const fontBuilds = {};
    for (const [outDir, imports] of [
      ['dist-fonts', ['index.css', 'fonts.css']],
      ['dist-plain', ['index.css']],
    ]) {
      writeFileSync(join(consumer, 'main.js'), imports.map((file) => `import '@becket-ui/tokens/${file}';\n`).join(''));
      const build = spawnSync(process.execPath, [vite, 'build', '--outDir', outDir, '--logLevel', 'error'], { cwd: consumer, encoding: 'utf8' });
      if (build.status !== 0) {
        console.error(`Vite can't build an app that imports ${imports.join(' and ')}:\n${(build.stderr || build.stdout || build.error?.message || '').slice(0, 600)}`);
        process.exit(1);
      }
      const built = readdirSync(join(consumer, outDir, 'assets'));
      fontBuilds[outDir] = {
        css: built.filter((file) => file.endsWith('.css')).map((file) => readFileSync(join(consumer, outDir, 'assets', file), 'utf8')).join('\n'),
        fonts: built.filter((file) => file.endsWith('.woff2')),
      };
    }
    // Each face, with every url() it names pointing at a file the build emitted.
    const faces = [...fontBuilds['dist-fonts'].css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => ({
      face: `${body.match(/font-family:\s*["']?([^"';]+)/)?.[1]} ${body.match(/font-weight:\s*(\d+)/)?.[1]}`,
      urls: [...body.matchAll(/url\(["']?([^"')]+)/g)].map(([, url]) => url),
    }));
    const missingFaces = ['Inter 400', 'Inter 500', 'Inter 700', 'JetBrains Mono 400'].filter((face) => !faces.some((f) => f.face === face));
    // Vite inlines a file under 4 KB as a data: URL, which resolves by definition.
    const unresolved = faces.flatMap((f) => f.urls).filter((url) => !url.startsWith('data:') && !fontBuilds['dist-fonts'].fonts.includes(url.split('/').pop()));
    if (missingFaces.length || unresolved.length || fontBuilds['dist-plain'].fonts.length) {
      console.error(
        `@becket-ui/tokens/fonts.css in a Vite build: ${[
          missingFaces.length && `no @font-face for ${missingFaces.join(', ')}`,
          unresolved.length && `${unresolved.length} url()s name no emitted file (${unresolved.slice(0, 3).join(', ')})`,
          fontBuilds['dist-plain'].fonts.length && `an app importing only index.css ships ${fontBuilds['dist-plain'].fonts.length} font files`,
        ].filter(Boolean).join('; ')}.`,
      );
      process.exit(1);
    }
    mkdirSync(join(modules, '@types'));
    for (const types of ['react', 'react-dom']) {
      symlinkSync(realpathSync(join(reactModules, '@types', types)), join(modules, '@types', types));
    }
    writeFileSync(
      join(consumer, 'index.tsx'),
      [
        "import { Button, Container, SearchIcon } from '@becket-ui/react';",
        "import { css, type JsxStyleProps } from '@becket-ui/tokens';",
        "import { button } from '@becket-ui/tokens/recipes';",
        "import { stack } from '@becket-ui/tokens/patterns';",
        "export const page = <Container><SearchIcon /><Button className={css({ color: 'link' })}>Go</Button></Container>;",
        'export const classes = [button(), stack()];',
        'export type Style = JsxStyleProps;',
        '',
      ].join('\n'),
    );
    // Type the tarballs the way consumers do: nodenext (Node, strict ESM) and bundler (Vite, Next),
    // with skipLibCheck off so the shipped declarations are checked too (MAV-121).
    for (const resolution of ['nodenext', 'bundler']) {
      writeFileSync(
        join(consumer, `tsconfig.${resolution}.json`),
        JSON.stringify({
          compilerOptions: {
            module: resolution === 'nodenext' ? 'nodenext' : 'esnext',
            moduleResolution: resolution,
            target: 'es2022',
            jsx: 'react-jsx',
            strict: true,
            skipLibCheck: false,
            noEmit: true,
          },
          files: ['index.tsx'],
        }),
      );
      // tsc's own entry through Node: the `.bin/tsc` shim is a shell script, which Windows can't spawn.
      const typecheck = spawnSync(process.execPath, [join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', `tsconfig.${resolution}.json`], { cwd: consumer, encoding: 'utf8' });
      if (typecheck.status !== 0) {
        console.error(`The packed declarations don't typecheck with moduleResolution "${resolution}":\n${(typecheck.stdout || typecheck.stderr || typecheck.error?.message || '').split('\n').slice(0, 10).join('\n')}`);
        process.exit(1);
      }
    }
    // The preset entry, as an app on Panda 2 uses it. 0.6.0 shipped a preset.d.ts naming types it
    // never imported, and the check above never imported it (MAV-156). Panda's own declarations
    // and their dependencies don't pass skipLibCheck: false, so an error in a file counts only when
    // the file is Becket's or this probe; an error that names no file (a config error) always counts.
    symlinkSync(
      realpathSync(join(root, 'packages', 'tokens', 'node_modules', '@pandacss')),
      join(modules, '@pandacss'),
    );
    writeFileSync(
      join(consumer, 'preset.ts'),
      [
        "import { defineConfig, type Preset } from '@pandacss/dev';",
        "import { becketPreset, becketPrefix } from '@becket-ui/tokens/preset';",
        'export const preset: Preset = becketPreset;',
        "export default defineConfig({ presets: ['@pandacss/preset-base', becketPreset], prefix: becketPrefix });",
        '',
      ].join('\n'),
    );
    for (const resolution of ['nodenext', 'bundler']) {
      writeFileSync(
        join(consumer, `tsconfig.preset.${resolution}.json`),
        JSON.stringify({
          compilerOptions: {
            module: resolution === 'nodenext' ? 'nodenext' : 'esnext',
            moduleResolution: resolution,
            target: 'es2022',
            strict: true,
            skipLibCheck: false,
            noEmit: true,
          },
          files: ['preset.ts'],
        }),
      );
      const typecheck = spawnSync(
        process.execPath,
        [join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', `tsconfig.preset.${resolution}.json`, '--pretty', 'false'],
        { cwd: consumer, encoding: 'utf8' },
      );
      const errors = `${typecheck.stdout}${typecheck.stderr}`
        .split('\n')
        .filter(
          (line) =>
            /error TS\d+/.test(line) &&
            (!/^\S+\(\d+,\d+\): error/.test(line) ||
              /^(preset\.ts|node_modules\/@becket-ui\/)/.test(line)),
        );
      if (errors.length > 0 || typecheck.error) {
        console.error(
          `@becket-ui/tokens/preset doesn't typecheck with moduleResolution "${resolution}":\n${(errors.join('\n') || typecheck.error?.message).split('\n').slice(0, 10).join('\n')}`,
        );
        process.exit(1);
      }
    }
    const server = spawnSync('node', [join(modules, '@becket-ui', 'mcp', 'dist', 'server.js')], {
      cwd: consumer,
      input:
        [
          { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'pack-check', version: '0' } } },
          { jsonrpc: '2.0', method: 'notifications/initialized' },
          { jsonrpc: '2.0', id: 2, method: 'tools/list' },
        ]
          .map((request) => JSON.stringify(request))
          .join('\n') + '\n',
      encoding: 'utf8',
      timeout: 10_000,
    });
    const tools = server.stdout
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .find((message) => message.id === 2)?.result?.tools;
    if (!tools?.length) {
      console.error(`@becket-ui/mcp didn't answer tools/list from its tarball:\n${(server.stderr || server.error?.message || '').slice(0, 400)}`);
      process.exit(1);
    }
    return { exportCount, toolCount: tools.length, fontFiles: fontBuilds['dist-fonts'].fonts.length };
  } finally {
    rmSync(consumer, { recursive: true, force: true });
  }
}

try {
  const tokens = packedFiles('@becket-ui/tokens');
  assertIncludes({
    files: tokens,
    needles: [
      'styled-system/recipes',
      'styled-system/css',
      'index.css',
      'dist/preset',
      'theme/index.mjs',
      'theme/index.d.ts',
      'theme/color.mjs',
      'theme/contrast.mjs',
      'theme/derive.mjs',
      'theme/tokens.generated.mjs',
      'figma/manifest.json',
      'figma/$metadata.json',
      'figma/$themes.json',
      'figma/primitives.json',
      'figma/semantic.dark.json',
      'figma/semantic.light.json',
      'figma/breakpoints.json',
      'figma/styles.json',
      'theme.example.css',
      'README.md',
      'fonts.css',
      'fonts/inter-latin-400-normal.woff2',
      'fonts/inter-latin-500-normal.woff2',
      'fonts/inter-latin-700-normal.woff2',
      'fonts/jetbrains-mono-latin-400-normal.woff2',
      'fonts/inter-OFL.txt',
      'fonts/jetbrains-mono-OFL.txt',
    ],
    label: '@becket-ui/tokens',
  });
  assertNone({
    files: tokens,
    needles: ['theme/index.test.mjs', 'theme/contrast.test.mjs', 'theme/derive.test.mjs'],
    label: '@becket-ui/tokens',
  });

  const react = packedFiles('@becket-ui/react');
  assertIncludes({
    files: react,
    needles: ['dist/index.js', 'dist/index.d.ts', 'guides/building-with-becket.md', 'README.md'],
    label: '@becket-ui/react',
  });
  assertNone({
    files: react,
    needles: ['.test.', '.stories.', '.examples.', 'compositions', 'src/components'],
    label: '@becket-ui/react',
  });

  const mcp = packedFiles('@becket-ui/mcp');
  assertIncludes({
    files: mcp,
    needles: ['dist/server.js', 'dist/data/catalog.json', 'dist/data/theme.json', 'dist/data/guidelines.md', 'dist/data/rules.json', 'dist/data/style-values.json', 'README.md'],
    label: '@becket-ui/mcp',
  });
  assertNone({ files: mcp, needles: ['src/', 'test/', 'scripts/'], label: '@becket-ui/mcp' });

  const { exportCount, toolCount, fontFiles } = assertConsumer();

  console.log('pack-check ok');
  console.log(`  tokens: ${tokens.length} files`);
  console.log(`  react:  ${react.length} files`);
  console.log(`  mcp:    ${mcp.length} files`);
  console.log(`  node import: ok (${exportCount} exports), server render ok`);
  console.log('  types: ok (nodenext, bundler), preset entry included');
  console.log(`  mcp server: ok (${toolCount} tools)`);
  console.log(`  vite: fonts.css emits ${fontFiles} font files, index.css alone none`);
} finally {
  rmSync(dest, { recursive: true, force: true });
}
