import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { defineBecketTheme, deriveBecketTheme } from '@becket-ui/tokens/theme';

import { fill, selectBlocks, selectRelease } from './content.mjs';
import { collectFacts } from './facts.mjs';
import { createMarkdown, slugify } from './markdown.mjs';
import {
  htmlFile,
  listAlternates,
  parseSiteURL,
  renderFeed,
  renderSitemap,
  twinPath,
} from './routes.mjs';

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
const { facts, reference, components } = await collectFacts();
const values = {
  ...facts,
  ...reference,
  siteURL,
  componentIndex: Object.entries(Object.groupBy(components, ({ group }) => group))
    .map(
      ([group, members]) =>
        `## ${group}\n\n${members
          .map(
            ({ name, summary }) =>
              `- [${name}](/docs/components/${slugify(name)}): ${summary.split('\n')[0]}`,
          )
          .join('\n')}`,
    )
    .join('\n\n'),
};
const pages = [
  ...JSON.parse(readContent('pages.json')),
  ...components.map(({ name, summary, runtime, exports, hooks, types, storyTitle }) => ({
    id: 'docs-component',
    en: `/docs/components/${slugify(name)}`,
    title: { en: `${name} · Becket UI docs` },
    // The summary's first line, as in the index, without the Markdown a search result would show.
    description: {
      en: `${name} in Becket UI. ${summary.split('\n')[0].replace(/`|\\(?=<)/g, '')}`,
    },
    values: {
      componentName: name,
      componentSummary: summary,
      componentJS: readStrings('en', 0).runtime[runtime],
      componentImport: `\`\`\`tsx\nimport { ${[...exports, ...hooks].join(', ')} } from '@becket-ui/react';\n\`\`\``,
      componentTypes: `\`\`\`ts\n${types}\n\`\`\``,
      componentStorybook: `https://kolmenadev.github.io/becket-ui/?path=/docs/${slugify(storyTitle)}--docs`,
    },
  })),
];

