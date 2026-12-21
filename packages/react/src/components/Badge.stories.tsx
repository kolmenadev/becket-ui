import type { Meta, StoryObj } from '@storybook/react';
import { badge as badgeRecipe } from '@becket-ui/tokens/recipes';

import { BothThemes } from '../helpers/storybookBothThemes';
import { Flex } from './Flex';
import { HStack, Stack } from './Stack';
import { Badge, type BadgeProps } from './Badge';

const meta: Meta<typeof Badge> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Data Display/Badge',
  component: Badge,
  args: {
    children: 'New',
    variant: 'primary',
    size: 'md',
    radius: 'md',
    gradient: false,
  },
  argTypes: {
    variant: { control: { type: 'select' }, options: badgeRecipe.variantMap.variant },
    size: { control: { type: 'select' }, options: badgeRecipe.variantMap.size },
    radius: {
      control: { type: 'select' },
      options: badgeRecipe.variantMap.radius,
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

type Story = StoryObj<BadgeProps>;

export const Default: Story = {};

export const Pill: Story = { args: { radius: 'full' } };

export const Sizes: Story = {
  render: () => (
    <HStack gap="sm" align="center">
      <Badge size="sm">New</Badge>
      <Badge size="md">Beta</Badge>
      <Badge size="lg">Draft</Badge>
    </HStack>
  ),
};

export const Visuals: Story = {
  render: () => (
    <HStack gap="sm" align="center" style={{ flexWrap: 'wrap' }}>
      <Badge variant="primary">Primary</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="neutral">Neutral</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="success">Success</Badge>
      <Badge variant="warning">Warning</Badge>
      <Badge variant="danger">Danger</Badge>
      <Badge variant="info">Info</Badge>
    </HStack>
  ),
};

export const Status: Story = {
  render: () => (
    <Flex gap="sm" align="center" wrap="wrap">
      <Badge variant="success">Active</Badge>
      <Badge variant="warning">Pending</Badge>
      <Badge variant="danger">Failed</Badge>
      <Badge variant="info">Draft</Badge>
    </Flex>
  ),
};

export const StatusBothThemes: Story = {
  render: () => (
    <BothThemes>
      <HStack gap="sm" align="center">
        {badgeRecipe.variantMap.variant.map((variant) => (
          <Badge key={variant} variant={variant}>
            {variant}
          </Badge>
        ))}
      </HStack>
    </BothThemes>
  ),
};

export const Gradient: Story = {
  args: {
    children: 'New',
    variant: 'primary',
    gradient: true,
  },
};

export const CustomColors: Story = {
  render: () => (
    <HStack gap="sm">
      <Badge
        customColors={{
          background: '#14532d',
          color: '#dcfce7',
          border: '#22c55e',
        }}
      >
        New
      </Badge>
      <Badge
        customColors={{
          background: '#7f1d1d',
          color: '#fee2e2',
          border: '#ef4444',
        }}
      >
        Alert
      </Badge>
    </HStack>
  ),
};

export const Overflow: Story = {
  render: () => (
    <Stack gap="sm" style={{ maxWidth: '5rem' }}>
      <Badge>Notification</Badge>
    </Stack>
  ),
};
