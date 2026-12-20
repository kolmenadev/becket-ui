import type { ReactNode } from 'react';
import {
  Box,
  Button,
  Code,
  Container,
  Figure,
  Flex,
  Grid,
  GridItem,
  Heading,
  Hide,
  Image,
  Link,
  Prose,
  Separator,
  SimpleGrid,
  SkipLink,
  Stack,
  Text,
} from '@becket-ui/react';

import { InviteCard as DriftedCard } from '../content/review/src/InviteCard';
import { InviteCard } from '../content/review/src/InviteCard.fixed';
import { PromptBlock, type PromptBlockProps } from './PromptBlock';

type Language = 'en' | 'es';

type DocumentProps = {
  language: Language;
  title: string;
  stylesheets: string[];
  children: ReactNode;
};

export type PageProps = Omit<DocumentProps, 'children'> & {
  strings: {
    skipToContent: string;
    navigation: string;
    viewMarkdown: string;
    lastUpdated: string;
    clientJS: string;
    builtWith: string;
    footer: Record<'site' | 'project' | 'github' | 'npm' | 'license' | 'owner', string>;
    review: { before: string; after: string };
    prompt: PromptBlockProps['strings'];
  };
  // Home comes first: the logo is its link.
  links: { href: string; label: string; isCurrent: boolean }[];
  alternates: { hreflang: string; href: string }[];
  twin: { language: Language; label: string; href: string };
  markdownHref: string;
  blocks: {
    key: string;
    text: string;
    html: string;
    // The same HTML, cut at each <h2>; text with no <h2> above it has an empty heading.
    sections: { id: string; heading: string; body: string }[];
    links: { href: string; label: string }[];
  }[];
  prompt: string;
  // What review_usage says about the two cards under content/review.
  review: { issues: string; clean: string };
  // Each one's colors are the theme build.mjs derives from `colors`, under [data-brand].
  brands: { id: string; colors: string[] }[];
  updated: { date: string; label: string };
  script?: string;
};

export type NotFoundProps = Omit<DocumentProps, 'children' | 'language'> & {
  versions: { language: Language; html: string; clientJS: string }[];
};

