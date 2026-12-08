import type { Meta, StoryObj } from '@storybook/react';
import { image as imageRecipe } from '@becket-ui/tokens/recipes';
import { sampleLandscape } from '../helpers/storybookImages';
import { Image, type ImageProps } from './Image';
import { SimpleGrid } from './SimpleGrid';

const meta: Meta<typeof Image> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Data Display/Image',
  component: Image,
  args: { radius: 'md', fit: 'cover' },
  argTypes: {
    radius: { control: { type: 'select' }, options: imageRecipe.variantMap.radius },
    fit: { control: { type: 'select' }, options: imageRecipe.variantMap.fit },
  },
  parameters: { controls: { include: ['radius', 'fit'] } },
};
export default meta;

type Story = StoryObj<ImageProps>;

export const Default: Story = {
  render: (args) => <Image {...args} src={sampleLandscape} alt="Mountains at sunset" width={320} />,
};

export const Radii: Story = {
  render: () => (
    <SimpleGrid columns={3} gap="md">
      {/* as const: `radius` takes these literals, not any string. */}
      {(['none', 'md', 'xl'] as const).map((radius) => (
        <Image key={radius} src={sampleLandscape} alt={`Radius ${radius}`} radius={radius} />
      ))}
    </SimpleGrid>
  ),
};
