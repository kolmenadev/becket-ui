import {
  closeSync,
  constants,
  fstatSync,
  openSync,
  readFileSync,
  readSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';

import type { Data } from './data';
import { formatPath, listFiles } from './review';

export type Check = { id: string; passes: boolean; message: string };

// A version comes from the app's node_modules and goes into the agent's context, so only a semver
// is echoed: a planted manifest can't pass text off as the server's own.
function formatVersion(version: string | undefined): string {
  if (version === undefined) return 'missing';
  return /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version) ? version : '<unrecognised value>';
}

// Reads the app under the working directory and changes nothing; anything outside it throws a message the agent can act on.
export function doctor({
  path = '.',
  data,
  cwd = process.cwd(),
}: {
  path?: string;
  data: Data;
  cwd?: string;
}): Check[] {
  const base = realpathSync(cwd);
  let app: string;
  try {
    app = realpathSync(resolve(base, path));
  } catch {
    throw new Error(`"${path}" does not exist under ${base}.`);
  }
  const inside = relative(base, app);
  if (inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) {
    throw new Error(
      `"${path}" is outside the working directory (${base}). doctor reads files under it only.`,
    );
  }

  // style-check keep: reads the four packages' manifests, index.html and package.json.
  // A repo can commit any of them as a symlink to /dev/zero, a FIFO or a file outside the working
  // directory, and readFileSync follows it: /dev/zero never ends and opening a FIFO blocks. So the
  // file is stat'ed before it's opened, and read only when it's a regular file of 1 MB or less whose
  // real path is under the working directory, where a workspace's hoisted node_modules and pnpm's
  // store are too. The open descriptor is checked again, in case the file changed in between. For
  // a file swapped by then, O_NONBLOCK keeps a FIFO from blocking and O_NOFOLLOW refuses a symlink
  // (Windows has neither, and | reads them as 0).
  const readSmallFile = (file: string): string | undefined => {
    try {
      const real = realpathSync(file);
      const fromBase = relative(base, real);
      if (fromBase === '..' || fromBase.startsWith(`..${sep}`) || isAbsolute(fromBase))
        return undefined;
      // style-check keep: read twice; inlined, the file would be stat'ed twice.
      const before = statSync(real);
      if (!before.isFile() || before.size > 1024 * 1024) return undefined;
      const descriptor = openSync(
        real,
        constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW,
      );
      try {
        // style-check keep: read three times; inlined, the descriptor would be stat'ed three times.
        const opened = fstatSync(descriptor);
        if (!opened.isFile() || opened.size > 1024 * 1024) return undefined;
        // style-check keep: filled by readSync, then cut to what it read.
        const bytes = Buffer.alloc(opened.size);
        return bytes.subarray(0, readSync(descriptor, bytes)).toString('utf8');
      } finally {
        closeSync(descriptor);
      }
    } catch {
      return undefined;
    }
  };

  // style-check keep: four packages are looked up. Resolved the way Node does, walking up from the app
  // (a workspace hoists packages to its root) but no further than the working directory. Only `version`
  // is read, so following a package manager's node_modules symlinks (pnpm's store) exposes nothing else.
  const installed = (name: string): string | undefined => {
    for (let folder = app; ; folder = dirname(folder)) {
      try {
        // An unreadable manifest is an empty string, which JSON.parse throws on like a missing one.
        return JSON.parse(readSmallFile(join(folder, 'node_modules', name, 'package.json')) ?? '')
          .version;
      } catch {
        // Not installed in this folder: try the parent.
      }
      if (folder === base) return undefined;
    }
  };
  // style-check keep: each is read by the install check, the version check and its message.
  const becketReact = installed('@becket-ui/react');
  // style-check keep: each is read by the install check, the version check and its message.
  const becketTokens = installed('@becket-ui/tokens');
  const checks: Check[] = [];
  if (becketReact === undefined || becketTokens === undefined) {
    checks.push({
      id: 'becket-installed',
      passes: false,
      message: `Becket UI is not installed in ${inside || 'the working directory'}. Run: pnpm add @becket-ui/react @becket-ui/tokens`,
    });
  } else {
    checks.push({ id: 'becket-installed', passes: true, message: 'Becket UI is installed.' });
    checks.push(
      becketReact === data.catalog.version && becketTokens === data.catalog.version
        ? {
            id: 'version-match',
            passes: true,
            message: `The app and this server are on ${data.catalog.version}.`,
          }
        : {
            id: 'version-match',
            passes: false,
            message: `The app has @becket-ui/react ${formatVersion(becketReact)} and @becket-ui/tokens ${formatVersion(becketTokens)}; this server describes ${data.catalog.version}. Pin @becket-ui/mcp to the app's version, or upgrade the app to ${data.catalog.version}.`,
          },
    );
    const [react, reactDOM] = [installed('react'), installed('react-dom')];
    checks.push(
      react?.startsWith('19.') && reactDOM?.startsWith('19.')
        ? { id: 'react-peer', passes: true, message: 'react and react-dom are 19.' }
        : {
            id: 'react-peer',
            passes: false,
            message: `Becket UI needs react and react-dom 19; the app has react ${formatVersion(react)} and react-dom ${formatVersion(reactDOM)}.`,
          },
    );
  }

  const found = new Set<string>();
  // An app's entry can be plain JavaScript (Create React App, Vite's vanilla templates), unlike the TSX review_usage
  // reads. That also reaches build output and vendored scripts, so their folders are skipped too.
  listFiles({
    path: app,
    found,
    extensions: ['.tsx', '.jsx', '.ts', '.js', '.mjs', '.cjs', '.css'],
    skipped: [
      'node_modules',
      'dist',
      'build',
      '.git',
      '.next',
      'coverage',
      'out',
      '.output',
      'storybook-static',
      '.vercel',
      '.turbo',
      'public',
    ],
  });
  const sources = [...found]
    // A minified or over-1 MB file is generated, not the app's setup, and one shouldn't stop every check.
    .filter((file) => !/\.min\.[cm]?js$/.test(file) && statSync(file).size <= 1024 * 1024)
    .map((file) => ({ file: relative(app, file), code: readFileSync(file, 'utf8') }));

  const imports = sources.flatMap(({ file, code }) =>
    Array.from({ length: code.split('@becket-ui/tokens/index.css').length - 1 }, () =>
      formatPath(file),
    ),
  );
  if (imports.length === 1)
    checks.push({
      id: 'css-import',
      passes: true,
      message: `${imports[0]} imports @becket-ui/tokens/index.css.`,
    });
  else
    checks.push({
      id: 'css-import',
      passes: false,
      message:
        imports.length === 0
          ? 'No file imports @becket-ui/tokens/index.css. Import it once at the app root.'
          : `@becket-ui/tokens/index.css is imported ${imports.length} times (${[...new Set(imports)].join(', ')}). Import it once.`,
    });

  // Theme CSS from set_theme holds [data-theme] selectors, so .css files don't count; a Vite app sets it in index.html.
  checks.push(
    sources.some(
      ({ file, code }) => extname(file) !== '.css' && /data-theme|dataset\.theme/.test(code),
    ) || /data-theme/.test(readSmallFile(join(app, 'index.html')) ?? '')
      ? { id: 'data-theme', passes: true, message: 'The app sets data-theme.' }
      : {
          id: 'data-theme',
          passes: false,
          message:
            'Nothing sets data-theme. Set <html data-theme="dark"> (or light) at the app root.',
        },
  );

  let manifest: {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  } = {};
  try {
    manifest = JSON.parse(readSmallFile(join(app, 'package.json')) ?? '');
  } catch {
    // No readable package.json: becket-installed already reports the missing install.
  }
  const chakra = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }).filter(
    (name) => name.startsWith('@chakra-ui/'),
  );
  checks.push(
    chakra.length === 0
      ? { id: 'no-chakra', passes: true, message: 'Chakra UI is not installed.' }
      : {
          id: 'no-chakra',
          passes: false,
          // A dependency key from the app's package.json is echoed only when it's a valid npm name.
          message: `${chakra.map((name) => (/^@chakra-ui\/[a-z0-9~-][a-z0-9._~-]{0,202}$/.test(name) ? name : '<unrecognised value>')).join(', ')} ${chakra.length === 1 ? 'is' : 'are'} installed. Becket has no provider; remove Chakra UI.`,
        },
  );
  return checks;
}
