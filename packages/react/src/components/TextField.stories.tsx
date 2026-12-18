import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { textFieldRecipe } from '@becket-ui/tokens/recipes';

import { Stack } from './Stack';
import { TextField, type TextFieldProps } from './TextField';

const meta: Meta<typeof TextField> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Forms/TextField',
  component: TextField,
  args: {
    size: 'md',
    invalid: false,
    disabled: false,
    fullWidth: false,
  },
  argTypes: {
    size: { control: { type: 'select' }, options: textFieldRecipe.variantMap.size },
    invalid: { control: { type: 'boolean' } },
    disabled: { control: { type: 'boolean' } },
    fullWidth: { control: { type: 'boolean' } },
    label: { control: { type: 'text' } },
    placeholder: { control: { type: 'text' } },
    helperText: { control: { type: 'text' } },
    errorText: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 2.5.8 target size. The field is at least 24px high, even when density sets its vertical padding to 0; `sm` measures 24px in Chrome and Firefox.',
      },
    },
    controls: {
      include: [
        'size',
        'invalid',
        'disabled',
        'fullWidth',
        'label',
        'placeholder',
        'helperText',
        'errorText',
      ],
    },
  },
};
export default meta;

type Story = StoryObj<TextFieldProps>;

export const Default: Story = {
  args: {
    label: 'Offset',
    placeholder: '3',
    helperText: 'Optional helper text',
  },
};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

export const ReducedMotion: Story = {
  ...Default,
  tags: ['no-screenshot'],
  parameters: {
    docs: {
      description: {
        story:
          'Turn on "Reduce motion" in the OS: focus and invalid borders change at once instead of fading.',
      },
    },
  },
};

export const Invalid: Story = {
  args: {
    label: 'Email',
    defaultValue: 'not-an-email',
    invalid: true,
    helperText: 'Enter a valid email address',
  },
};

export const InvalidWithHelper: Story = {
  args: {
    label: 'Email',
    defaultValue: 'not-an-email',
    invalid: true,
    helperText: 'Use your work address',
    errorText: 'Enter a valid email address',
  },
};

// `required` tells assistive tech; the visible "(required)" tells everyone else (WCAG 3.3.2).
export const Required: Story = {
  args: {
    label: 'Email (required)',
    required: true,
    helperText: 'We send the receipt here',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Disabled',
    defaultValue: 'Locked',
    disabled: true,
  },
};

export const ReadOnly: Story = {
  args: {
    label: 'Order number',
    defaultValue: 'BK-20481',
    readOnly: true,
  },
};

export const Sizes: Story = {
  render: () => (
    <Stack gap="md">
      <TextField size="sm" label="Small" defaultValue="sm" />
      <TextField size="md" label="Medium" defaultValue="md" />
      <TextField size="lg" label="Large" defaultValue="lg" />
    </Stack>
  ),
};

export const FullWidth: Story = {
  args: {
    label: 'Full width',
    fullWidth: true,
    helperText: 'Stretches to the parent.',
  },
};

export const Controlled: Story = {
  render: function ControlledTextField() {
    const [value, setValue] = useState('3');
    return (
      <TextField
        label="Cents"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        helperText={`Current: ${value}`}
        inputMode="numeric"
      />
    );
  },
};

export const Focus: Story = {
  ...Default,
  // as: a data-* key is valid in JSX but not in an args object literal.
  args: { ...Default.args, 'data-focus-visible': true } as TextFieldProps,
  parameters: { state: 'data-focus-visible' },
};
