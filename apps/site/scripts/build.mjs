import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

import { fill, selectBlocks, selectRelease } from './content.mjs';
import { collectFacts } from './facts.mjs';
import { createMarkdown } from './markdown.mjs';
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
const values = { ...facts, ...reference, siteURL };
const pages = JSON.parse(readContent('pages.json'));

rmSync(dist, { recursive: true, force: true });
// The supplied logo files, unchanged, for the header and for the brand page to link to.
cpSync(join(site, '../docs/public/brand'), join(dist, 'brand'), { recursive: true });
// docs/BRAND.md sets display headlines in Baloo 2. Becket has no prop for a second typeface, so the
// one display line gets its own value of the token every Heading reads. In node_modules, so the
// import finds its package.
const displayCSS = join(site, 'node_modules/.cache/site/display.css');
mkdirSync(dirname(displayCSS), { recursive: true });
writeFileSync(
  displayCSS,
  `@import '@fontsource/baloo-2/latin-800.css';
[data-display] { --beckui--fonts-sans: 'Baloo 2', system-ui, sans-serif; }
`,
);
const { metafile } = await build({
  absWorkingDir: site,
  entryPoints: [
    { in: '@becket-ui/tokens/index.css', out: 'becket' },
    { in: '@becket-ui/tokens/fonts.css', out: 'fonts' },
    { in: displayCSS, out: 'display' },
    { in: './src/client.ts', out: 'client' },
  ],
  outdir: join(dist, 'assets'),
  entryNames: '[name]-[hash]',
  publicPath: '/assets',
  loader: { '.woff2': 'file', '.woff': 'file' },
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
const { renderPage, renderNotFound, renderButtonSample, ...elements } = await import(
  pathToFileURL(bundle).href
);

// A shallow clone has one commit, so every page would carry that commit's date.
if (
  execFileSync('git', ['rev-parse', '--is-shallow-repository'], {
    cwd: site,
    encoding: 'utf8',
  }).trim() === 'true'
) {
  console.warn(
    'Shallow clone: the "Last updated" dates are wrong. Fetch the full history to deploy.',
  );
}
const statusRows = selectRelease(JSON.parse(fill(readContent('status.json'), values)), release);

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
    const strings = readStrings(language, 0);
    const prompt = fill(
      selectBlocks(readContent(`${language}/prompt.txt`), release)[0].markdown,
      values,
    );
    const source = readContent(`${language}/${page.id}.md`);
    const [statusTable, homeStatusTable] = [
      statusRows,
      statusRows
        .filter(({ homePosition }) => homePosition)
        .toSorted((first, second) => first.homePosition - second.homePosition),
    ].map((rows) =>
      [
        `| ${strings.status.claim} | ${strings.status.state} | ${strings.status.updated} |`,
        '| --- | --- | --- |',
        ...rows.map(
          ({ claim, state, evidence_url: evidence, updated }) =>
            `| [${claim[language]}](${evidence}) | ${state[language]} | ${updated} |`,
        ),
      ].join('\n'),
    );
    const blocks = selectBlocks(source, release).map(({ key, markdown }) => ({
      key,
      markdown: fill(markdown, {
        ...values,
        prompt,
        statusTable,
        homeStatusTable,
        buttonHTML: renderButtonSample(),
      }),
    }));
    // The page also changes when the prompt or the status rows it shows do.
    const updated =
      execFileSync(
        'git',
        [
          ...['log', '-1', '--format=%cs', '--', `${language}/${page.id}.md`],
          ...(source.includes('{{prompt}}') ? [`${language}/prompt.txt`] : []),
          ...(/\{\{(?:homeS|s)tatusTable\}\}/.test(source) ? ['status.json'] : []),
        ],
        { cwd: join(site, 'content'), encoding: 'utf8' },
        // Not committed yet, so it changed today.
      ).trim() || new Date().toISOString().slice(0, 10);
    // A page with nothing interactive gets no script tag at all.
    const script = blocks.some(({ key }) => key === 'prompt')
      ? assets.find(({ entryPoint }) => entryPoint === 'src/client.ts')
      : undefined;
    // style-check keep: one for the whole page; inlined, a table would lose the heading of an earlier block.
    const markdownParser = createMarkdown(elements);
    write(
      htmlFile(page[language]),
      renderPage({
        language,
        title: blocks.find(({ key }) => key === 'heading').markdown.match(/^# (.+)$/m)[1],
        stylesheets,
        strings: readStrings(language, script?.bytes ?? 0),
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
        blocks: blocks.map(({ key, markdown }) => ({
          key,
          text: markdown,
          html: markdownParser.parse(markdown),
          links: [...markdown.matchAll(/^- \[(.+?)\]\((.+?)\)$/gm)].map(([, label, href]) => ({
            label,
            href,
          })),
        })),
        prompt,
        updated: {
          date: updated,
          // Noon, so no time zone moves it to the day before or after.
          label: new Date(`${updated}T12:00:00`).toLocaleDateString(
            language === 'es' ? 'es-MX' : 'en-US',
            { dateStyle: 'long' },
          ),
        },
        script: script?.href,
      }),
    );
    write(
      twinPath(page[language]),
      `${[
        ...blocks.map(({ key, markdown }) =>
          // The page's links go to #prompt, and a code block has no id of its own in Markdown.
          key === 'prompt' ? `<a id="prompt"></a>\n\n${markdown}` : markdown,
        ),
        `${strings.lastUpdated} ${updated}`,
      ].join('\n\n')}\n`,
    );
  }
}

write(
  '404.html',
  renderNotFound({
    title: readContent('en/404.md').match(/^# (.+)$/m)[1],
    stylesheets,
    versions: ['en', 'es'].map((language) => ({
      language,
      html: createMarkdown(elements).parse(readContent(`${language}/404.md`)),
      clientJS: readStrings(language, 0).clientJS,
    })),
  }),
);

for (const file of readdirSync(join(site, 'content/root'))) {
  write(
    file,
    `${selectBlocks(readContent(`root/${file}`), release)
      .map(({ markdown }) => fill(markdown, values))
      .join('\n\n')}\n`,
  );
}
write('facts.json', `${JSON.stringify(facts, null, 2)}\n`);
write(
  'status.json',
  `${JSON.stringify(
    {
      version: facts.version,
      rows: statusRows.map(({ claim, state, evidence_url, updated }) => ({
        claim: claim.en,
        state: state.en,
        evidence_url,
        updated,
      })),
    },
    null,
    2,
  )}\n`,
);
write('sitemap.xml', renderSitemap(pages, siteURL));

console.log(
  `Built ${pages.length * 2} pages for ${siteURL} (${release}) with Becket UI ${facts.version}`,
);
