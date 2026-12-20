import type { ReactNode } from 'react';
import {
  Button,
  Container,
  Flex,
  Heading,
  Image,
  Link,
  Prose,
  Separator,
  SkipLink,
  Stack,
  Text,
} from '@becket-ui/react';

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
    prompt: PromptBlockProps['strings'];
  };
  // Home comes first: the logo is its link.
  links: { href: string; label: string; isCurrent: boolean }[];
  alternates: { hreflang: string; href: string }[];
  twin: { language: Language; label: string; href: string };
  markdownHref: string;
  blocks: { key: string; text: string; html: string; links: { href: string; label: string }[] }[];
  prompt: string;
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
  updated,
  script,
  ...document
}: PageProps) {
  return (
    <Document {...document}>
      {/* React moves these into <head>. */}
      {alternates.map(({ hreflang, href }) => (
        <link key={hreflang} rel="alternate" hrefLang={hreflang} href={href} />
      ))}
      <SkipLink href="#main">{strings.skipToContent}</SkipLink>
      <Stack gap="lg">
        <Image src="/brand/becket-rings-flat.svg" alt="" width="100%" loading="eager" />
        <Container as="header">
          <Flex gap="md" wrap="wrap" justify="between" align="center">
            <Flex as="nav" aria-label={strings.navigation} gap="lg" wrap="wrap" align="center">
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
              {links.slice(1).map(({ href, label, isCurrent }) => (
                <Link key={href} href={href} aria-current={isCurrent ? 'page' : undefined}>
                  {label}
                </Link>
              ))}
            </Flex>
            <Link href={twin.href} lang={twin.language} hrefLang={twin.language}>
              {twin.label}
            </Link>
          </Flex>
        </Container>
        <Container as="main" id="main" tabIndex={-1}>
          <Stack gap="xl">
            {blocks.map((block) => {
              switch (block.key) {
                case 'display':
                  // Not the <h1>, which is the sentence under it. build.mjs sets its brand typeface.
                  return (
                    <Heading key={block.key} as="p" size="6xl" data-display="">
                      {block.text}
                    </Heading>
                  );
                case 'actions':
                  return (
                    <Flex key={block.key} gap="md" wrap="wrap">
                      {block.links.map(({ href, label }, position) => (
                        <Button
                          key={href}
                          as="a"
                          href={href}
                          variant={position === 0 ? 'primary' : 'outline'}
                        >
                          {label}
                        </Button>
                      ))}
                    </Flex>
                  );
                case 'prompt':
                  return (
                    <PromptBlock
                      key={block.key}
                      id={block.key}
                      text={prompt}
                      strings={strings.prompt}
                    />
                  );
                default:
                  return <Prose key={block.key} dangerouslySetInnerHTML={{ __html: block.html }} />;
              }
            })}
          </Stack>
        </Container>
        <Container as="footer">
          <Stack gap="sm">
            <Separator decorative />
            <Text fontSize="sm">
              {strings.lastUpdated} <time dateTime={updated.date}>{updated.label}</time>
            </Text>
            <Link href={markdownHref}>{strings.viewMarkdown}</Link>
            <Text fontSize="sm">{strings.builtWith}</Text>
            <Text fontSize="sm">{strings.clientJS}</Text>
          </Stack>
        </Container>
      </Stack>
      {script && <script type="module" src={script} />}
    </Document>
  );
}

export function NotFound({ versions, ...document }: NotFoundProps) {
  return (
    <Document {...document} language={versions[0].language}>
      <Stack gap="lg">
        <Container as="main">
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
