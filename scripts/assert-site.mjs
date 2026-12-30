#!/usr/bin/env node
// Reads apps/site/dist, so build first. A site built for another origin needs the same SITE_URL here,
// and one built with PUBLIC_GSC_VERIFICATION or PUBLIC_BING_VERIFICATION needs those too.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { htmlFile, twinPath } from '../apps/site/scripts/routes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'apps/site');
const dist = join(site, 'dist');
if (!existsSync(dist)) throw new Error('apps/site/dist is missing: run pnpm site:build first');

// The site's own parser, so a heading reads the same here as on its page.
const { marked } = createRequire(join(site, 'package.json'))('marked');

const problems = [];
function expect(condition, problem) {
  if (!condition) problems.push(problem);
}

function read(...path) {
  return readFileSync(join(...path), 'utf8');
}

function listFiles(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(site.length + 1));
}

// What a reader without JavaScript gets, with the entities React and marked write turned back into text.
function readText(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(
      /&(?:amp|lt|gt|quot|#x27|#39);/g,
      (entity) =>
        ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#39;': "'" })[
          entity
        ],
    )
    .replace(/\s+/g, ' ');
}

function readAttributes(html, tag) {
  return [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'g'))].map(([, attributes]) =>
    Object.fromEntries(
      [...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [
        name.toLowerCase(),
        value,
      ]),
    ),
  );
}

