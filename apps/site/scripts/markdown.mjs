import { Marked } from 'marked';

export function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// One per page: a table takes its name from the heading above it, which may sit in an earlier block.
// `elements` are Becket components. Prose skips what is inside one, so a link in a Becket table would
// have no style of its own unless it were one too.
export function createMarkdown({ renderTable, renderLink, renderCode }) {
  // style-check keep: set by each heading, read by the next table.
  let headingID;
  return new Marked({
    renderer: {
      heading({ tokens, depth, text }) {
        headingID = slugify(text);
        return `<h${depth} id="${headingID}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      code({ text }) {
        // A long line scrolls inside the box, so the keyboard must be able to reach it.
        return `<pre tabindex="0"><code>${text
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;')}</code></pre>\n`;
      },
      checkbox() {
        // A box with no name that can't be ticked helps nobody, so a checklist is a plain list here.
        return '';
      },
      codespan({ text }) {
        return renderCode(text);
      },
      link({ href, tokens }) {
        return renderLink({ href, html: this.parser.parseInline(tokens) });
      },
      table({ header, rows }) {
        return renderTable({
          labelledBy: headingID,
          header: header.map(({ tokens }) => this.parser.parseInline(tokens)),
          rows: rows.map((cells) =>
            cells.map(({ text, tokens }) =>
              // With hyphens that don't break, or a narrow column splits the date over two lines.
              /^\d{4}-\d{2}-\d{2}$/.test(text)
                ? `<time datetime="${text}">${text.replaceAll('-', '\u2011')}</time>`
                : this.parser.parseInline(tokens),
            ),
          ),
        });
      },
    },
  });
}
