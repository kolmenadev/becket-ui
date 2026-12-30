import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createMarkdown, slugify } from './markdown.mjs';

const elements = {
  renderTable: (table) => JSON.stringify(table),
  renderLink: ({ href, html }) => `[${html}](${href})`,
  renderCode: (text) => `\`${text}\``,
};

test('a heading gets an id a URL can carry, in Spanish too', () => {
  assert.equal(slugify('¿Con qué agentes funciona?'), 'con-que-agentes-funciona');
  assert.equal(slugify('1. Paste this into your agent'), '1-paste-this-into-your-agent');
  assert.equal(createMarkdown(elements).parse('## MCP'), '<h2 id="mcp">MCP</h2>\n');
});

test('a table is named by the last heading, even from an earlier block', () => {
  const markdown = createMarkdown(elements);
  markdown.parse('## Claims');
  assert.deepEqual(
    JSON.parse(markdown.parse('| A | B |\n| --- | --- |\n| [x](/y) | `z` |\n| w | 2026-12-19 |')),
    {
      labelledBy: 'claims',
      header: ['A', 'B'],
      rows: [
        ['[x](/y)', '`z`'],
        ['w', '<time datetime="2026-12-19">2026\u201112\u201119</time>'],
      ],
    },
  );
});

test('a checklist reads as a list, with no box to tick', () => {
  assert.equal(
    createMarkdown(elements).parse('- [ ] Every control has a name.'),
    '<ul>\n<li>Every control has a name.</li>\n</ul>\n',
  );
});

test('code is shown as written and can be reached with the keyboard', () => {
  assert.equal(
    createMarkdown(elements).parse('```html\n<html data-theme="dark">\n```'),
    '<pre tabindex="0"><code>&lt;html data-theme="dark"&gt;</code></pre>\n',
  );
});
