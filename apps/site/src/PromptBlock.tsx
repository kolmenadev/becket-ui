import { useState } from 'react';
import { Button, Prose, Stack, Text } from '@becket-ui/react';

export type PromptBlockProps = {
  text: string;
  strings: { label: string; copy: string; copied: string; copyFailed: string };
};

export function PromptBlock({ text, strings }: PromptBlockProps) {
  const [status, setStatus] = useState('');
  return (
    <Stack gap="sm" align="start">
      <Prose>
        {/* A long line scrolls inside the box, so the keyboard must be able to reach it. */}
        <pre role="region" aria-label={strings.label} tabIndex={0}>
          {text}
        </pre>
      </Prose>
      <Button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setStatus(strings.copied);
          } catch {
            // Denied by the browser, or a page served without HTTPS, where there is no clipboard.
            setStatus(strings.copyFailed);
          }
        }}
      >
        {strings.copy}
      </Button>
      <Text role="status" fontSize="sm">
        {status}
      </Text>
    </Stack>
  );
}
