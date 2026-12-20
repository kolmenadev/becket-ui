import { renderToStaticMarkup } from 'react-dom/server';
import {
  Button,
  Code,
  Link,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@becket-ui/react';

import { NotFound, Page, type NotFoundProps, type PageProps } from './Page';

export function renderPage(props: PageProps) {
  return `<!doctype html>${renderToStaticMarkup(<Page {...props} />)}`;
}

export function renderNotFound(props: NotFoundProps) {
  return `<!doctype html>${renderToStaticMarkup(<NotFound {...props} />)}`;
}

// What /why shows as the HTML a browser receives, from the component itself.
export function renderButtonSample() {
  return renderToStaticMarkup(<Button variant="primary">Save</Button>);
}

export function renderLink({ href, html }: { href: string; html: string }) {
  return renderToStaticMarkup(<Link href={href} dangerouslySetInnerHTML={{ __html: html }} />);
}

export function renderCode(text: string) {
  return renderToStaticMarkup(<Code>{text}</Code>);
}

export function renderTable({
  labelledBy,
  header,
  rows,
}: {
  labelledBy: string;
  header: string[];
  rows: string[][];
}) {
  return renderToStaticMarkup(
    <TableContainer aria-labelledby={labelledBy}>
      {/* The roles are explicit because build.mjs stacks the rows on a phone, and CSS that changes a
          table's display takes its built-in ones away. */}
      <Table role="table">
        <Thead role="rowgroup">
          <Tr role="row">
            {header.map((html) => (
              <Th
                key={html}
                role="columnheader"
                scope="col"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ))}
          </Tr>
        </Thead>
        <Tbody role="rowgroup">
          {rows.map((cells) => (
            <Tr key={cells[0]} role="row">
              {cells.map((html, column) => (
                <Td
                  key={header[column]}
                  role="cell"
                  data-label={header[column].replace(/<[^>]+>/g, '')}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ))}
            </Tr>
          ))}
        </Tbody>
      </Table>
    </TableContainer>,
  );
}