function Document({ language, title, stylesheets, children }: DocumentProps) {
  return (
    <html lang={language} data-theme="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <link rel="icon" href="/brand/becket-hive-favicon.svg" />
        {stylesheets.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}

export function Page({
  strings,
  links,
  alternates,
  twin,
  markdownHref,
  blocks,
  prompt,
  review,
  brands,
  updated,
  script,
  ...document
}: PageProps) {
  // style-check keep: read five times below; only the home page has this line.
  const display = blocks.find(({ key }) => key === 'display');
  return (
    <Document {...document}>
      {/* React moves these into <head>. */}
      {alternates.map(({ hreflang, href }) => (
        <link key={hreflang} rel="alternate" hrefLang={hreflang} href={href} />
      ))}
      <SkipLink href="#main">{strings.skipToContent}</SkipLink>
      <Image src="/brand/becket-rings-flat.svg" alt="" width="100%" data-rings="" loading="eager" />
      <Container as="header" data-header="">
        <Flex direction={{ base: 'column', md: 'row' }} gap="md" justify="between">
          <Flex gap="md" justify="between" align="center">
            <Link href={links[0].href} aria-current={links[0].isCurrent ? 'page' : undefined}>
              {/* 48 pixels tall, the smallest size docs/BRAND.md allows this lockup. */}
              <Image
                src="/brand/becket-ui-lockup-on-dark.svg"
                alt="Becket UI"
                width={197}
                height={48}
                loading="eager"
              />
            </Link>
            <Hide from="md">
              <Link href={twin.href} lang={twin.language} hrefLang={twin.language}>
                {twin.label}
              </Link>
            </Hide>
          </Flex>
          <Flex
            as="nav"
            aria-label={strings.navigation}
            gap={{ base: 'md', md: 'lg' }}
            wrap="wrap"
            align="center"
          >
            {links.slice(1).map(({ href, label, isCurrent }) => (
              <Link
                key={href}
                href={href}
                variant={isCurrent ? 'default' : 'muted'}
                aria-current={isCurrent ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
            <Hide below="md">
              <Link href={twin.href} lang={twin.language} hrefLang={twin.language}>
                {twin.label}
              </Link>
            </Hide>
          </Flex>
        </Flex>
      </Container>
      <main id="main" tabIndex={-1}>
        <Box data-band="">
          <Container>
            <Stack gap="xl">
              {display && (
                // Not the <h1>, which is the sentence under it. build.mjs sets its brand typeface.
                <Heading as="p" size="6xl" data-display="">
                  {display.text}
                </Heading>
              )}
              <Grid columns={{ base: 1, lg: 12 }} gap="xl">
                <GridItem
                  colSpan={{
                    base: 'full',
                    lg: display || blocks.some(({ key }) => key === 'contract') ? 6 : 9,
                  }}
                >
                  <Stack gap="lg">
                    <Heading
                      as="h1"
                      size={display ? '2xl' : '4xl'}
                      data-display={display ? undefined : ''}
                    >
                      {document.title}
                    </Heading>
                    {blocks
                      .filter(({ key }) => key === 'lead')
                      .map(({ key, html }) => (
                        <Prose key={key} size="lg" dangerouslySetInnerHTML={{ __html: html }} />
                      ))}
                  </Stack>
                </GridItem>
                {/* On /start the prompt belongs to its first step. */}
                {blocks.some(({ key }) => key === 'prompt') &&
                  !blocks.some(({ key }) => key === 'step-paste') && (
                    <GridItem colSpan={{ base: 'full', lg: 6 }}>
                      <Stack gap="lg">
                        <PromptBlock id="prompt" text={prompt} strings={strings.prompt} />
                        {blocks
                          .filter(({ key }) => key === 'actions')
                          .map(({ key, links: actions }) => (
                            <Flex key={key} gap="md" wrap="wrap" align="center">
                              {/* The copy button above does what the link to #prompt would. */}
                              {actions
                                .filter(({ href }) => href !== '#prompt')
                                .map(({ href, label }) => (
                                  <Button key={href} as="a" href={href}>
                                    {label}
                                  </Button>
                                ))}
                            </Flex>
                          ))}
                        {blocks
                          .filter(({ key }) => key === 'license')
                          .map(({ key, text }) => (
                            <Text key={key} fontSize="sm" color="muted">
                              {text}
                            </Text>
                          ))}
                      </Stack>
                    </GridItem>
                  )}
              </Grid>
            </Stack>
          </Container>
        </Box>
        {blocks.map((block) => {
          switch (block.key) {
            case 'display':
            case 'heading':
            case 'lead':
            case 'actions':
            case 'prompt':
            case 'license':
            case 'review':
              return null;
            case 'closing':
              return (
                <Box
                  key={block.key}
                  as="section"
                  data-band=""
                  data-theme="light"
                  background="background"
                >
                  <Container>
                    <Flex gap="xl" wrap="wrap" align="center">
                      <Image src="/brand/becket-hive-color.svg" alt="" width={120} height={120} />
                      <Stack gap="lg" align="start">
                        <Heading as="p" size="4xl" data-display="">
                          {block.text.split('\n')[0]}
                        </Heading>
                        {block.links.map(({ href, label }) => (
                          <Button key={href} as="a" href={href} variant="primary">
                            {label}
                          </Button>
                        ))}
                      </Stack>
                    </Flex>
                  </Container>
                </Box>
              );
            case 'brand':
              if (!display) break;
              return block.sections.map(({ id, heading, body }) => (
                <Box key={id} as="section" data-band="">
                  <Container>
                    <Stack gap="xl">
                      <Stack gap="md">
                        <Heading id={id} size="2xl" dangerouslySetInnerHTML={{ __html: heading }} />
                        <Prose size="lg" dangerouslySetInnerHTML={{ __html: body }} />
                      </Stack>
                      <SimpleGrid columns={{ base: 1, md: 3 }} gap="xl">
                        {brands.map((brand) => (
                          <Figure
                            key={brand.id}
                            caption={
                              <Flex gap="sm" wrap="wrap">
                                {brand.colors.map((color) => (
                                  <Code key={color}>{color}</Code>
                                ))}
                              </Flex>
                            }
                          >
                            {/* A picture of the component: nothing in it can be used or focused. */}
                            <SimpleGrid
                              columns={{ base: 2, md: 1 }}
                              gap={0}
                              aria-hidden
                              inert
                              lang="en"
                            >
                              {['dark', 'light'].map((theme) => (
                                <Box
                                  key={theme}
                                  data-theme={theme}
                                  data-brand={brand.id}
                                  background="background"
                                  padding="md"
                                >
                                  <InviteCard />
                                </Box>
                              ))}
                            </SimpleGrid>
                          </Figure>
                        ))}
                      </SimpleGrid>
                    </Stack>
                  </Container>
                </Box>
              ));
          }
          return block.sections.map(({ id, heading, body }, position) => (
            <Box
              key={id || `${block.key}-${position}`}
              as="section"
              data-band={display ? '' : 'ruled'}
              // Cream bands give the long home page its rhythm; the other pages are for reading.
              {...(display &&
                ['problem', 'engineering'].includes(block.key) && {
                  'data-theme': 'light',
                  background: 'background',
                })}
            >
              <Container>
                <Stack gap="xl">
                  {!display && <Separator decorative />}
                  <Grid columns={{ base: 1, md: 12 }} gap="lg">
                    <GridItem colSpan={{ base: 'full', md: 4 }}>
                      <Heading id={id} size="2xl" dangerouslySetInnerHTML={{ __html: heading }} />
                    </GridItem>
                    <GridItem colSpan={{ base: 'full', md: 8 }}>
                      <Prose
                        size={block.key === 'problem' ? 'lg' : 'md'}
                        dangerouslySetInnerHTML={{ __html: body }}
                      />
                      {block.key === 'step-paste' && (
                        <PromptBlock id="prompt" text={prompt} strings={strings.prompt} />
                      )}
                    </GridItem>
                  </Grid>
                  {block.key === 'how' && (
                    <>
                      <Grid columns={{ base: 1, md: 12 }} gap="lg" data-review="">
                        <GridItem colSpan={{ base: 'full', md: 4 }}>
                          <Stack gap="sm">
                            <Text>{strings.review.before}</Text>
                            {/* Pictures of the component, here and below: nothing in them can be used or focused. */}
                            <Box aria-hidden inert lang="en" background="subtle" radius="md">
                              <DriftedCard />
                            </Box>
                          </Stack>
                        </GridItem>
                        <GridItem colSpan={{ base: 'full', md: 8 }} lang="en">
                          <Prose>
                            <pre>{review.issues}</pre>
                          </Prose>
                        </GridItem>
                      </Grid>
                      <Grid columns={{ base: 1, md: 12 }} gap="lg" data-review="">
                        <GridItem colSpan={{ base: 'full', md: 4 }}>
                          <Stack gap="sm">
                            <Text>{strings.review.after}</Text>
                            <Box aria-hidden inert lang="en">
                              <InviteCard />
                            </Box>
                          </Stack>
                        </GridItem>
                        <GridItem colSpan={{ base: 'full', md: 8 }} lang="en">
                          <Prose>
                            <pre>{review.clean}</pre>
                          </Prose>
                        </GridItem>
                      </Grid>
                    </>
                  )}
                </Stack>
              </Container>
            </Box>
          ));
        })}
      </main>
      <Container as="footer" data-band="">
        <Stack gap="xl">
          {!display && <Separator decorative />}
          <Grid columns={{ base: 2, md: 12 }} gap="xl">
            <GridItem colSpan={{ base: 'full', md: 6 }}>
              <Stack gap="md">
                <Image
                  src="/brand/becket-ui-lockup-on-dark.svg"
                  alt=""
                  width={197}
                  height={48}
                  loading="eager"
                />
                <Text color="muted">{strings.builtWith}</Text>
              </Stack>
            </GridItem>
            <GridItem colSpan={{ base: 1, md: 3 }}>
              <Stack as="nav" aria-labelledby="footer-site" gap="sm">
                <Text id="footer-site">
                  <strong>{strings.footer.site}</strong>
                </Text>
                {links.slice(1).map(({ href, label, isCurrent }) => (
                  <Text key={href}>
                    <Link href={href} variant="muted" aria-current={isCurrent ? 'page' : undefined}>
                      {label}
                    </Link>
                  </Text>
                ))}
              </Stack>
            </GridItem>
            <GridItem colSpan={{ base: 1, md: 3 }}>
              <Stack as="nav" aria-labelledby="footer-project" gap="sm">
                <Text id="footer-project">
                  <strong>{strings.footer.project}</strong>
                </Text>
                {[
                  ['https://github.com/kolmenadev/becket-ui', strings.footer.github],
                  ['https://www.npmjs.com/package/@becket-ui/react', strings.footer.npm],
                  [
                    'https://github.com/kolmenadev/becket-ui/blob/main/LICENSE',
                    strings.footer.license,
                  ],
                  [markdownHref, strings.viewMarkdown],
                ].map(([href, label]) => (
                  <Text key={href}>
                    <Link href={href} variant="muted">
                      {label}
                    </Link>
                  </Text>
                ))}
              </Stack>
            </GridItem>
          </Grid>
          <Flex direction={{ base: 'column', md: 'row' }} gap="sm" justify="between">
            <Stack gap="sm">
              <Text fontSize="sm" color="muted">
                {strings.footer.owner}
              </Text>
              <Text fontSize="sm" color="muted">
                {strings.clientJS}
              </Text>
            </Stack>
            <Text fontSize="sm" color="muted">
              {strings.lastUpdated} <time dateTime={updated.date}>{updated.label}</time>
            </Text>
          </Flex>
        </Stack>
      </Container>
      {script && <script type="module" src={script} />}
    </Document>
  );
}

export function NotFound({ versions, ...document }: NotFoundProps) {
  return (
    <Document {...document} language={versions[0].language}>
      <Stack gap="lg">
        <Container as="main" data-band="">
          {versions.map(({ language, html }) => (
            <Prose key={language} lang={language} dangerouslySetInnerHTML={{ __html: html }} />
          ))}
        </Container>
        <Container as="footer">
          {versions.map(({ language, clientJS }) => (
            <Text key={language} lang={language} fontSize="sm">
              {clientJS}
            </Text>
          ))}
        </Container>
      </Stack>
    </Document>
  );
}
