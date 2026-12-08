import type { Meta, StoryObj } from '@storybook/react';
import { heading as headingRecipe } from '@becket-ui/tokens/recipes';

import { knobs } from '../helpers/storybookControls';
import { Heading, type HeadingProps } from './Heading';

const meta: Meta<typeof Heading> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Typography/Heading',
  component: Heading,
  argTypes: {
    size: {
      control: { type: 'select' },
      options: headingRecipe.variantMap.size,
    },
    gradient: { control: { type: 'boolean' } },
    as: {
      control: { type: 'select' },
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    },
    children: { control: { type: 'text' } },
  },
  parameters: {
    ...knobs(['size', 'gradient', 'as', 'children']),
    docs: {
      description: {
        component:
          '### Accessibility\n\nPick the heading level with `as` so levels do not skip. `Heading` defaults to `h2` (WCAG 1.3.1, 2.4.6).',
      },
    },
  },
};
export default meta;

type Story = StoryObj<HeadingProps>;

export const Default: Story = {
  args: { children: "I'm a Heading", size: 'xl', gradient: false },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Heading size="sm">Heading (sm)</Heading>
      <Heading size="md">Heading (md)</Heading>
      <Heading size="lg">Heading (lg)</Heading>
      <Heading size="xl">Heading (xl)</Heading>
      <Heading size="2xl">Heading (2xl)</Heading>
      <Heading size="3xl">Heading (3xl)</Heading>
      <Heading size="4xl">Heading (4xl)</Heading>
      <Heading size="5xl">Heading (5xl)</Heading>
      <Heading size="6xl">Heading (6xl)</Heading>
    </div>
  ),
};

export const Gradient: Story = {
  args: {
    children: 'Heading with gradient',
    size: '2xl',
    gradient: true,
  },
};

export const ForcedColors: Story = { ...Gradient, parameters: { forcedColors: true } };

export const AsElement: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Heading as="h1">Level 1</Heading>
      <Heading as="h2">Level 2</Heading>
      <Heading as="h3">Level 3</Heading>
      <Heading as="h4">Level 4</Heading>
      <Heading as="h5">Level 5</Heading>
      <Heading as="h6">Level 6</Heading>
    </div>
  ),
};
