import {
  Controls,
  Description,
  Markdown,
  Primary,
  Source,
  Stories,
  Title,
  useOf,
} from '@storybook/addon-docs/blocks';

import { Badge, HStack, Text } from '@becket-ui/react';

export function ComponentDocsPage() {
  const { preparedMeta } = useOf('meta', ['meta']);
  // style-check keep: read three times below, for the status badge, the runtime badge and the Needs JS line.
  const [status, runtime] = ['status:', 'runtime:'].map((prefix) =>
    preparedMeta.tags.find((tag) => tag.startsWith(prefix))?.slice(prefix.length),
  );
  return (
    <>
      <Title />
      {(status || runtime) && (
        <HStack gap="sm">
          {status && (
            <Badge variant="neutral">
              {new Map([
                ['beta', 'Beta'],
                ['stable', 'Stable'],
                ['deprecated', 'Deprecated'],
              ]).get(status)}
            </Badge>
          )}
          {status === 'beta' && <Text color="muted">API may change before 1.0</Text>}
          {runtime && (
            <Badge variant="neutral">
              {new Map([
                ['none', 'No JS'],
                ['optional', 'No-JS mode'],
                ['enhanced', 'JS-enhanced'],
                ['required', 'Needs JS'],
              ]).get(runtime)}
            </Badge>
          )}
        </HStack>
      )}
      {preparedMeta.parameters.docs?.withoutJS ? (
        <Markdown>{preparedMeta.parameters.docs.withoutJS}</Markdown>
      ) : (
        runtime === 'required' && (
          <Text>Needs JS; see the story description for the non-JS alternative.</Text>
        )
      )}
      {preparedMeta.component && (
        <Source
          language="tsx"
          code={`import { ${preparedMeta.component.displayName ?? preparedMeta.component.name} } from "@becket-ui/react";`}
        />
      )}
      <Description />
      <Primary />
      <Controls />
      <Stories />
    </>
  );
}
