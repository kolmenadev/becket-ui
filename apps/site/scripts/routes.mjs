// A folder with an index.html is the one layout every static host serves without configuration.
export function htmlFile(path) {
  return `${path.replace(/\/?$/, '/')}index.html`;
}

// `/start` has its twin at `/start.md`. A path that ends in a slash has no name to extend, so `/` and
// `/es/` have theirs at `/index.md` and `/es/index.md`.
export function twinPath(path) {
  return path.endsWith('/') ? `${path}index.md` : `${path}.md`;
}

// The same list on both pages of a pair: hreflang only counts when the two point at each other. A page
// with no `es` is in English only.
export function listAlternates(page, siteURL) {
  return [
    { hreflang: 'en', href: siteURL + page.en },
    ...(page.es ? [{ hreflang: 'es', href: siteURL + page.es }] : []),
    { hreflang: 'x-default', href: siteURL + page.en },
  ];
}

// Every asset and link is root-relative, so a site under a subfolder would build and then not load.
export function parseSiteURL(value) {
  const url = new URL(value);
  if (!/^https?:$/.test(url.protocol) || value.replace(/\/$/, '') !== url.origin) {
    throw new Error(`SITE_URL must be an origin such as https://becket-ui.com, not ${value}`);
  }
  return url.origin;
}

export function escapeXML(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function renderSitemap(pages, siteURL) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages
  .flatMap((page) =>
    [page.en, page.es].filter(Boolean).map(
      (path) => `  <url>
    <loc>${escapeXML(siteURL + path)}</loc>
${listAlternates(page, siteURL)
  .map(
    ({ hreflang, href }) =>
      `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXML(href)}"/>`,
  )
  .join('\n')}
  </url>`,
    ),
  )
  .join('\n')}
</urlset>
`;
}
