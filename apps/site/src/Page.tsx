import type { ComponentProps, ReactNode } from 'react';
import {
  Box,
  Button,
  CheckIcon,
  ChevronDownIcon,
  Code,
  Container,
  CopyIcon,
  Figure,
  Flex,
  Grid,
  GridItem,
  Heading,
  Hide,
  Image,
  InfoIcon,
  Link,
  LinkIcon,
  MoonIcon,
  Prose,
  SearchIcon,
  Separator,
  SimpleGrid,
  SkipLink,
  Stack,
  SunIcon,
  Tag,
  Text,
  WarningIcon,
} from '@becket-ui/react';

import { InviteCard as DriftedCard } from '../content/review/src/InviteCard';
import { InviteCard } from '../content/review/src/InviteCard.fixed';
import { SiteIcon } from './icons';
import { PromptBlock, type PromptBlockProps } from './PromptBlock';
import { Showcase } from './Showcase';

type Language = 'en' | 'es';

// By block, then by heading inside it, because the headings' own ids change with the language.
// style-check keep: inlined, every section would build the whole table again.
const sectionIcons: Record<string, ReactNode[]> = {
  'step-paste': [<CopyIcon />],
  steps: [<CheckIcon />, <LinkIcon />, <SiteIcon name="drop" />, <WarningIcon />, <InfoIcon />],
  contract: [
    <InfoIcon />,
    <SiteIcon name="package" />,
    <LinkIcon />,
    <SiteIcon name="blocks" />,
    <SiteIcon name="book" />,
    <CheckIcon />,
    <SiteIcon name="document" />,
    <SiteIcon name="clock" />,
    <SearchIcon />,
  ],
  'compiled-css': [<SiteIcon name="code" />],
  'no-provider': [<SunIcon />],
  'native-elements': [<SiteIcon name="blocks" />],
  'client-javascript': [<SiteIcon name="terminal" />],
  theming: [<SiteIcon name="drop" />],
  'not-for': [<InfoIcon />],
  claims: [<CheckIcon />],
  'open-findings': [<SearchIcon />],
  name: [<SiteIcon name="book" />],
  files: [<SiteIcon name="document" />],
  colors: [<SiteIcon name="drop" />],
};

type DocumentProps = {
  language: Language;
  title: string;
  stylesheets: string[];
  script: { href: string; bytes: number };
  children: ReactNode;
};

export type PageProps = Omit<DocumentProps, 'children'> & {
  description: string;
  headline: string;
  siteURL: string;
  url: string;
  verification: Record<'google' | 'bing', string | undefined>;
  strings: {
    skipToContent: string;
    navigation: string;
    docsNavigation: string;
    onThisPage: string;
    viewMarkdown: string;
    lastUpdated: string;
    clientJS: string;
    builtWith: string;
    footer: Record<'site' | 'more' | 'project' | 'github' | 'npm' | 'license' | 'owner', string>;
    theme: string;
    showcase: string;
    review: Record<'before' | 'after' | 'issues' | 'clean' | 'output', string>;
    prompt: PromptBlockProps['strings'];
  };
  // Home comes first: the logo is its link.
  links: { href: string; label: string; isCurrent: boolean }[];
  footerLinks: PageProps['links'];
  docsLinks: { href: string; hrefLang?: Language; label: string; isCurrent: boolean }[];
  alternates: { hreflang: string; href: string }[];
  twin: { language: Language; label: string; href: string };
  markdownHref: string;
  feedHref?: string;
  blocks: {
    key: string;
    text: string;
    html: string;
    // The same HTML, cut at each <h2>; text with no <h2> above it has an empty heading.
    sections: {
      id: string;
      heading: string;
      body: string;
      items: string[];
      questions: { id: string; question: string; answer: string }[];
    }[];
    links: { href: string; label: string }[];
  }[];
  prompt: string;
  // What review_usage says about the two cards under content/review.
  review: {
    issues: string;
    clean: string;
    findings: { place: string; rule: string; problem: string }[];
  };
  // Each one's colors are the theme build.mjs derives from `colors`, under [data-brand].
  brands: { id: string; colors: string[] }[];
  updated: { date: string; label: string };
};

export type NotFoundProps = Omit<DocumentProps, 'children' | 'language'> & {
  versions: { language: Language; html: string; clientJS: string }[];
};