rmSync(dist, { recursive: true, force: true });
// The supplied logo files, unchanged, for the header and for the brand page to link to.
cpSync(join(site, '../docs/public/brand'), join(dist, 'brand'), { recursive: true });
cpSync(join(site, '../docs/public/social-preview.png'), join(dist, 'social-preview.png'));
const brands = JSON.parse(readContent('brands.json'));
// What Becket has no prop for, in Becket's own variables: a second typeface and a size that follows
// the screen for the display lines (docs/BRAND.md), block padding on a full-width band, and wrapping
// in code. In node_modules, so the import finds its package.
const siteCSS = join(site, 'node_modules/.cache/site/site.css');
mkdirSync(dirname(siteCSS), { recursive: true });
writeFileSync(
  siteCSS,
  `@import '@fontsource/baloo-2/latin-800.css';
[data-display] {
  --beckui--fonts-sans: 'Baloo 2', system-ui, sans-serif;
  font-size: clamp(2.5rem, 1rem + 8vw, var(--beckui--font-sizes-6xl));
  line-height: 1.05;
  text-wrap: balance;
}
h1[data-display], [data-band][data-theme] [data-display] {
  font-size: clamp(2rem, 1rem + 5vw, var(--beckui--font-sizes-4xl));
}
[data-header] { padding-block: var(--beckui--spacing-lg); }
[data-band] { padding-block: var(--beckui--spacing-xl); }
[data-hero] { padding-block-start: var(--beckui--spacing-sm); }
[data-band='ruled'] { padding-block-start: 0; }
/* So the prompt and its button fit the first screen of a phone. */
@media (max-width: 47.99rem) {
  [data-hero] > div > div { gap: var(--beckui--spacing-md); }
  [data-hero] h1:not([data-display]) { font-size: 1.75rem; }
  [data-hero] p:not([data-display]) { line-height: 1.5; }
  [data-header] { padding-block: var(--beckui--spacing-md); }
  /* One line across the screen, also with the longer Spanish names. */
  [data-header] nav {
    inline-size: 100%;
    justify-content: space-between;
    column-gap: var(--beckui--spacing-sm);
    font-size: var(--beckui--font-sizes-sm);
  }
  [data-hero]:has(h1[data-display]) { padding-block-start: var(--beckui--spacing-lg); }
}
@media (min-width: 48rem) {
  [data-band]:not([data-band='ruled']) { padding-block: var(--beckui--spacing-2xl); }
  [data-band][data-theme] { padding-block: var(--beckui--spacing-21); }
  [data-hero] > div > div { gap: var(--beckui--spacing-xl); }
  /* The wrapper that hides the last card on a phone; as a grid it stretches the card to the row. */
  [data-showcase] > :last-child { display: grid; }
}
/* In reach the whole way down a long guide, if the screen is tall enough to show all of it. */
@media (min-width: 48rem) and (min-height: 45rem) {
  [data-docs-nav] { position: sticky; inset-block-start: var(--beckui--spacing-lg); }
}
[data-prompt] pre { white-space: normal; }
[data-review] pre {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
[data-icon-tag] { flex: none; display: inline-flex; align-items: center; gap: var(--beckui--spacing-xs); }
/* As tall as the heading's first line, so the icon centers on it. */
[data-section-heading] > span {
  flex: none;
  inline-size: 1.75rem;
  block-size: calc(var(--beckui--font-sizes-2xl) * 1.25);
  color: var(--beckui--colors-link);
}
[data-section-heading] svg { inline-size: 100%; block-size: auto; }
/* Empty until the first copy; without this its gap shows under the button. */
[data-prompt] [role='status']:empty { margin-block-start: calc(var(--beckui--spacing-md) * -1); }
/* The cards go as wide as the column; only running text keeps the reading measure. */
:has(> [data-status]) { max-inline-size: none; }
[data-status] > li > :last-child { justify-content: space-between; }
[data-status] code { padding: 0; background: none; white-space: nowrap; }
/* As tall as a line of the text beside it, so the icon centers on the first one. */
[data-check] { display: flex; align-items: center; block-size: 1.75rem; }
[data-preview] { flex: none; overflow: hidden; border: 1px solid var(--beckui--colors-border); }
pre { scrollbar-width: thin; scrollbar-color: var(--beckui--colors-border-control) transparent; }
[data-accent] { color: var(--beckui--colors-link); }
[data-plain-list] { list-style: none; margin: 0; padding: 0; }
[data-square] { inline-size: 2.5rem; block-size: 2.5rem; padding: 0; }
[data-prompt] pre { margin: 0; padding: 0; border: 0; background: none; }
[data-prompt]:not([data-is-copied]) button > :nth-child(2), [data-is-copied] button > :first-child {
  display: none;
}
html:not([data-js]) [data-theme-switch] { display: none; }
[data-theme-switch][aria-pressed='false'] > :last-child,
[data-theme-switch][aria-pressed='true'] > :first-child,
html[data-theme='light'] img[src$='lockup-on-dark.svg'],
html[data-theme='dark'] img[src$='lockup-color.svg'] { display: none; }
/* In the light theme the page is already cream, so these bands turn to paper to keep the rhythm. */
html[data-theme='light'] [data-band][data-theme='light'] { background: var(--beckui--colors-surface); }
summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--beckui--spacing-md);
  padding-block: var(--beckui--spacing-md);
  cursor: pointer;
  list-style: none;
}
summary::-webkit-details-marker { display: none; }
summary:focus-visible { outline: 2px solid var(--beckui--colors-focus-ring); outline-offset: 2px; }
summary > :last-child { transition: rotate 0.2s ease-out; }
details { border-block-end: 1px solid var(--beckui--colors-border); }
details[open] { padding-block-end: var(--beckui--spacing-md); }
details[open] summary > :last-child { rotate: 180deg; }
::selection { background: var(--beckui--colors-primary); color: var(--beckui--colors-text-on-brand); }
::view-transition-old(root) { animation: none; }
::view-transition-new(root) { animation: light 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
@keyframes light {
  from { clip-path: circle(0 at var(--light-x) var(--light-y)); }
  to { clip-path: circle(150vmax at var(--light-x) var(--light-y)); }
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-new(root) { animation: none; }
  summary > :last-child { transition: none; }
}
td code { white-space: nowrap; }
/* Cover crops the stripes' ends. At its natural height the band is a fraction of a pixel tall on a
   phone, and Safari rounds that by drawing it narrower than the screen. */
[data-rings] { block-size: max(0.75rem, 2.2vw); }
td { vertical-align: top; }
/* A swatch sits beside its name, with an edge so Ink shows on Ink. */
td img {
  display: inline-block;
  vertical-align: middle;
  margin-inline-end: var(--beckui--spacing-sm);
  border-radius: var(--beckui--radii-sm);
  outline: 1px solid var(--beckui--colors-border-control);
}
@media (max-width: 47.99rem) {
  /* A wide header would still widen the page. */
  thead { position: absolute; clip-path: inset(50%); inline-size: 1px; overflow: hidden; }
  td code { white-space: normal; overflow-wrap: anywhere; }
  table, tbody, tr, td { display: block; }
  table { font-size: var(--beckui--font-sizes-md); }
  tr { padding-block: var(--beckui--spacing-md); }
  tbody tr:first-child { padding-block-start: 0; }
  td { padding: 0; }
  td:first-child { font-weight: 600; }
  td + td { margin-block-start: var(--beckui--spacing-xs); }
  td + td::before { content: attr(data-label) ': '; color: var(--beckui--colors-muted); }
}
${brands
  .map(({ id, colors }) =>
    // Each theme on its own previews only. The derived colors read the brand ones, so both go on the
    // element that carries data-theme.
    defineBecketTheme(deriveBecketTheme({ brand: colors }).theme)
      .replaceAll(':root, [data-theme]', `[data-brand='${id}']`)
      .replaceAll(":root, [data-theme='dark']", `[data-brand='${id}'][data-theme='dark']`)
      .replaceAll(/^\[data-theme='light'\]/gm, `[data-brand='${id}'][data-theme='light']`),
  )
  .join('\n')}`,
);
const { metafile } = await build({
  absWorkingDir: site,
  entryPoints: [
    { in: '@becket-ui/tokens/index.css', out: 'becket' },
    { in: '@becket-ui/tokens/fonts.css', out: 'fonts' },
    { in: siteCSS, out: 'site' },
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
const {
  renderPage,
  renderNotFound,
  renderButtonSample,
  renderStatusCards,
  renderTags,
  ...elements
} = await import(pathToFileURL(bundle).href);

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
// style-check keep: one file for every page, looked up once.
const script = assets.find(({ entryPoint }) => entryPoint === 'src/client.ts');

function readStrings(language, clientJSBytes) {
  return JSON.parse(
    fill(readContent(`${language}/strings.json`), {
      ...values,
      clientJSKilobytes: (clientJSBytes / 1000).toLocaleString(
        language === 'es' ? 'es-MX' : 'en-US',
        { maximumSignificantDigits: 1 },
      ),
    }),
  );
}

for (const page of pages) {
  for (const [language, twinLanguage] of [
    ['en', 'es'],
    ['es', 'en'],
  ]) {
    if (!page[language]) continue;
    if (!page.title?.[language] || !page.description?.[language]) {
      throw new Error(
        `${page[language]} needs a "title" and a "description" in "${language}": add them to "${page.id}" in content/pages.json`,
      );
    }
    const strings = readStrings(language, 0);
    const prompt = fill(
      selectBlocks(readContent(`${language}/prompt.txt`), release)[0].markdown,
      values,
    );
    const source = readContent(`${language}/${page.id}.md`);
    const [[statusTable, statusCards], [homeStatusTable, homeStatusCards]] = [
      statusRows,
      statusRows
        .filter(({ homePosition }) => homePosition)
        .toSorted((first, second) => first.homePosition - second.homePosition),
    ].map((rows) => [
      [
        `| ${strings.status.claim} | ${strings.status.state} | ${strings.status.updated} |`,
        '| --- | --- | --- |',
        ...rows.map(
          ({ claim, state, detail, evidence_url: evidence, updated }) =>
            `| [${claim[language]}](${evidence}) | ${[state[language], detail?.[language]].filter(Boolean).join(': ')} | ${updated} |`,
        ),
      ].join('\n'),
      renderStatusCards({
        checked: strings.status.updated,
        evidence: strings.status.evidence,
        rows: rows.map(({ claim, tone, state, detail, evidence_url: href, updated: date }) => ({
          claim: createMarkdown(elements).parseInline(claim[language]),
          tone,
          state: state[language],
          detail: detail?.[language],
          href,
          date,
          dateLabel: new Date(`${date}T12:00:00`).toLocaleDateString(
            language === 'es' ? 'es-MX' : 'en-US',
            { dateStyle: 'medium' },
          ),
        })),
      }),
    ]);
    const blocks = selectBlocks(source, release).map(({ key, markdown }) => ({
      key,
      markdown: fill(markdown, {
        ...values,
        ...page.values,
        prompt,
        statusTable,
        homeStatusTable,
        buttonHTML: renderButtonSample(),
      }),
      // The page shows cards and tags where its Markdown twin has a table and a line of names.
      source: fill(markdown, {
        ...values,
        ...page.values,
        ...Object.fromEntries(
          Object.entries(values)
            .filter(([name]) => name.endsWith('JSNames'))
            .map(([name, names]) => [name, renderTags(names.match(/\w+/g))]),
        ),
        prompt,
        statusTable: statusCards,
        homeStatusTable: homeStatusCards,
        buttonHTML: renderButtonSample(),
      }),
    }));
    // The page also changes when the prompt or the status rows it shows do.
    const updated =
      // An English-only page holds the pinned release's own text, so it changes when a release does.
      (!page.es && reference.releaseDate) ||
      execFileSync(
        'git',
        [
          ...['log', '-1', '--format=%cs', '--', `${language}/${page.id}.md`],
          ...(source.includes('{{prompt}}') ? [`${language}/prompt.txt`] : []),
          ...(/\{\{(?:homeS|s)tatusTable\}\}/.test(source) ? ['status.json'] : []),
        ],
        { cwd: join(site, 'content'), encoding: 'utf8' },
        // Not committed yet, so it changed today.
      ).trim() ||
      new Date().toISOString().slice(0, 10);
    // style-check keep: one for the whole page; inlined, a table would lose the heading of an earlier block.
    const markdownParser = createMarkdown(elements);
    write(
      htmlFile(page[language]),
      renderPage({
        language,
        title: page.title[language],
        description: page.description[language],
        headline: blocks.find(({ key }) => key === 'heading').markdown.match(/^# (.+)$/m)[1],
        siteURL,
        url: siteURL + page[language],
        verification: {
          google: process.env.PUBLIC_GSC_VERIFICATION,
          bing: process.env.PUBLIC_BING_VERIFICATION,
        },
        stylesheets,
        script,
        strings: readStrings(language, script.bytes),
        ...Object.fromEntries(
          Object.entries({ links: strings.nav, footerLinks: strings.footerNav }).map(
            ([name, labels]) => [
              name,
              pages
                .filter(({ id }) => labels[id])
                .map(({ id, [language]: href }) => ({
                  href,
                  label: labels[id],
                  isCurrent: id === page.id,
                })),
            ],
          ),
        ),
        docsLinks: pages
          .filter(({ id }) => strings.docsNav[id])
          .map(({ id, en, [language]: href }) => ({
            href: href ?? en,
            hrefLang: href ? undefined : 'en',
            label: strings.docsNav[id],
            isCurrent: id === page.id,
          })),
        alternates: listAlternates(page, siteURL),
        twin: {
          language: twinLanguage,
          label: `${twinLanguage.toUpperCase()}, ${readStrings(twinLanguage, 0).language}`,
          // An English-only page has no twin, so its reader gets the start of the Spanish docs.
          href: page[twinLanguage] ?? pages.find(({ id }) => id === 'docs')[twinLanguage],
        },
        markdownHref: twinPath(page[language]),
        feedHref: page.id === 'blog' ? `${page[language]}/feed.xml` : undefined,
        blocks: blocks
          .map(({ key, markdown, source: richMarkdown }) => ({
            key,
            markdown,
            html: markdownParser.parse(richMarkdown),
          }))
          // `faq-price` is its own block for the release switch, but it reads as part of `faq`.
          .reduce(
            (merged, block) =>
              block.key.startsWith(`${merged.at(-1)?.key}-`)
                ? merged.with(-1, {
                    ...merged.at(-1),
                    html: merged.at(-1).html + block.html,
                  })
                : [...merged, block],
            [],
          )
          .map(({ key, markdown, html }) => ({
            key,
            text: markdown,
            html,
            sections: html.split(/(?=<h2 )/).map((part) => {
              const [, id = '', heading = '', body = part] =
                part.match(/^<h2 id="([^"]*)">([\s\S]*?)<\/h2>([\s\S]*)$/) ?? [];
              return {
                id,
                heading,
                body,
                items: [...body.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, item]) => item),
                questions: [
                  ...body.matchAll(/<h3 id="([^"]*)">([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3 |$)/g),
                ].map(([, questionID, question, answer]) => ({ id: questionID, question, answer })),
              };
            }),
            links: [...markdown.matchAll(/^(?:- )?\[(.+?)\]\((.+?)\)$/gm)].map(
              ([, label, href]) => ({ label, href }),
            ),
          })),
        prompt,
        review: {
          issues: values.reviewIssues,
          clean: values.reviewClean,
          findings: [
            ...values.reviewIssues
              .split('advisory')[0]
              .matchAll(/^- \S*?([^/\s]+:\d+) \[([\w-]+)\] (.+?) Fix: /gm),
          ].map(([, place, rule, problem]) => ({ place, rule, problem })),
        },
        brands,
        updated: {
          date: updated,
          // Noon, so no time zone moves it to the day before or after.
          label: new Date(`${updated}T12:00:00`).toLocaleDateString(
            language === 'es' ? 'es-MX' : 'en-US',
            { dateStyle: 'long' },
          ),
        },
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
    if (page.id === 'blog') {
      write(
        `${page[language]}/feed.xml`,
        renderFeed({
          title: page.title[language],
          description: page.description[language],
          language,
          url: siteURL + page[language],
        }),
      );
    }
  }
}

write(
  '404.html',
  renderNotFound({
    title: readContent('en/404.md').match(/^# (.+)$/m)[1],
    stylesheets,
    script,
    versions: ['en', 'es'].map((language) => ({
      language,
      html: createMarkdown(elements).parse(readContent(`${language}/404.md`)),
      clientJS: readStrings(language, script.bytes).clientJS,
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
      rows: statusRows.map(({ claim, state, detail, evidence_url, updated }) => ({
        claim: claim.en,
        state: [state.en, detail?.en].filter(Boolean).join(': '),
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
  `Built ${pages.flatMap(({ en, es }) => [en, es]).filter(Boolean).length} pages for ${siteURL} (${release}) with Becket UI ${facts.version}`,
);
