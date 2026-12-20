import { renderToStaticMarkup } from 'react-dom/server';
import {
  Button,
  Card,
  CardBody,
  CheckIcon,
  Code,
  Flex,
  Heading,
  InfoIcon,
  Link,
  ListItem,
  SimpleGrid,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Tag,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  WarningIcon,
} from '@becket-ui/react';

import { NotFound, Page, type NotFoundProps, type PageProps } from './Page';
import { SiteIcon } from './icons';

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

export function renderTags(names: string[]) {
  return renderToStaticMarkup(
    <Flex as="ul" gap="sm" wrap="wrap" data-plain-list="">
      {names.map((name) => (
        <ListItem key={name}>
          <Tag>{name}</Tag>
        </ListItem>
      ))}
    </Flex>,
  );
}

export function renderStatusCards({
  checked,
  evidence,
  rows,
}: {
  checked: string;
  evidence: string;
  rows: {
    claim: string;
    tone: 'success' | 'info' | 'warning' | 'neutral';
    state: string;
    detail?: string;
    href: string;
    date: string;
    dateLabel: string;
  }[];
}) {
  return renderToStaticMarkup(
    <SimpleGrid as="ul" columns={{ base: 1, md: 2 }} gap="md" data-plain-list="" data-status="">
      {rows.map(({ claim, tone, state, detail, href, date, dateLabel }) => (
        <Card key={claim} as="li" size="lg" fullWidth>
          <CardBody>
            <Stack gap="sm">
              <Flex gap="md" justify="between" align="start">
                <Heading as="h3" size="md" dangerouslySetInnerHTML={{ __html: claim }} />
                <Tag variant={tone} size="sm" data-icon-tag="">
                  {
                    {
                      success: <CheckIcon size="sm" />,
                      info: <InfoIcon size="sm" />,
                      warning: <WarningIcon size="sm" />,
                      neutral: <SiteIcon name="clock" size="sm" />,
                    }[tone]
                  }
                  {state}
                </Tag>
              </Flex>
              {detail && <Text color="muted" dangerouslySetInnerHTML={{ __html: detail }} />}
            </Stack>
          </CardBody>
          <Flex gap="md" justify="between" align="center">
            <Text fontSize="sm" color="muted">
              {checked} <time dateTime={date}>{dateLabel}</time>
            </Text>
            <Text fontSize="sm">
              <Link href={href} aria-label={`${evidence}: ${claim.replace(/<[^>]+>/g, '')}`}>
                {evidence}
              </Link>
            </Text>
          </Flex>
        </Card>
      ))}
    </SimpleGrid>,
  );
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
