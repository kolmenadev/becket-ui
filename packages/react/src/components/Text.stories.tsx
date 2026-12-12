import type { Meta, StoryObj } from '@storybook/react';
import { textColorValues, textFontSizeValues } from '@becket-ui/tokens/style-values';
import { knobs } from '../helpers/storybookControls';
import { Text, type TextProps } from './Text';

const meta: Meta<typeof Text> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Typography/Text',
  component: Text,
  argTypes: {
    as: { control: { type: 'select' }, options: ['p', 'span', 'div', 'strong', 'em', 'label'] },
    fontSize: { control: { type: 'select' }, options: [...textFontSizeValues] },
    color: { control: { type: 'select' }, options: [...textColorValues] },
    children: { control: { type: 'text' } },
  },
  parameters: knobs(['as', 'fontSize', 'color', 'children']),
};
export default meta;

type Story = StoryObj<TextProps>;

export const Default: Story = {
  args: { children: 'The quick brown fox jumps over the lazy dog.', as: 'p' },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8 }}>
      <Text fontSize="xs">xs size</Text>
      <Text fontSize="sm">sm size</Text>
      <Text fontSize="md">md size</Text>
      <Text fontSize="lg">lg size</Text>
      <Text fontSize="xl">xl size</Text>
      <Text fontSize="2xl">2xl size</Text>
    </div>
  ),
};

export const Truncate: Story = {
  args: {
    children:
      'This is a very long line of text that will demonstrate truncation behavior when the text is clipped to one line and the container has a constrained width.',
  },
  render: (args: TextProps) => (
    // Text takes no truncate or maxW prop (MAV-194), so `style` stands in for them. A css() call here
    // would also work, but Panda merges it with the staticCss truncate rule into a doubled selector.
    <Text
      {...args}
      style={{
        maxWidth: 'var(--beckui--sizes-55)',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {args.children}
    </Text>
  ),
};


