import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import {
  Box,
  Container,
  Flex,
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
    clientJS: string;
    builtWith: string;
    prompt: PromptBlockProps['strings'];
  };
  links: { href: string; label: string; isCurrent: boolean }[];
  alternates: { hreflang: string; href: string }[];
  twin: { language: Language; label: string; href: string };
  markdownHref: string;
  blocks: { key: string; html: string }[];
  prompt: string;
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
        <Container as="header">
          <Flex gap="md" wrap="wrap" justify="between">
            <Flex as="nav" aria-label={strings.navigation} gap="md" wrap="wrap">
              {links.map(({ href, label, isCurrent }) => (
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
          <Stack gap="lg">
            {blocks.map(({ key, html }) => {
              if (key !== 'prompt') {
                return <Prose key={key} dangerouslySetInnerHTML={{ __html: html }} />;
              }
              // style-check keep: rendered here and sent to the browser; the two must be the same.
              const props: PromptBlockProps = { text: prompt, strings: strings.prompt };
              return (
                <Box
                  key={key}
                  id={key}
                  data-props={JSON.stringify(props)}
                  dangerouslySetInnerHTML={{
                    __html: renderToString(<PromptBlock {...props} />, {
                      identifierPrefix: `${key}-`,
                    }),
                  }}
                />
              );
            })}
          </Stack>
        </Container>
        <Container as="footer">
          <Stack gap="sm">
            <Separator decorative />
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
