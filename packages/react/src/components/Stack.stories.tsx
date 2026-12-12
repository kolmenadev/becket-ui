import type { Meta, StoryObj } from '@storybook/react';
import {
  alignOptions,
  gapOptions,
  gradientBorderOptions,
  justifyOptions,
  stackDirectionOptions,
  knobs,
} from '../helpers/storybookControls';
import { demoChipBlock } from '../helpers/storybookDemoChip';
import { Stack, HStack, VStack, type StackProps } from './Stack';

const meta: Meta<typeof Stack> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Layout/Stack',
  component: Stack,
  argTypes: {
    direction: { control: { type: 'select' }, options: [...stackDirectionOptions] },
    gap: {
      control: { type: 'select' },
      options: [...gapOptions, 0, 1, 2, 3, 5, 8, 13, 21, 34],
    },
    align: { control: { type: 'select' }, options: [...alignOptions] },
    justify: { control: { type: 'select' }, options: [...justifyOptions] },
    border: { control: { type: 'select' }, options: [...gradientBorderOptions] },
    order: { control: { type: 'number', min: -5, max: 5, step: 1 } },
  },
  parameters: knobs(['direction', 'gap', 'align', 'justify', 'border', 'order']),
};
export default meta;

type Story = StoryObj<StackProps>;

const gradientContainerStyle = { padding: 'var(--beckui--spacing-md)', borderRadius: 'var(--beckui--radii-md)' };

export const Basic: Story = {
  args: { direction: 'column', gap: 'sm', align: 'start', justify: 'center' },
  render: (args: StackProps) => (
    <Stack {...args}>
      <div style={demoChipBlock}>Item 1</div>
      <div style={demoChipBlock}>Item 2</div>
      <div style={demoChipBlock}>Item 3</div>
    </Stack>
  ),
};

export const Horizontal: Story = {
  args: { gap: 'md', align: 'center', justify: 'center' },
  argTypes: { direction: { table: { disable: true } } },
  render: (args: StackProps) => (
    <HStack {...args} style={{ borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--beckui--colors-border)', padding: 'var(--beckui--spacing-md)', height: 'var(--beckui--sizes-34)', width: 'var(--beckui--sizes-55)' }}>
      <div style={demoChipBlock}>Item 1</div>
      <div style={demoChipBlock}>Item 2</div>
      <div style={demoChipBlock}>Item 3</div>
    </HStack>
  ),
};

export const Vertical: Story = {
  args: { gap: 'md', align: 'center', justify: 'center' },
  argTypes: { direction: { table: { disable: true } } },
  render: (args: StackProps) => (
    <VStack {...args} style={{ borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--beckui--colors-border)', padding: 'var(--beckui--spacing-md)', height: 'var(--beckui--sizes-34)', width: 'var(--beckui--sizes-34)' }}>
      <div style={demoChipBlock}>Item 1</div>
      <div style={demoChipBlock}>Item 2</div>
      <div style={demoChipBlock}>Item 3</div>
    </VStack>
  ),
};

export const NumericGap: Story = {
  args: { direction: 'column', gap: 3, align: 'start', justify: 'start' },
  render: (args: StackProps) => (
    <Stack {...args}>
          <div style={demoChipBlock}>gap=3 (0.75rem)</div>
      <div style={demoChipBlock}>Item 2</div>
      <div style={demoChipBlock}>Item 3</div>
    </Stack>
  ),
};

export const WithGradientBorder: Story = {
  args: { direction: 'column', gap: 'md', align: 'start', justify: 'start', border: 'primary' },
  render: (args: StackProps) => (
    <Stack {...args} style={gradientContainerStyle}>
      <div style={demoChipBlock}>Item 1</div>
      <div style={demoChipBlock}>Item 2</div>
      <div style={demoChipBlock}>Item 3</div>
    </Stack>
  ),
};

export const GradientBorderVariants: Story = {
  render: () => (
    <VStack gap="md" style={{ maxWidth: 'var(--beckui--sizes-55)' }}>
      {gradientBorderOptions.map((border) => (
        <Stack
          key={border}
          border={border}
          gap="sm"
          style={gradientContainerStyle}
        >
          <div style={demoChipBlock}>{border}</div>
          <div style={demoChipBlock}>Item 2</div>
        </Stack>
      ))}
    </VStack>
  ),
};
