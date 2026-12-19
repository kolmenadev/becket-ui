import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { marked } from 'marked';

import { fill, selectBlocks, selectRelease } from './content.mjs';
import { collectFacts } from './facts.mjs';
import { htmlFile, listAlternates, parseSiteURL, renderSitemap, twinPath } from './routes.mjs';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(site, 'dist');

function readContent(file) {
  return readFileSync(join(site, 'content', file), 'utf8');
}

function write(path, text) {
  mkdirSync(dirname(join(dist, path)), { recursive: true });
  writeFileSync(join(dist, path), text);
}

const { release } = JSON.parse(readFileSync(join(site, 'site.config.json'), 'utf8'));
if (!['pre-rc', 'rc1'].includes(release)) {
  throw new Error(`site.config.json: release must be "pre-rc" or "rc1", not "${release}"`);
}
const siteURL = parseSiteURL(process.env.SITE_URL || 'https://becket-ui.com');
const { facts, reference } = await collectFacts();
const values = { ...facts, siteURL };
const pages = JSON.parse(readContent('pages.json'));

rmSync(dist, { recursive: true, force: true });
const { metafile } = await build({
  absWorkingDir: site,
  entryPoints: [
    { in: '@becket-ui/tokens/index.css', out: 'becket' },
    { in: '@becket-ui/tokens/fonts.css', out: 'fonts' },
    { in: './src/client.tsx', out: 'client' },
  ],
  outdir: join(dist, 'assets'),
  entryNames: '[name]-[hash]',
  publicPath: '/assets',
  loader: { '.woff2': 'file' },
  bundle: true,
  minify: true,
  format: 'esm',
  metafile: true,
});
const assets = Object.entries(metafile.outputs).map(([file, { bytes, entryPoint }]) => ({
  href: file.replace(/^dist/, ''),
  bytes,
  entryPoint,
}));
const stylesheets = assets.filter(({ href }) => href.endsWith('.css')).map(({ href }) => href);

// In node_modules, so the bundle finds react and @becket-ui/react when it is imported below.
const bundle = join(site, 'node_modules/.cache/site/render.mjs');
await build({
  absWorkingDir: site,
  entryPoints: ['./src/render.tsx'],
  outfile: bundle,
  bundle: true,
  packages: 'external',
  platform: 'node',
  format: 'esm',
});
// As a URL, because Windows reads the C: of a path as a URL scheme.
const { renderPage, renderNotFound } = await import(pathToFileURL(bundle).href);

function readStrings(language, clientJSBytes) {
  return JSON.parse(
    fill(readContent(`${language}/strings.json`), {
      ...values,
      clientJSBytes: clientJSBytes.toLocaleString(language === 'es' ? 'es-MX' : 'en-US'),
    }),
  );
}

for (const page of pages) {
  for (const [language, twinLanguage] of [
    ['en', 'es'],
    ['es', 'en'],
  ]) {
    const prompt = selectBlocks(readContent(`${language}/prompt.txt`), release)[0].markdown;
    const blocks = selectBlocks(readContent(`${language}/${page.id}.md`), release).map(
      ({ key, markdown }) => ({ key, markdown: fill(markdown, { ...values, prompt }) }),
    );
    // A page with nothing interactive gets no script tag at all.
    const script = blocks.some(({ key }) => key === 'prompt')
      ? assets.find(({ entryPoint }) => entryPoint === 'src/client.tsx')
      : undefined;
    const strings = readStrings(language, script?.bytes ?? 0);
    write(
      htmlFile(page[language]),
      renderPage({
        language,
        title: blocks[0].markdown.match(/^# (.+)$/m)[1],
        stylesheets,
        strings,
        links: pages.map(({ id, [language]: href }) => ({
          href,
          label: strings.nav[id],
          isCurrent: id === page.id,
        })),
        alternates: listAlternates(page, siteURL),
        twin: {
          language: twinLanguage,
          label: readStrings(twinLanguage, 0).language,
          href: page[twinLanguage],
        },
        markdownHref: twinPath(page[language]),
        blocks: blocks.map(({ key, markdown }) => ({ key, html: marked.parse(markdown) })),
        prompt,
        script: script?.href,
      }),
    );
    write(twinPath(page[language]), `${blocks.map(({ markdown }) => markdown).join('\n\n')}\n`);
  }
}

write(
  '404.html',
  renderNotFound({
    title: readContent('en/404.md').match(/^# (.+)$/m)[1],
    stylesheets,
    versions: ['en', 'es'].map((language) => ({
      language,
      html: marked.parse(readContent(`${language}/404.md`)),
      clientJS: readStrings(language, 0).clientJS,
    })),
  }),
);

for (const file of readdirSync(join(site, 'content/root'))) {
  write(
    file,
    `${selectBlocks(readContent(`root/${file}`), release)
      .map(({ markdown }) => fill(markdown, { ...values, ...reference }))
      .join('\n\n')}\n`,
  );
}
write('facts.json', `${JSON.stringify(facts, null, 2)}\n`);
write(
  'status.json',
  `${JSON.stringify(
    {
      version: facts.version,
      rows: selectRelease(JSON.parse(readContent('status.json')), release),
    },
    null,
    2,
  )}\n`,
);
write('sitemap.xml', renderSitemap(pages, siteURL));

console.log(
  `Built ${pages.length * 2} pages for ${siteURL} (${release}) with Becket UI ${facts.version}`,
);
