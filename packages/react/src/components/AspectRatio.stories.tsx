import type { Meta, StoryObj } from '@storybook/react';
import { sampleLandscape } from '../helpers/storybookImages';
import { AspectRatio, type AspectRatioProps } from './AspectRatio';
import { Image } from './Image';
import { SimpleGrid } from './SimpleGrid';
import { VStack } from './Stack';
import { Text } from './Text';

const meta: Meta<typeof AspectRatio> = { title: 'Layout/AspectRatio', component: AspectRatio, tags: ['status:beta', 'runtime:none'] };
export default meta;

type Story = StoryObj<AspectRatioProps>;

export const Default: Story = {
  render: () => (
    <AspectRatio ratio="16:9" style={{ maxWidth: 'var(--beckui--sizes-md)' }}>
      <Image src={sampleLandscape} alt="Mountains at sunset" radius="md" />
    </AspectRatio>
  ),
};

export const Ratios: Story = {
  render: () => (
    <SimpleGrid columns={3} gap="md">
      {[
        ['1:1', 'Square'],
        ['3:2', 'Photo'],
        ['8:5', 'Screen'],
        ['13:8', 'Golden'],
        ['16:9', 'Video'],
        ['5:8', 'Portrait'],
      ].map(([ratio, label]) => (
        <VStack key={ratio} gap="xs">
          {/* as: the pairs are typed string, and every ratio listed is one the prop accepts. */}
          <AspectRatio ratio={ratio as AspectRatioProps['ratio']}>
            <Image src={sampleLandscape} alt={`${label} crop`} radius="md" />
          </AspectRatio>
          <Text fontSize="xs" color="muted">
            {ratio} {label.toLowerCase()}
          </Text>
        </VStack>
      ))}
    </SimpleGrid>
  ),
};