function Document({ language, title, stylesheets, script, children }: DocumentProps) {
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
        {/* Not deferred: it sets the reader's theme before the first paint. */}
        <script src={script.href} />
      </head>
      <body>{children}</body>
    </html>
  );
}

function FooterLink({ icon, ...props }: ComponentProps<typeof Link> & { icon: ReactNode }) {
  return (
    <Flex gap="sm" align="center">
      {icon}
      <Link variant="muted" {...props} />
    </Flex>
  );
}

export function Page({
  description,
  headline,
  siteURL,
  url,
  verification,
  strings,
  links,
  footerLinks,
  docsLinks,
  alternates,
  twin,
  markdownHref,
  feedHref,
  blocks,
  prompt,
  review,
  brands,
  updated,
  ...document
}: PageProps) {
  // style-check keep: read all through the page; only the home page has this line.
  const display = blocks.find(({ key }) => key === 'display');
  const kolmena = { '@id': `${siteURL}/#kolmena` };
  // style-check keep: beside the logo on a phone and after the links on a wider screen, where the Tab
  // order must follow what the reader sees.
  const controls = (
    <Flex gap="xs" align="center">
      <Button
        as="a"
        href={twin.href}
        lang={twin.language}
        hrefLang={twin.language}
        aria-label={twin.label}
        variant="neutral"
        data-square=""
      >
        {twin.language.toUpperCase()}
      </Button>
      <Button
        type="button"
        variant="neutral"
        aria-label={strings.theme}
        aria-pressed={false}
        data-theme-switch=""
        data-square=""
      >
        <SunIcon />
        <MoonIcon />
      </Button>
    </Flex>
  );
  return (
    <Document {...document}>
      {/* React moves the <meta> and <link> tags into <head>. */}
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={document.title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content={display ? 'website' : 'article'} />
      <meta property="og:locale" content={document.language === 'es' ? 'es_MX' : 'en_US'} />
      <meta property="og:image" content={`${siteURL}/social-preview.png`} />
      <meta name="twitter:card" content="summary_large_image" />
      {verification.google && (
        <meta name="google-site-verification" content={verification.google} />
      )}
      {verification.bing && <meta name="msvalidate.01" content={verification.bing} />}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Organization',
                ...kolmena,
                name: 'Kolmena',
                url: 'https://kolmena.dev',
              },
              ...(display
                ? [
                    {
                      '@type': 'SoftwareSourceCode',
                      name: 'Becket UI',
                      description,
                      url,
                      codeRepository: 'https://github.com/kolmenadev/becket-ui',
                      programmingLanguage: 'TypeScript',
                      license: 'https://github.com/kolmenadev/becket-ui/blob/main/LICENSE',
                      author: kolmena,
                      publisher: kolmena,
                    },
                    {
                      '@type': 'FAQPage',
                      name: document.title,
                      url,
                      inLanguage: document.language,
                      dateModified: updated.date,
                      // From the answers the page shows, so the two can't say different things.
                      mainEntity: blocks
                        .filter(({ key }) => key === 'faq')
                        .flatMap(({ sections }) => sections.flatMap(({ questions }) => questions))
                        .map((entry) => {
                          const [question, answer] = [entry.question, entry.answer].map((html) =>
                            html
                              .replace(/<[^>]+>/g, '')
                              // The entities marked and React write; in JSON they would show as typed.
                              // &amp; goes last, so an escaped "&amp;lt;" becomes "&lt;" and not "<".
                              .replaceAll('&lt;', '<')
                              .replaceAll('&gt;', '>')
                              .replaceAll('&quot;', '"')
                              .replace(/&#(?:x27|39);/g, "'")
                              .replaceAll('&amp;', '&')
                              .replace(/\s+/g, ' ')
                              .trim(),
                          );
                          return {
                            '@type': 'Question',
                            name: question,
                            acceptedAnswer: { '@type': 'Answer', text: answer },
                          };
                        }),
                    },
                  ]
                : [
                    {
                      '@type': 'TechArticle',
                      headline,
                      description,
                      url,
                      image: `${siteURL}/social-preview.png`,
                      inLanguage: document.language,
                      dateModified: updated.date,
                      author: kolmena,
                      publisher: kolmena,
                    },
                    {
                      '@type': 'BreadcrumbList',
                      itemListElement: [
                        links[0],
                        // The section the page is in, if any: its path starts with that link's.
                        ...[...links.slice(1), ...footerLinks].filter(({ href }) =>
                          url.startsWith(`${siteURL}${href}/`),
                        ),
                        { label: headline, href: url.slice(siteURL.length) },
                      ].map(({ label, href }, index) => ({
                        '@type': 'ListItem',
                        position: index + 1,
                        name: label,
                        item: siteURL + href,
                      })),
                    },
                  ]),
            ],
            // A "</script>" in the text would end the element.
          }).replaceAll('<', '\\u003c'),
        }}
      />
      {alternates.map(({ hreflang, href }) => (
        <link key={hreflang} rel="alternate" hrefLang={hreflang} href={href} />
      ))}
      {feedHref && (
        <link rel="alternate" type="application/rss+xml" title={document.title} href={feedHref} />
      )}
      <SkipLink href="#main">{strings.skipToContent}</SkipLink>
      <Image src="/brand/becket-rings-flat.svg" alt="" width="100%" data-rings="" loading="eager" />
      <Container padding="lg" as="header" data-header="">
        <Flex direction={{ base: 'column', md: 'row' }} gap="md" justify="between">
          <Flex gap="sm" justify="between" align="center">
            <Link href={links[0].href} aria-current={links[0].isCurrent ? 'page' : undefined}>
              {/* 48 pixels tall, the smallest size docs/BRAND.md allows this lockup. build.mjs hides
                  the one drawn for the other theme. */}
              <Image
                src="/brand/becket-ui-lockup-on-dark.svg"
                alt="Becket UI"
                width={197}
                height={48}
                loading="eager"
              />
              <Image
                src="/brand/becket-ui-lockup-color.svg"
                alt="Becket UI"
                width={197}
                height={48}
              />
            </Link>
            <Hide from="md">{controls}</Hide>
          </Flex>
          <Flex gap="lg" align="center">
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
            </Flex>
            <Hide below="md">{controls}</Hide>
          </Flex>
        </Flex>
      </Container>
      <main id="main" tabIndex={-1}>
        <Box data-band="" data-hero="">
          <Container padding="lg">
            <Stack gap="lg">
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
                      {headline}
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
                                    {href.startsWith('https://github.com') ? (
                                      <SiteIcon name="github" />
                                    ) : (
                                      <SiteIcon name="book" />
                                    )}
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
              {display && (
                <Stack gap="md">
                  <Showcase />
                  <Text fontSize="sm" color="muted">
                    {strings.showcase}
                  </Text>
                </Stack>
              )}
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
                  <Container padding="lg">
                    <Flex gap="xl" wrap="wrap" align="center">
                      <Image src="/brand/becket-hive-color.svg" alt="" width={120} height={120} />
                      <Stack gap="lg" align="start">
                        <Heading as="p" size="4xl" data-display="">
                          {block.text.split('\n')[0]}
                        </Heading>
                        {block.links.map(({ href, label }) => (
                          <Button key={href} as="a" href={href} variant="primary">
                            <CopyIcon />
                            {label}
                          </Button>
                        ))}
                      </Stack>
                    </Flex>
                  </Container>
                </Box>
              );
            case 'guide':
              return (
                <Box key={block.key} data-band="ruled">
                  <Container padding="lg">
                    <Stack gap="xl">
                      <Separator decorative />
                      <Grid columns={{ base: 1, md: 12 }} gap="xl">
                        <GridItem colSpan={{ base: 'full', md: 3 }}>
                          <Stack gap="lg" data-docs-nav="">
                            <Flex
                              as="nav"
                              aria-label={strings.docsNavigation}
                              direction={{ base: 'row', md: 'column' }}
                              wrap="wrap"
                              gap={{ base: 'md', md: 'sm' }}
                            >
                              {docsLinks.map(({ href, hrefLang, label, isCurrent }) => (
                                <Link
                                  key={href}
                                  href={href}
                                  hrefLang={hrefLang}
                                  variant={isCurrent ? 'default' : 'muted'}
                                  aria-current={isCurrent ? 'page' : undefined}
                                >
                                  {label}
                                </Link>
                              ))}
                            </Flex>
                            <Stack as="nav" aria-labelledby="docs-on-this-page" gap="sm">
                              <Text id="docs-on-this-page" fontSize="sm">
                                <strong>{strings.onThisPage}</strong>
                              </Text>
                              {block.sections.map(({ id, heading }) => (
                                <Text key={id} fontSize="sm">
                                  <Link
                                    href={`#${id}`}
                                    variant="muted"
                                    dangerouslySetInnerHTML={{ __html: heading }}
                                  />
                                </Text>
                              ))}
                            </Stack>
                          </Stack>
                        </GridItem>
                        <GridItem colSpan={{ base: 'full', md: 9 }}>
                          <Prose dangerouslySetInnerHTML={{ __html: block.html }} />
                        </GridItem>
                      </Grid>
                    </Stack>
                  </Container>
                </Box>
              );
            case 'brand':
              if (!display) break;
              return block.sections.map(({ id, heading, body }) => (
                <Box key={id} as="section" data-band="">
                  <Container padding="lg">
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
                                  <Tag key={color} data-icon-tag="">
                                    <SiteIcon name="dot" size="sm" color={color} />
                                    {color}
                                  </Tag>
                                ))}
                              </Flex>
                            }
                          >
                            {/* A picture of the component: nothing in it can be used or focused. */}
                            <Box radius="lg" data-preview="">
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
                            </Box>
                          </Figure>
                        ))}
                      </SimpleGrid>
                    </Stack>
                  </Container>
                </Box>
              ));
          }
          return block.sections.map(({ id, heading, body, items, questions }, position) => (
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
              <Container padding="lg">
                <Stack gap="xl">
                  {!display && <Separator decorative />}
                  <Grid columns={{ base: 1, md: 12 }} gap="lg">
                    <GridItem colSpan={{ base: 'full', md: 4 }}>
                      <Flex gap="sm" align="start" data-section-heading="">
                        {!display && sectionIcons[block.key]?.[position]}
                        <Heading id={id} size="2xl" dangerouslySetInnerHTML={{ __html: heading }} />
                      </Flex>
                    </GridItem>
                    <GridItem colSpan={{ base: 'full', md: 8 }}>
                      {block.key === 'faq' &&
                        questions.map((entry, order) => (
                          <details key={entry.id} open={order === 0}>
                            <summary>
                              <Heading
                                as="h3"
                                id={entry.id}
                                size="md"
                                dangerouslySetInnerHTML={{ __html: entry.question }}
                              />
                              <ChevronDownIcon />
                            </summary>
                            <Prose dangerouslySetInnerHTML={{ __html: entry.answer }} />
                          </details>
                        ))}
                      {['how', 'engineering'].includes(block.key) && (
                        <Stack as={block.key === 'how' ? 'ol' : 'ul'} gap="lg" data-plain-list="">
                          {items.map((item, order) => (
                            <Flex key={item} as="li" gap="md" align="start">
                              {block.key === 'how' ? (
                                <Box
                                  background="subtle"
                                  radius="md"
                                  padding="sm"
                                  data-accent=""
                                  data-preview=""
                                >
                                  {
                                    [
                                      <SiteIcon key="read" name="book" size="lg" />,
                                      <SiteIcon key="build" name="blocks" size="lg" />,
                                      <SearchIcon key="check" size="lg" />,
                                    ][order]
                                  }
                                </Box>
                              ) : (
                                <Box data-accent="" data-check="">
                                  <CheckIcon />
                                </Box>
                              )}
                              <Prose dangerouslySetInnerHTML={{ __html: item }} />
                            </Flex>
                          ))}
                        </Stack>
                      )}
                      {!['faq', 'how', 'engineering', 'step-paste'].includes(block.key) && (
                        <Prose
                          size={block.key === 'problem' ? 'lg' : 'md'}
                          dangerouslySetInnerHTML={{ __html: body }}
                        />
                      )}
                      {block.key === 'step-paste' && (
                        <Stack gap="lg">
                          {body.trim() && <Prose dangerouslySetInnerHTML={{ __html: body }} />}
                          <PromptBlock id="prompt" text={prompt} strings={strings.prompt} />
                        </Stack>
                      )}
                    </GridItem>
                  </Grid>
                  {block.key === 'how' && (
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap="xl" data-review="">
                      <Stack gap="lg">
                        <Flex gap="md" justify="between" align="center">
                          <Heading as="h3" size="lg">
                            {strings.review.before}
                          </Heading>
                          <Tag variant="warning" data-icon-tag="">
                            <WarningIcon size="sm" />
                            {strings.review.issues}
                          </Tag>
                        </Flex>
                        {/* Pictures of the component, here and below: nothing in them can be used or focused. */}
                        <Box
                          aria-hidden
                          inert
                          lang="en"
                          background="subtle"
                          radius="md"
                          data-preview=""
                        >
                          <DriftedCard />
                        </Box>
                        <Stack as="ul" gap="md" lang="en" data-plain-list="">
                          {review.findings.map(({ place, rule, problem }) => (
                            <Stack key={`${place} ${rule}`} as="li" gap="xs">
                              <Flex gap="md" justify="between" align="center">
                                <Code>{rule}</Code>
                                <Text fontSize="sm" color="muted">
                                  {place}
                                </Text>
                              </Flex>
                              <Text>{problem}</Text>
                            </Stack>
                          ))}
                        </Stack>
                        <details>
                          <summary>
                            <Text as="span">
                              <strong>{strings.review.output}</strong>
                            </Text>
                            <ChevronDownIcon />
                          </summary>
                          <Prose lang="en">
                            <pre>{review.issues}</pre>
                          </Prose>
                        </details>
                      </Stack>
                      <Stack gap="lg">
                        <Flex gap="md" justify="between" align="center">
                          <Heading as="h3" size="lg">
                            {strings.review.after}
                          </Heading>
                          <Tag variant="success" data-icon-tag="">
                            <CheckIcon size="sm" />
                            {strings.review.clean}
                          </Tag>
                        </Flex>
                        <Box aria-hidden inert lang="en">
                          <InviteCard />
                        </Box>
                        <Text lang="en">{review.clean}</Text>
                      </Stack>
                    </SimpleGrid>
                  )}
                </Stack>
              </Container>
            </Box>
          ));
        })}
      </main>
      <Container padding="lg" as="footer" data-band="">
        <Stack gap="xl">
          {!display && <Separator decorative />}
          <Grid columns={{ base: 2, md: 12 }} gap="xl">
            <GridItem colSpan={{ base: 'full', md: 3 }}>
              <Stack gap="md">
                <Image
                  src="/brand/becket-ui-lockup-on-dark.svg"
                  alt=""
                  width={197}
                  height={48}
                  loading="eager"
                />
                <Image src="/brand/becket-ui-lockup-color.svg" alt="" width={197} height={48} />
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
              <Stack as="nav" aria-labelledby="footer-more" gap="sm">
                <Text id="footer-more">
                  <strong>{strings.footer.more}</strong>
                </Text>
                {footerLinks.map(({ href, label, isCurrent }) => (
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
                <FooterLink
                  href="https://github.com/kolmenadev/becket-ui"
                  icon={<SiteIcon name="github" />}
                >
                  {strings.footer.github}
                </FooterLink>
                <FooterLink
                  href="https://www.npmjs.com/package/@becket-ui/react"
                  icon={<SiteIcon name="package" />}
                >
                  {strings.footer.npm}
                </FooterLink>
                <FooterLink
                  href="https://github.com/kolmenadev/becket-ui/blob/main/LICENSE"
                  icon={<SiteIcon name="scale" />}
                >
                  {strings.footer.license}
                </FooterLink>
                <FooterLink href={markdownHref} icon={<SiteIcon name="document" />}>
                  {strings.viewMarkdown}
                </FooterLink>
              </Stack>
            </GridItem>
          </Grid>
          <Flex direction={{ base: 'column', md: 'row' }} gap="sm" justify="between">
            <Stack gap="sm">
              <Text fontSize="sm" color="muted">
                {strings.footer.owner}
              </Text>
              <Text fontSize="sm" color="muted" data-js-bytes={document.script.bytes}>
                {strings.clientJS}
              </Text>
            </Stack>
            <Text fontSize="sm" color="muted">
              {strings.lastUpdated} <time dateTime={updated.date}>{updated.label}</time>
            </Text>
          </Flex>
        </Stack>
      </Container>
    </Document>
  );
}

export function NotFound({ versions, ...document }: NotFoundProps) {
  return (
    <Document {...document} language={versions[0].language}>
      <Stack gap="lg">
        <Container padding="lg" as="main" data-band="">
          {versions.map(({ language, html }) => (
            <Prose key={language} lang={language} dangerouslySetInnerHTML={{ __html: html }} />
          ))}
        </Container>
        <Container padding="lg" as="footer">
          {versions.map(({ language, clientJS }) => (
            <Text
              key={language}
              lang={language}
              fontSize="sm"
              data-js-bytes={document.script.bytes}
            >
              {clientJS}
            </Text>
          ))}
        </Container>
      </Stack>
    </Document>
  );
}
