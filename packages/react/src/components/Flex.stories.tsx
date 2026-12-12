import type { Meta, StoryObj } from '@storybook/react';
import {
  alignOptions,
  flexBasisOptions,
  flexDirectionOptions,
  flexWrapOptions,
  gapOptions,
  gradientBorderOptions,
  justifyOptions,
  knobs,
} from '../helpers/storybookControls';
import { demoChip, demoChipLg, demoChipMd, demoChipWide } from '../helpers/storybookDemoChip';
import { Flex, type FlexProps } from './Flex';

const meta: Meta<typeof Flex> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Layout/Flex',
  component: Flex,
  argTypes: {
    direction: { control: { type: 'select' }, options: [...flexDirectionOptions] },
    gap: { control: { type: 'select' }, options: [...gapOptions] },
    align: { control: { type: 'select' }, options: [...alignOptions] },
    justify: { control: { type: 'select' }, options: [...justifyOptions] },
    wrap: { control: { type: 'select' }, options: [...flexWrapOptions] },
    basis: { control: { type: 'select' }, options: [...flexBasisOptions] },
    grow: { control: { type: 'number', min: 0, max: 5, step: 1 } },
    shrink: { control: { type: 'number', min: 0, max: 5, step: 1 } },
    order: { control: { type: 'number', min: -5, max: 5, step: 1 } },
    border: { control: { type: 'select' }, options: [...gradientBorderOptions] },
    inline: { control: { type: 'boolean' } },
  },
  parameters: {
    ...knobs([
      'direction',
      'gap',
      'align',
      'justify',
      'wrap',
      'basis',
      'grow',
      'shrink',
      'inline',
      'border',
      'order',
    ]),
    docs: { description: { component: '### Accessibility\n\nKeep DOM order equal to reading and focus order. `order` and `direction="row-reverse"` change only the visual order (WCAG 1.3.2, 2.4.3).' } },
  },
};
export default meta;

type Story = StoryObj<FlexProps>;

const containerStyle = {
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'var(--beckui--colors-border)',
  padding: 'var(--beckui--spacing-md)',
};
const gradientContainerStyle = {
  padding: 'var(--beckui--spacing-md)',
  borderRadius: 'var(--beckui--radii-md)',
};

export const Default: Story = {
  args: { direction: 'row', gap: 'md', align: 'start', justify: 'start' },
  render: (args: FlexProps) => (
    <Flex {...args} style={containerStyle}>
      <div style={demoChip}>Item 1</div>
      <div style={demoChip}>Item 2</div>
      <div style={demoChip}>Item 3</div>
    </Flex>
  ),
};

export const Direction: Story = {
  args: { direction: 'row', gap: 'md' },
  render: (args: FlexProps) => (
    <Flex {...args} style={containerStyle}>
      <div style={demoChip}>1</div>
      <div style={demoChip}>2</div>
      <div style={demoChip}>3</div>
    </Flex>
  ),
};

export const Align: Story = {
  args: { gap: 'md', align: 'center' },
  render: (args: FlexProps) => (
    <Flex {...args} style={{ ...containerStyle, height: 'var(--beckui--sizes-34)' }}>
      <div style={demoChip}>4px</div>
      <div style={demoChipMd}>8px</div>
      <div style={demoChipLg}>10px</div>
    </Flex>
  ),
};

export const Justify: Story = {
  args: { gap: 'md', justify: 'center' },
  render: (args: FlexProps) => (
    <Flex {...args} style={containerStyle}>
      <div style={demoChipWide}>1</div>
      <div style={demoChipWide}>2</div>
      <div style={demoChipWide}>3</div>
    </Flex>
  ),
};

export const Wrap: Story = {
  args: { gap: 'md', wrap: 'wrap' },
  render: (args: FlexProps) => (
    <Flex {...args} style={{ ...containerStyle, maxWidth: 'var(--beckui--sizes-34)' }}>
      <div style={demoChipWide}>Box 1</div>
      <div style={demoChipWide}>Box 2</div>
      <div style={demoChipWide}>Box 3</div>
    </Flex>
  ),
};

const inlineContainerStyle = {
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'var(--beckui--colors-neutral-300)',
  padding: 'var(--beckui--spacing-2)',
};

export const Inline: Story = {
  args: { gap: 'sm', inline: true },
  render: (args: FlexProps) => (
    <div>
      <Flex {...args} style={inlineContainerStyle}>
        <span>Inline</span>
        <span>Flex</span>
        <span>1</span>
      </Flex>
      <Flex {...args} style={inlineContainerStyle}>
        <span>Inline</span>
        <span>Flex</span>
        <span>2</span>
      </Flex>
    </div>
  ),
};

export const Gaps: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <Flex direction="column" gap="lg">
      {/* as const: gap takes these literals, not any string. */}
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((gap) => (
        <Flex key={gap} gap={gap} style={containerStyle} align="center">
          <span style={{ width: 'var(--beckui--sizes-8)', fontSize: 'var(--beckui--font-sizes-xs)' }}>{gap}</span>
          <div style={demoChip}>Item 1</div>
          <div style={demoChip}>Item 2</div>
          <div style={demoChip}>Item 3</div>
        </Flex>
      ))}
    </Flex>
  ),
};

export const WithGradientBorder: Story = {
  args: {
    direction: 'row',
    gap: 'md',
    align: 'center',
    justify: 'between',
    border: 'primary',
  },
  render: (args: FlexProps) => (
    <Flex {...args} style={gradientContainerStyle}>
      <div style={demoChip}>Item 1</div>
      <div style={demoChip}>Item 2</div>
      <div style={demoChip}>Item 3</div>
    </Flex>
  ),
};

export const GradientBorderVariants: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <Flex direction="column" gap="md">
      {gradientBorderOptions.map((border) => (
        <Flex
          key={border}
          border={border}
          gap="md"
          align="center"
          justify="between"
          style={gradientContainerStyle}
        >
          <div style={demoChip}>{border}</div>
          <div style={demoChip}>Item 2</div>
          <div style={demoChip}>Item 3</div>
        </Flex>
      ))}
    </Flex>
  ),
};
