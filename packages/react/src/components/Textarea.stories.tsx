import type { Meta, StoryObj } from '@storybook/react';
import { textareaRecipe } from '@becket-ui/tokens/recipes';
import { Stack } from './Stack';
import { Textarea, type TextareaProps } from './Textarea';

const meta: Meta<typeof Textarea> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Forms/Textarea',
  component: Textarea,
  args: {
    size: 'md',
    invalid: false,
    disabled: false,
    fullWidth: false,
    label: 'Notes',
  },
  argTypes: {
    size: { control: { type: 'select' }, options: textareaRecipe.variantMap.size },
    invalid: { control: { type: 'boolean' } },
    disabled: { control: { type: 'boolean' } },
    fullWidth: { control: { type: 'boolean' } },
    label: { control: { type: 'text' } },
    placeholder: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 2.5.8 target size. The textarea is at least 24px high at every size; `sm` with the default rows measures 84px in Chrome and Firefox.',
      },
    },
    controls: { include: ['size', 'invalid', 'disabled', 'fullWidth', 'label', 'placeholder'] },
  },
};
export default meta;

type Story = StoryObj<TextareaProps>;

export const Default: Story = {
  args: {
    placeholder: 'Write a short note',
    helperText: 'Resize is vertical.',
  },
};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: 'Too short',
    helperText: 'Add more detail',
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Locked' },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: 'Delivered to the front desk on Monday.' },
};

export const Sizes: Story = {
  render: () => (
    <Stack gap="md">
      <Textarea size="sm" label="Small" defaultValue="sm" />
      <Textarea size="md" label="Medium" defaultValue="md" />
      <Textarea size="lg" label="Large" defaultValue="lg" />
    </Stack>
  ),
};

export const Focus: Story = {
  ...Default,
  // as: a data-* key is valid in JSX but not in an args object literal.
  args: { ...Default.args, 'data-focus-visible': true } as TextareaProps,
  parameters: { state: 'data-focus-visible' },
};