const siteURL = new URL(process.env.SITE_URL || 'https://becket-ui.com').origin;
const pages = [
  ...JSON.parse(read(site, 'content/pages.json')),
  // The build makes these from the catalog, and the index is where a reader finds them.
  ...Array.from(
    read(dist, twinPath('/docs/components')).matchAll(
      /^- \[(\w+)\]\((\/docs\/components\/[^)]+)\): (.+)$/gm,
    ),
    ([, name, en, summary]) => ({
      en,
      title: { en: `${name} · Becket UI docs` },
      description: { en: `${name} in Becket UI. ${summary.replace(/`|\\(?=<)/g, '')}` },
    }),
  ),
];
// A page with no `es` is in English only.
const paths = pages.flatMap(({ en, es }) => [en, es]).filter(Boolean);
const manifest = JSON.parse(read(site, 'package.json'));
const missing = [
  ...paths.flatMap((path) => [htmlFile(path), twinPath(path)]),
  ...['404.html', 'facts.json', 'llms.txt', 'llms-full.txt'],
  ...['status.json', 'sitemap.xml', 'robots.txt'],
].filter((file) => !existsSync(join(dist, file)));
// Everything below reads these files.
if (missing.length) throw new Error(`Missing from apps/site/dist: ${missing.join(', ')}`);
const facts = JSON.parse(read(dist, 'facts.json'));

for (const page of pages) {
  for (const [language, twinLanguage] of [
    ['en', 'es'],
    ['es', 'en'],
  ]) {
    if (!page[language]) continue;
    const path = page[language];
    const html = read(dist, htmlFile(path));
    const headings = [...read(dist, twinPath(path)).matchAll(/^#{1,6} (.+)$/gm)];
    expect(headings.length > 0, `${twinPath(path)}: no heading`);
    for (const [, heading] of headings) {
      expect(
        readText(html).includes(readText(marked.parseInline(heading)).trim()),
        `${path}: no "${heading}" in its HTML`,
      );
    }
    expect(html.match(/<h1\b/g)?.length === 1, `${path}: needs exactly one <h1>`);
    expect(
      html.match(/<html\b/g)?.length === 1,
      `${path}: an <html> in its text was read as a tag; write it as code`,
    );
    expect(
      html.includes(`<html lang="${language}" data-theme="dark">`),
      `${path}: <html> must say lang="${language}" and data-theme="dark"`,
    );

    // style-check keep: searched twice below, and parsing the page again for each is repeated work.
    const links = readAttributes(html, 'a');
    expect(
      links.some(({ href }) => href === twinPath(path)),
      `${path}: no "View as Markdown" link to ${twinPath(path)}`,
    );
    expect(
      links.some(
        ({ href, hreflang }) =>
          href === (page[twinLanguage] ?? '/es/docs') && hreflang === twinLanguage,
      ),
      `${path}: no link to ${page[twinLanguage] ?? '/es/docs'} in its ${twinLanguage} switch`,
    );
    expect(
      readAttributes(html, 'link')
        .filter(({ rel, type }) => rel === 'alternate' && type !== 'application/rss+xml')
        .map(({ hreflang, href }) => `${hreflang} ${href}`)
        .join() ===
        [
          `en ${siteURL}${page.en}`,
          ...(page.es ? [`es ${siteURL}${page.es}`] : []),
          `x-default ${siteURL}${page.en}`,
        ].join(),
      `${path}: hreflang must list en, x-default and, when it has a twin, es`,
    );
    expect(
      /<time dateTime="\d{4}-\d{2}-\d{2}">/i.test(html),
      `${path}: no "Last updated" date in its footer`,
    );

    // style-check keep: searched for each tag below, and parsing the page again for each is repeated work.
    const metas = readAttributes(html, 'meta');
    for (const [name, expected] of Object.entries({
      description: page.description[language],
      'og:title': page.title[language],
      'og:description': page.description[language],
      'og:url': siteURL + path,
      'og:type': page.id === 'home' ? 'website' : 'article',
      'og:locale': language === 'es' ? 'es_MX' : 'en_US',
      'og:image': `${siteURL}/social-preview.png`,
      'twitter:card': 'summary_large_image',
      'google-site-verification': process.env.PUBLIC_GSC_VERIFICATION || undefined,
      'msvalidate.01': process.env.PUBLIC_BING_VERIFICATION || undefined,
    })) {
      const found = metas
        .filter((meta) => (meta.name ?? meta.property) === name)
        .map(({ content }) => readText(content));
      expect(
        found.length === (expected ? 1 : 0) && found[0] === expected,
        `${path}: ${name} must be ${expected ? `"${expected}", once` : 'left out'}, not "${found.join('", "')}"`,
      );
    }
    const titles = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map(([, title]) =>
      readText(title),
    );
    expect(
      titles.length === 1 && titles[0] === page.title[language],
      `${path}: <title> must be "${page.title[language]}", once, not "${titles.join('", "')}"`,
    );
    expect(
      readAttributes(html, 'link')
        .filter(({ rel }) => rel === 'canonical')
        .map(({ href }) => href)
        .join() ===
        siteURL + path,
      `${path}: needs one canonical link, to ${siteURL}${path}`,
    );
    let graph = [];
    try {
      graph = [
        ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
      ].flatMap(([, json]) => JSON.parse(json)['@graph'] ?? []);
    } catch (error) {
      problems.push(`${path}: its JSON-LD doesn't parse: ${error.message}`);
    }
    expect(
      graph.map((node) => node['@type']).join() ===
        (page.id === 'home'
          ? 'Organization,SoftwareSourceCode,FAQPage'
          : 'Organization,TechArticle,BreadcrumbList'),
      `${path}: unexpected JSON-LD types: ${graph.map((node) => node['@type']).join()}`,
    );
    expect(
      page.id === 'home' ||
        graph
          .flatMap(({ itemListElement = [] }) => itemListElement.map(({ item }) => item))
          .join() ===
          [
            siteURL + pages[0][language],
            ...pages
              .filter(
                ({ en, [language]: section }) =>
                  ['/docs', '/compare'].includes(en) && path.startsWith(`${section}/`),
              )
              .map(({ [language]: section }) => siteURL + section),
            siteURL + path,
          ].join(),
      `${path}: its breadcrumbs must go from the home page to it, through /docs or /compare for a page under one`,
    );
    const dates = graph.flatMap(({ dateModified }) => dateModified ?? []);
    expect(
      dates.length === 1 && html.includes(`<time dateTime="${dates[0]}">`),
      `${path}: dateModified must be the "Last updated" date, not ${dates.join()}`,
    );
    const answers = graph.flatMap(({ mainEntity = [] }) =>
      mainEntity.map(({ name, acceptedAnswer }) => `${name} ${acceptedAnswer.text}`),
    );
    expect(
      (page.id !== 'home' || answers.length > 0) &&
        // Without spaces: readText puts one where a tag was, and the JSON-LD has none there.
        answers.join('').replace(/\s/g, '') ===
          [
            ...html.matchAll(
              /<summary\b[^>]*><h3\b[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<\/summary>([\s\S]*?)<\/details>/g,
            ),
          ]
            .map(([, question, answer]) => readText(`${question} ${answer}`))
            .join('')
            .replace(/\s/g, ''),
      `${path}: the FAQPage questions and answers must be the ones on the page`,
    );
    // Tables are named by a heading's id and the prompt is linked by its own.
    const ids = [...html.matchAll(/\sid="([^"]*)"/g)].map(([, id]) => id);
    expect(new Set(ids).size === ids.length, `${path}: two elements share an id`);
    // A guide's links to its own headings were written for the ids GitHub makes.
    for (const { href } of links) {
      expect(
        !href.startsWith('#') || ids.includes(href.slice(1)),
        `${path}: links to ${href}, which isn't on the page`,
      );
    }
    for (const name of [
      'version',
      'componentCount',
      'componentsWithoutClientJSCount',
      'componentsUsableWithoutJSCount',
    ]) {
      expect(
        html.match(/(?:Built with|Hecho con) [^<]*/)?.[0].includes(facts[name]),
        `${path}: the footer doesn't show ${name} from facts.json (${facts[name]})`,
      );
    }
  }
}

