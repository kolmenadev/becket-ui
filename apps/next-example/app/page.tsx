import NextLink from 'next/link';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Code,
  Heading,
  Pagination,
  Prose,
  Stack,
  Text,
  TextField,
  Tooltip,
} from '@becket-ui/react';
import { ClientIsland } from './client-island';

// `?page=` picks the current page, so this route renders on each request rather than at build
// time. The HTML is still complete and styled before any client JS runs.
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  // Named for its four uses below: the three range checks and the page itself.
  const requested = Number((await searchParams).page);
  return (
    // style-check keep: the example page needs a 2rem inset and a 40rem measure; Stack has no padding or max-width prop, and changing the values would change the rendered page.
    <Stack gap="md" align="start" style={{ padding: '2rem', maxWidth: '40rem' }}>
      <Heading as="h1" size="2xl">
        Becket UI Next example
      </Heading>
      <Text>
        Server Component, rendered per request: Button, Stack, Heading, Card, Field, Pagination,
        Prose. Packed tarballs, no <Code>panda.config</Code>. Brand primary is a CSS-variable
        override after <Code>index.css</Code>.
      </Text>
      <Button type="button" variant="primary">
        Server button
      </Button>
      <Button type="button" variant="primary" withGradient>
        Server gradient
      </Button>
      <TextField
        label="Brand field"
        // style-check keep: copy naming the 16rem that layout.tsx sets as sizes.field, not a style; changing it would change the rendered page.
        placeholder="sizes.field → 16rem"
      />
      <Card>
        <CardHeader>
          <CardTitle>Server card</CardTitle>
        </CardHeader>
        <CardBody>
          <Text>This copy is rendered on the server. Disable JavaScript: it stays styled.</Text>
        </CardBody>
      </Card>
      {/* A function prop and Next's router link from a Server Component: no client JS of its own.
          A missing or invalid `?page=` falls back to the first page. */}
      <Pagination
        page={Number.isInteger(requested) && requested >= 1 && requested <= 8 ? requested : 1}
        pageCount={8}
        href={(page) => `/?page=${page}`}
        linkAs={NextLink}
      />
      {/* What a Markdown renderer hands over: an HTML string, styled only by the packed
          index.css, with no Panda in this app (MAV-112). */}
      <Prose
        as="article"
        dangerouslySetInnerHTML={{
          __html:
            '<h2>From Markdown</h2><p>Plain HTML, styled by Prose.</p><ul><li>No provider</li><li>One CSS import</li></ul>',
        }}
      />
      <Tooltip content="Client leaf imported from a Server Component">
        <Button type="button" variant="outline">
          Tooltip target
        </Button>
      </Tooltip>
      <ClientIsland />
    </Stack>
  );
}
