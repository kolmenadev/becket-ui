import type { Meta, StoryObj } from '@storybook/react';
import { tag as tagRecipe } from '@becket-ui/tokens/recipes';
import { defineBecketTheme } from '@becket-ui/tokens/theme';
import { BothThemes } from '../helpers/storybookBothThemes';
import { Flex } from './Flex';
import { HStack, Stack } from './Stack';
import { Tag, type TagProps } from './Tag';

// style-check keep: built once when the file loads; inlined into render, the theme would be rebuilt on every render.
const tagDensityCSS = defineBecketTheme({
  density: { tag: { md: { px: '0.35rem', py: '0.05rem' } } },
});

const meta: Meta<typeof Tag> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Data Display/Tag',
  component: Tag,
  args: {
    children: 'Tag',
    variant: 'neutral',
    size: 'md',
    radius: 'md',
    gradient: false,
  },
  argTypes: {
    variant: { control: { type: 'select' }, options: tagRecipe.variantMap.variant },
    size: { control: { type: 'select' }, options: tagRecipe.variantMap.size },
    radius: {
      control: { type: 'select' },
      options: tagRecipe.variantMap.radius,
    },
    gradient: { control: { type: 'boolean' } },
    children: { control: { type: 'text' } },
  },
  parameters: {
    controls: {
      include: ['variant', 'size', 'radius', 'gradient', 'children'],
    },
  },
};
export default meta;

type Story = StoryObj<TagProps>;

export const Default: Story = {};

export const Pill: Story = { args: { radius: 'full' } };

export const Sizes: Story = {
  render: () => (
    <HStack gap="sm" align="center">
      <Tag size="sm">sm</Tag>
      <Tag size="md">md</Tag>
      <Tag size="lg">lg</Tag>
    </HStack>
  ),
};

export const Visuals: Story = {
  render: () => (
    <HStack gap="sm" align="center" style={{ flexWrap: 'wrap' }}>
      <Tag variant="primary">Primary</Tag>
      <Tag variant="secondary">Secondary</Tag>
      <Tag variant="neutral">Neutral</Tag>
      <Tag variant="outline">Outline</Tag>
      <Tag variant="success">Success</Tag>
      <Tag variant="warning">Warning</Tag>
      <Tag variant="danger">Danger</Tag>
      <Tag variant="info">Info</Tag>
    </HStack>
  ),
};

export const Status: Story = {
  render: () => (
    <Flex gap="sm" align="center" wrap="wrap">
      <Tag variant="success">Active</Tag>
      <Tag variant="warning">Pending</Tag>
      <Tag variant="danger">Failed</Tag>
      <Tag variant="info">Draft</Tag>
    </Flex>
  ),
};

export const StatusBothThemes: Story = {
  render: () => (
    <BothThemes>
      <HStack gap="sm" align="center">
        {tagRecipe.variantMap.variant.map((variant) => (
          <Tag key={variant} variant={variant}>
            {variant}
          </Tag>
        ))}
      </HStack>
    </BothThemes>
  ),
};

export const Gradient: Story = {
  render: () => (
    <Flex gap="sm" align="center" wrap="wrap">
      <Tag variant="primary" gradient>
        Primary
      </Tag>
      <Tag variant="outline" gradient>
        Outline
      </Tag>
    </Flex>
  ),
};

export const CustomColors: Story = {
  render: () => (
    <Tag
      customColors={{
        background: 'var(--beckui--colors-tertiary)',
        color: 'var(--beckui--colors-neutral-900)',
        border: 'var(--beckui--colors-tertiary)',
      }}
    >
      Custom
    </Tag>
  ),
};

export const MetadataRow: Story = {
  render: () => (
    <HStack gap="sm" align="center">
      <Tag>Docs</Tag>
      <Tag>v1</Tag>
    </HStack>
  ),
};

export const Overflow: Story = {
  render: () => (
    <Stack gap="sm" style={{ maxWidth: '6rem' }}>
      <Tag>Very-long-label-that-truncates</Tag>
    </Stack>
  ),
};

export const DensityOverride: Story = {
  render: (args) => (
    <>
      <style>{tagDensityCSS}</style>
      <Stack gap="md" align="start">
        <HStack gap="sm">
          <Tag {...args}>Dense md</Tag>
          <Tag {...args} size="sm">
            sm
          </Tag>
        </HStack>
      </Stack>
    </>
  ),
};
