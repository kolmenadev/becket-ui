import { Button, Flex, Prose, Stack, Text } from '@becket-ui/react';

export type PromptBlockProps = {
  id: string;
  text: string;
  strings: { label: string; copy: string; copied: string; copyFailed: string };
};

// client.ts copies the text of the `pre` and shows one of the two messages in the status line.
export function PromptBlock({ id, text, strings }: PromptBlockProps) {
  return (
    <Stack
      id={id}
      gap="sm"
      data-prompt=""
      data-copied={strings.copied}
      data-copy-failed={strings.copyFailed}
    >
      <Prose>
        {/* build.mjs wraps its lines; the stop stays so the keyboard can reach and select the text. */}
        <pre role="region" aria-label={strings.label} tabIndex={0}>
          {text}
        </pre>
      </Prose>
      {/* In a row, so the button keeps its own width while the prompt above takes the full one. */}
      <Flex>
        <Button type="button" variant="primary">
          {strings.copy}
        </Button>
      </Flex>
      <Text role="status" fontSize="sm" />
    </Stack>
  );
}