for (const field of ['title', 'description']) {
  const texts = pages.flatMap((page) => Object.values(page[field]));
  expect(
    new Set(texts).size === texts.length,
    `content/pages.json: two pages share a ${field}: ${texts.filter((text, index) => texts.indexOf(text) !== index).join(', ')}`,
  );
}

for (const [path, guide] of [
  [
    '/docs/theming',
    // Throws git's own message when the tag isn't in this clone.
    execFileSync('git', ['show', `@becket-ui/tokens@${facts.version}:docs/THEMING.md`], {
      cwd: root,
      encoding: 'utf8',
    }),
  ],
  [
    '/docs/building-with-becket',
    read(site, 'node_modules/@becket-ui/react/guides/building-with-becket.md'),
  ],
]) {
  // Links to the repo's files are the one thing the build changes, and blank lines around a heading.
  const [published, shown] = [guide, read(dist, twinPath(path))].map((text) =>
    text
      .replace(/\]\([^)]*\)/g, ']')
      .replace(/\s+/g, ' ')
      .trim(),
  );
  expect(
    published && shown.startsWith(published),
    `${twinPath(path)}: isn't the text of the ${facts.version} release`,
  );
}

for (const path of pages
  .filter(({ en }) => /^\/compare\b/.test(en))
  .flatMap(({ en, es }) => [en, es])) {
  // style-check keep: counted once, then each row is read.
  const comparisons = marked
    .lexer(read(dist, twinPath(path)))
    .flatMap(({ type, rows: cells }) => (type === 'table' ? cells : []))
    .map((cells) => cells.map(({ text }) => text).join(' | '));
  expect(comparisons.length > 0, `${path}: needs a table of facts`);
  for (const comparison of comparisons) {
    expect(
      comparison.includes('TODO(miguel): verify') || /\]\(.*\d{4}-\d{2}-\d{2}$/.test(comparison),
      `${path}: needs a source link and the day it was checked, or "TODO(miguel): verify": ${comparison}`,
    );
  }
}

