import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  escapeXML,
  htmlFile,
  listAlternates,
  parseSiteURL,
  renderSitemap,
  twinPath,
} from './routes.mjs';

const pages = JSON.parse(readFileSync(new URL('../content/pages.json', import.meta.url), 'utf8'));

test('each path has its HTML file and its Markdown twin', () => {
  for (const [path, html, twin] of [
    ['/', '/index.html', '/index.md'],
    ['/es/', '/es/index.html', '/es/index.md'],
    ['/start', '/start/index.html', '/start.md'],
    ['/es/por-que', '/es/por-que/index.html', '/es/por-que.md'],
  ]) {
    assert.equal(htmlFile(path), html);
    assert.equal(twinPath(path), twin);
  }
});

test('every page has both languages, its own paths and a content file for each', () => {
  assert.equal(new Set(pages.flatMap(({ en, es }) => [en, es])).size, pages.length * 2);
  for (const { id, en, es } of pages) {
    assert.ok(en.startsWith('/') && !en.startsWith('/es/'), `${id}: ${en}`);
    assert.ok(es.startsWith('/es/'), `${id}: ${es}`);
    for (const language of ['en', 'es']) {
      assert.ok(existsSync(new URL(`../content/${language}/${id}.md`, import.meta.url)), id);
    }
  }
});

test('both pages of a pair list the same alternates, with English as x-default', () => {
  assert.deepEqual(listAlternates({ en: '/why', es: '/es/por-que' }, 'https://example.com'), [
    { hreflang: 'en', href: 'https://example.com/why' },
    { hreflang: 'es', href: 'https://example.com/es/por-que' },
    { hreflang: 'x-default', href: 'https://example.com/why' },
  ]);
});

test('the sitemap lists both languages and escapes its URLs', () => {
  const sitemap = renderSitemap([{ en: '/a&b', es: '/es/<c>' }], 'https://example.com');
  assert.deepEqual(
    [...sitemap.matchAll(/<loc>(.*)<\/loc>/g)].map(([, url]) => url),
    ['https://example.com/a&amp;b', 'https://example.com/es/&lt;c&gt;'],
  );
  assert.equal(sitemap.match(/href="https:\/\/example\.com\/a&amp;b"/g).length, 4);
  assert.equal(escapeXML(`&<>"'`), '&amp;&lt;&gt;&quot;&apos;');
});

test('SITE_URL is an origin, with or without its last slash', () => {
  assert.equal(parseSiteURL('https://becket-ui.com/'), 'https://becket-ui.com');
  assert.equal(parseSiteURL('http://localhost:3003'), 'http://localhost:3003');
  for (const value of ['https://example.com/docs', 'https://example.com?a=1', 'ftp://a.com', 'x']) {
    assert.throws(() => parseSiteURL(value), value);
  }
});
