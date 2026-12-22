import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { checkbox as checkboxRecipe } from '@becket-ui/tokens/recipes';
import { Stack } from './Stack';
import { Checkbox, type CheckboxProps } from './Checkbox';

const meta: Meta<typeof Checkbox> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Forms/Checkbox',
  component: Checkbox,
  args: {
    size: 'md',
    disabled: false,
    label: 'Accept terms',
  },
  argTypes: {
    size: { control: { type: 'select' }, options: checkboxRecipe.variantMap.size },
    disabled: { control: { type: 'boolean' } },
    label: { control: { type: 'text' } },
    description: { control: { type: 'text' } },
    invalid: { control: { type: 'boolean' } },
    errorText: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 2.5.8 target size. The label row is the target, and it is at least 24px high; `sm` with a one-line label measures 24px in Chrome and Firefox.',
      },
    },
    controls: { include: ['size', 'disabled', 'label', 'description', 'invalid', 'errorText'] },
  },
};
export default meta;

type Story = StoryObj<CheckboxProps>;

export const Default: Story = {
  args: {
    description: 'You can unsubscribe anytime.',
  },
};

export const ForcedColors: Story = {
  // Each box names its own state, so the label control has nothing to drive here.
  parameters: { forcedColors: true, controls: { include: ['size', 'disabled', 'description'] } },
  render: (args) => (
    <Stack gap="md">
      <Checkbox {...args} label="Unchecked" />
      <Checkbox {...args} label="Checked" defaultChecked />
    </Stack>
  ),
};

export const Checked: Story = {
  args: {
    defaultChecked: true,
    label: 'Checked',
  },
};

export const Invalid: Story = {
  args: {
    description: 'You can unsubscribe anytime.',
    errorText: 'Accept the terms to continue.',
  },
};

export const Indeterminate: Story = {
  args: { label: 'Select all' },
  render: (args) => (
    <Checkbox
      {...args}
      // indeterminate is a DOM property with no HTML attribute, so the app sets it through the ref.
      ref={(input) => {
        if (input) input.indeterminate = true;
      }}
    />
  ),
};

export const Disabled: Story = {
  args: { label: 'Disabled', disabled: true, defaultChecked: true },
};

export const Sizes: Story = {
  render: () => (
    <Stack gap="md">
      <Checkbox size="sm" label="Small" defaultChecked />
      <Checkbox size="md" label="Medium" defaultChecked />
    </Stack>
  ),
};

export const LongLabel: Story = {
  render: () => (
    // Narrowed to the field width so each label wraps to three lines; Stack has no width prop.
    <Stack gap="md" style={{ maxWidth: 'var(--beckui--sizes-field)' }}>
      <Checkbox
        size="sm"
        label="Email me product updates, security notices and the monthly digest"
      />
      <Checkbox
        size="md"
        label="Email me product updates, security notices and the monthly digest"
        defaultChecked
      />
    </Stack>
  ),
};

export const Controlled: Story = {
  render: function ControlledCheckbox() {
    const [checked, setChecked] = useState(false);
    return (
      <Checkbox
        label="Controlled"
        checked={checked}
        onChange={(event) => setChecked(event.target.checked)}
        description={checked ? 'On' : 'Off'}
      />
    );
  },
};

export const Focus: Story = {
  ...Default,
  // as: a data-* key is valid in JSX but not in an args object literal.
  args: { ...Default.args, 'data-focus-visible': true } as CheckboxProps,
  parameters: { state: 'data-focus-visible' },
};
