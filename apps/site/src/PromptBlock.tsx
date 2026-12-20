import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CheckIcon,
  CopyIcon,
  Flex,
  Prose,
  Stack,
  Text,
} from '@becket-ui/react';

import { SiteIcon } from './icons';

export type PromptBlockProps = {
  id: string;
  text: string;
  strings: { label: string; copy: string; copied: string; copyFailed: string };
};

// client.ts copies the text of the `pre` and shows one of the two messages in the status line.
export function PromptBlock({ id, text, strings }: PromptBlockProps) {
  return (
    <Card
      id={id}
      size="lg"
      fullWidth
      data-prompt=""
      data-copied={strings.copied}
      data-copy-failed={strings.copyFailed}
    >
      <CardHeader>
        <Flex gap="sm" align="center">
          <SiteIcon name="terminal" data-accent="" />
          <Text>
            <strong>{strings.label}</strong>
          </Text>
        </Flex>
      </CardHeader>
      <CardBody>
        <Stack gap="md">
          <Prose>
            {/* build.mjs wraps its lines; the stop stays so the keyboard can reach and select the text. */}
            <pre role="region" aria-label={strings.label} tabIndex={0}>
              {text}
            </pre>
          </Prose>
          <Button type="button" variant="primary" fullWidth>
            <CopyIcon />
            <CheckIcon />
            {strings.copy}
          </Button>
          <Text role="status" fontSize="sm" />
        </Stack>
      </CardBody>
    </Card>
  );
}
