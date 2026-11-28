import type { ReactNode } from 'react';

import { Box } from '../components/Box';
import { Flex } from '../components/Flex';
import { VStack } from '../components/Stack';
import { Text } from '../components/Text';

// Stories only. The second panel sets data-theme="light" on itself, so a dark page shows both
// themes at once.
export function BothThemes({ children }: { children: ReactNode }) {
  return (
    <Flex gap="md" align="stretch" wrap="wrap">
      {['Page theme', 'Light theme'].map((name) => (
        <Box
          key={name}
          data-theme={name === 'Light theme' ? 'light' : undefined}
          background="background"
          padding="md"
          radius="md"
        >
          <VStack gap="sm">
            <Text fontSize="xs" color="muted">
              {name}
            </Text>
            {children}
          </VStack>
        </Box>
      ))}
    </Flex>
  );
}