const notFound = read(dist, '404.html');
for (const home of ['/', '/es/']) {
  expect(
    readAttributes(notFound, 'a').some(({ href }) => href === home),
    `404.html: no link to ${home}`,
  );
}
for (const language of ['en', 'es']) {
  expect(
    readText(notFound).includes(
      readText(
        marked.parseInline(read(site, `content/${language}/404.md`).match(/^#+ (.+)$/m)[1]),
      ).trim(),
    ),
    `404.html: no ${language} text`,
  );
}

expect(
  pages.filter(({ en }) => en.startsWith('/docs/components/')).length === facts.componentCount &&
    new Set(read(dist, htmlFile('/docs/components')).match(/href="\/docs\/components\/[^"]+"/g))
      .size === facts.componentCount,
  `/docs/components must link to ${facts.componentCount} component pages, as facts.json counts them`,
);

const sitemap = read(dist, 'sitemap.xml');
expect(!sitemap.includes('404'), 'sitemap.xml must not list the 404 page');
expect(
  // Sorted, because the index lists the component pages by group.
  [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)]
    .map(([, url]) => url)
    .toSorted()
    .join() ===
    paths
      .map((path) => siteURL + path)
      .toSorted()
      .join(),
  'sitemap.xml must list every page once, in each language it has',
);
expect(
  read(dist, 'robots.txt').includes(`Sitemap: ${siteURL}/sitemap.xml`),
  'robots.txt must name the sitemap',
);
// style-check keep: counted once, then each row is read.
const { rows } = JSON.parse(read(dist, 'status.json'));
expect(rows.length > 0, 'status.json needs its rows');
for (const { claim, state, updated, ...row } of rows) {
  // A missing, null or numeric link must fail the checks below, not crash them.
  const evidence = String(row.evidence_url);
  expect(
    claim &&
      state &&
      // A local SITE_URL is http, and so is the evidence the site itself serves.
      (evidence.startsWith(`${siteURL}/`) || evidence.startsWith('https://')) &&
      /^\d{4}-\d{2}-\d{2}$/.test(updated),
    `status.json: "${claim}" needs a state, an evidence link and a date`,
  );
  // A branch moves on; the evidence for this release is in its tag.
  expect(
    evidence.startsWith(siteURL) || evidence.includes(`@becket-ui/react@${facts.version}/`),
    `status.json: "${claim}" must link to the ${facts.version} tag, not to ${evidence}`,
  );
}
for (const name of ['version', 'componentCount']) {
  expect(read(dist, 'llms.txt').includes(facts[name]), `llms.txt: no ${name} from facts.json`);
}
// English runs near 4 bytes a token; 3 leaves room for the type declarations.
expect(
  statSync(join(dist, 'llms-full.txt')).size / 3 < 100000,
  'llms-full.txt must stay well under 100,000 tokens',
);

for (const file of listFiles(dist).filter((name) => /\.(html|md|txt)$/.test(name))) {
  const text = read(site, file);
  expect(!/\{\{\w+\}\}/.test(text), `${file}: a placeholder got out`);
  // These pages show what nobody has checked yet. The site goes live as rc1, and then none may.
  expect(
    !text.includes('TODO(miguel)') ||
      (JSON.parse(read(site, 'site.config.json')).release === 'pre-rc' &&
        /^dist\/(?:compare|guides|es\/(?:comparar|guias))\b/.test(file)),
    `${file}: a TODO(miguel) got out`,
  );
  // llms-full.txt quotes the published guide, whose rule tags are HTML comments.
  expect(file.endsWith('llms-full.txt') || !text.includes('<!--'), `${file}: holds a comment`);
  for (const [, target] of [
    ...text.matchAll(/(?:href|src)="(\/[^"#?]*)/g),
    ...text.matchAll(/\]\((\/[^)#?]*)/g),
    ...text.matchAll(new RegExp(`${siteURL}(/[^)"\\s#?]*)`, 'g')),
  ]) {
    expect(
      existsSync(join(dist, target.endsWith('/') ? htmlFile(target) : target)) ||
        existsSync(join(dist, htmlFile(target))),
      `${file}: links to ${target}, which isn't in the build`,
    );
  }
  if (!file.endsWith('.html')) continue;
  // Everything the HTML can run: files, inline scripts and on… attributes.
  const bytes = readAttributes(text, 'script').reduce(
    (total, { src }) => total + (src ? statSync(join(dist, src)).size : 0),
    // JSON-LD is text for search engines; the browser doesn't run it.
    [
      ...text.matchAll(/<script\b(?![^>]*"application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g),
    ].reduce((total, [, code]) => total + Buffer.byteLength(code), 0),
  );
  expect(!/<[^>]+\son\w+="/.test(text), `${file}: an on… attribute the footer doesn't count`);
  const figures = [...text.matchAll(/data-js-bytes="(\d+)"[^>]*>[^<]*?: ([\d.]+) KB/g)];
  expect(
    figures.length > 0 &&
      figures.every(
        ([, exact, shown]) =>
          Number(exact) === bytes && Number(shown) === Number((bytes / 1000).toPrecision(1)),
      ),
    `${file}: the footer says ${figures.map(([, exact, shown]) => `${exact} B, shown as ${shown} KB`).join(' and ') || 'nothing'}, the build has ${bytes} B`,
  );
}

const statement = read(root, 'README.md')
  .replace(/\s+/g, ' ')
  .match(/Becket UI is designed toward WCAG.*?verified\./)?.[0];
expect(statement, "README.md: the accessibility statement this check compares with isn't there");
for (const file of listFiles(join(site, 'content'))) {
  // A line break in the copy is a space on the page.
  const text = read(site, file).replace(/\s+/g, ' ');
  const count = text.match(
    /(?<!React )\b\d+ (?:(?:of|de) )?(?:[\p{L}-]+ )?(?:components?|componentes?|tools?|herramientas?)\b|\b\d+ (?:of|de) \d+\b/iu,
  );
  expect(!count, `${file}: "${count?.[0]}" is typed in; use a {{name}} from facts.json`);
  expect(!text.includes(facts.version), `${file}: use {{version}}, not ${facts.version}`);
  expect(
    !/\b(?:WCAG|ARIA|AA)\b/.test(text.replaceAll(statement, '')),
    `${file}: says more about accessibility than the README's statement`,
  );
}
const claims = spawnSync(
  process.execPath,
  [join(root, 'scripts/assert-no-wcag-claims.mjs'), 'apps/site/content'],
  { encoding: 'utf8' },
);
expect(claims.status === 0, `WCAG claims in the copy:\n${claims.stdout}${claims.stderr}`);

for (const file of [...listFiles(join(site, 'src')), ...listFiles(join(site, 'scripts'))]) {
  const text = read(site, file);
  expect(
    !/(?:\/\/|\*).*TODO\(miguel\)/.test(text),
    `${file}: TODO(miguel) belongs in content files`,
  );
  expect(
    !/\.css$/.test(file) && !/\b(?:className|style)=/.test(text),
    `${file}: style with Becket props, not CSS`,
  );
}
for (const [name, version] of Object.entries({
  ...manifest.dependencies,
  ...manifest.devDependencies,
})) {
  // A name to add here is a package to justify: the site takes no UI or CSS from anyone but Becket.
  expect(
    /^(?:@becket-ui\/(?:react|tokens|mcp)|@types\/react(?:-dom)?|@fontsource\/baloo-2|react|react-dom|esbuild|marked)$/.test(
      name,
    ),
    `package.json: ${name} isn't on the site's list of allowed packages`,
  );
  expect(
    /^\d+\.\d+\.\d+$/.test(version),
    `package.json: ${name} ${version} isn't an exact version`,
  );
  if (name.startsWith('@becket-ui/')) {
    expect(version === facts.version, `package.json: ${name} ${version}, built ${facts.version}`);
  }
}

if (problems.length) {
  console.error(
    `${problems.length} problem(s):\n${problems.map((line) => `- ${line}`).join('\n')}`,
  );
  process.exit(1);
}
console.log('site files ok; starting Chrome for axe and the copy button');

// The browser, driver and axe standard @becket-ui/react tests its own stories with.
const requireFromReact = createRequire(join(root, 'packages/react/package.json'));
const { context } = requireFromReact('esbuild');
const { Browser, computeExecutablePath, install } = requireFromReact('@puppeteer/browsers');
const { remote } = requireFromReact('webdriverio');
// The build vitest.browser.config.ts pins, in the same cache; CI uses the runner's Chrome, as there.
const chrome = {
  buildId: '156.0.8078.47',
  cacheDir: join(root, 'packages/react/.visual-browsers'),
};
if (!process.env.CI) {
  await Promise.all(
    [Browser.CHROME, Browser.CHROMEDRIVER].map((browser) => install({ browser, ...chrome })),
  );
}
// The site from its folder, and axe beside it from memory. Passed to each page through the driver
// instead, the 1.7 MB bundle takes Chrome on macOS up to half a minute a page.
const preview = await context({
  stdin: {
    contents:
      "import { assertNoAxeViolations } from '@becket-ui/a11y'; Object.assign(window, { assertNoAxeViolations });",
    resolveDir: join(root, 'packages/react'),
  },
  outfile: join(dist, 'axe.js'),
  bundle: true,
  write: false,
  format: 'iife',
});
// style-check keep: started before the pages load from it and stopped after the last one.
const { port } = await preview.serve({ servedir: dist, host: '127.0.0.1' });
let browser;
try {
  browser = await remote({
    logLevel: 'error',
    capabilities: {
      browserName: 'chrome',
      'goog:loggingPrefs': { browser: 'ALL' },
      'goog:chromeOptions': {
        args: ['--headless=new'],
        binary: process.env.CI
          ? '/usr/bin/google-chrome'
          : computeExecutablePath({ browser: Browser.CHROME, ...chrome }),
      },
      'wdio:chromedriverOptions': {
        binary: process.env.CI
          ? `${process.env.CHROMEWEBDRIVER}/chromedriver`
          : computeExecutablePath({ browser: Browser.CHROMEDRIVER, ...chrome }),
      },
    },
  });
  for (const path of [...paths, '/404.html']) {
    await browser.url(`http://127.0.0.1:${port}${path}`);
    const { loaded, shown } = await browser.execute(() => ({
      loaded: performance
        .getEntriesByType('resource')
        .filter(({ name }) => name.endsWith('.js'))
        .reduce((total, { decodedBodySize }) => total + decodedBodySize, 0),
      shown: Number(document.querySelector('footer [data-js-bytes]').dataset.jsBytes),
    }));
    expect(
      loaded === shown,
      `${path}: Chrome loaded ${loaded} B of JavaScript, the footer says ${shown}`,
    );

    if (await browser.$('[data-prompt] button').isExisting()) {
      // With the keyboard alone: Tab leaves the prompt's scrolling box and lands on the button.
      await browser.execute(() => {
        // Headless Chrome refuses the clipboard, so this keeps what the button would have put there.
        navigator.clipboard.writeText = async (text) => {
          document.body.dataset.clipboard = text;
        };
        document.querySelector('[data-prompt] pre').focus();
      });
      await browser.keys(['Tab']);
      await browser.keys(['Enter']);
      await browser.waitUntil(
        async () => (await browser.$('[data-prompt] [role="status"]').getText()) !== '',
        { timeoutMsg: `${path}: Tab and Enter on the copy button did nothing` },
      );
      expect(
        await browser.execute(
          () =>
            document.body.dataset.clipboard ===
              document.querySelector('[data-prompt] pre').textContent &&
            document.querySelector('[data-prompt] [role="status"]').textContent ===
              document.querySelector('[data-prompt]').dataset.copied,
        ),
        `${path}: the copy button didn't copy the prompt`,
      );
    }
    if (await browser.$('link[type="application/rss+xml"]').isExisting()) {
      expect(
        (await browser.execute(async () => {
          const feed = new DOMParser().parseFromString(
            await (
              await fetch(document.querySelector('link[type="application/rss+xml"]').href)
            ).text(),
            'application/xml',
          );
          // Chrome keeps what it read before a mistake in the XML, so the title alone proves nothing.
          return !feed.querySelector('parsererror') &&
            ['title', 'description', 'link'].every(
              (name) => feed.querySelector(`rss[version="2.0"] > channel > ${name}`)?.textContent,
            )
            ? feed.querySelector('channel > link').textContent
            : undefined;
        })) ===
          siteURL + path,
        `${path}: its RSS feed needs a title, a description and a link to the page`,
      );
    }
    if (path === '/') {
      // The header has one theme button for a phone and one for a wider screen, and hides the other.
      for (const width of [500, 1280]) {
        await browser.setWindowSize(width, 900);
        await browser.execute(() =>
          [...document.querySelectorAll('[data-theme-switch]')]
            .find((button) => button.checkVisibility())
            ?.focus(),
        );
        await browser.keys(['Enter']);
        await browser.waitUntil(
          () => browser.execute(() => document.documentElement.dataset.theme === 'light'),
          { timeoutMsg: `${path}: Enter on the theme button did nothing at ${width} px` },
        );
        await browser.refresh();
        expect(
          await browser.execute(
            () =>
              document.documentElement.dataset.theme === 'light' &&
              [...document.querySelectorAll('[data-theme-switch]')].every(
                ({ ariaPressed }) => ariaPressed === 'true',
              ),
          ),
          `${path}: the light theme didn't last through a reload at ${width} px`,
        );
        await browser.execute(() => localStorage.clear());
        await browser.refresh();
      }
    }
    for (const { message } of (await browser.getLogs('browser')).filter(
      ({ level }) => level === 'SEVERE',
    )) {
      problems.push(`${path}: console error: ${message}`);
    }

    await browser.execute(async () => {
      // Indirect eval runs the bundle as a script of the page.
      (0, eval)(await (await fetch('/axe.js')).text());
      // Colors caught mid-transition would be measured as they fade in.
      document.head.insertAdjacentHTML(
        'beforeend',
        '<style>*, *::before, *::after { animation: none !important; transition: none !important; }</style>',
      );
    });
    // WCAG 1.4.10: at 320 pixels only a box that scrolls on its own may be wider than the screen.
    await browser.setViewport({ width: 320, height: 640 });
    const width = await browser.execute(() => document.documentElement.scrollWidth);
    expect(width <= 320, `${path}: scrolls sideways on a 320-pixel screen (${width} pixels wide)`);
    await browser.setViewport({ width: 1024, height: 768 });
    for (const theme of ['dark', 'light']) {
      const violations = await browser.execute(async (name) => {
        document.documentElement.dataset.theme = name;
        await document.fonts.ready;
        try {
          await window.assertNoAxeViolations(document.documentElement, {
            environment: 'browser',
            // The bar stories.a11y.browser.test.tsx sets for every component.
            failOn: ['critical', 'serious'],
          });
        } catch (error) {
          return error.message;
        }
      }, theme);
      if (violations) problems.push(`${path} (${theme}): ${violations}`);
    }
  }
} finally {
  await browser?.deleteSession();
  await preview.dispose();
}

if (problems.length) {
  console.error(
    `${problems.length} problem(s):\n${problems.map((line) => `- ${line}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(`site ok: ${paths.length} pages and 404.html, axe in dark and light`);
