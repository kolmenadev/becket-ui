import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { radio as radioRecipe } from '@becket-ui/tokens/recipes';
import { Button } from './Button';
import { Stack } from './Stack';
import { Text } from './Text';
import { TextField } from './TextField';
import { Radio, RadioGroup, type RadioGroupProps } from './Radio';

const meta: Meta<typeof RadioGroup> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Forms/Radio',
  component: RadioGroup,
  subcomponents: { Radio },
  args: {
    size: 'md',
    disabled: false,
    legend: 'Plan',
    name: 'plan',
  },
  argTypes: {
    size: { control: { type: 'select' }, options: radioRecipe.variantMap.size },
    disabled: { control: { type: 'boolean' } },
    legend: { control: { type: 'text' } },
    name: { control: { type: 'text' } },
    helperText: { control: { type: 'text' } },
    errorText: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 2.5.8 target size. The label row is the target, and it is at least 24px high; `sm` with a one-line label measures 24px in Chrome and Firefox. Without JavaScript: `name`, `defaultValue`, `value` and `disabled` already work in server-rendered HTML, so the form submits the chosen radio; `onValueChange` and changing a controlled `value` need JavaScript.',
      },
    },
    controls: { include: ['size', 'disabled', 'legend', 'name', 'helperText', 'errorText'] },
  },
};
export default meta;

type Story = StoryObj<RadioGroupProps>;

function PlanRadios() {
  return (
    <>
      <Radio value="free" label="Free" description="Community support." />
      <Radio value="pro" label="Pro" description="Email support and extra seats." />
      <Radio value="team" label="Team" />
    </>
  );
}

export const Default: Story = {
  render: (args) => (
    <RadioGroup {...args}>
      <PlanRadios />
    </RadioGroup>
  ),
};

export const ForcedColors: Story = {
  ...Default,
  args: { defaultValue: 'pro' },
  parameters: { forcedColors: true },
};

export const DefaultSelected: Story = {
  args: { defaultValue: 'pro' },
  render: (args) => (
    <RadioGroup {...args}>
      <PlanRadios />
    </RadioGroup>
  ),
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'pro' },
  render: (args) => (
    <RadioGroup {...args}>
      <PlanRadios />
    </RadioGroup>
  ),
};

export const Sizes: Story = {
  render: () => (
    <Stack gap="lg">
      <RadioGroup size="sm" name="size-sm" legend="Small" defaultValue="a">
        <Radio value="a" label="Alpha" />
        <Radio value="b" label="Beta" />
      </RadioGroup>
      <RadioGroup size="md" name="size-md" legend="Medium" defaultValue="a">
        <Radio value="a" label="Alpha" />
        <Radio value="b" label="Beta" />
      </RadioGroup>
    </Stack>
  ),
};

export const LongLabel: Story = {
  render: () => (
    // Narrowed to the field width so each label wraps to three lines; Stack has no width prop.
    <Stack gap="lg" style={{ maxWidth: 'var(--beckui--sizes-field)' }}>
      <RadioGroup size="sm" name="long-sm" legend="Small" defaultValue="all">
        <Radio
          value="all"
          label="Email me product updates, security notices and the monthly digest"
        />
        <Radio value="none" label="None" />
      </RadioGroup>
      <RadioGroup size="md" name="long-md" legend="Medium" defaultValue="all">
        <Radio
          value="all"
          label="Email me product updates, security notices and the monthly digest"
        />
        <Radio value="none" label="None" />
      </RadioGroup>
    </Stack>
  ),
};

export const Controlled: Story = {
  render: function ControlledRadioGroup() {
    const [value, setValue] = useState('pro');
    return (
      <RadioGroup name="controlled-plan" legend="Plan" value={value} onValueChange={setValue}>
        <PlanRadios />
      </RadioGroup>
    );
  },
};

export const Invalid: Story = {
  render: () => (
    <RadioGroup
      name="notify"
      legend="Notifications"
      helperText="We only email you about this workspace."
      errorText="Pick a notification level"
    >
      <Radio value="all" label="All" />
      <Radio value="mentions" label="Mentions only" />
      <Radio value="none" label="None" />
    </RadioGroup>
  ),
};

export const WithTextField: Story = {
  render: () => (
    <Stack gap="lg">
      <TextField label="Name" />
      <RadioGroup name="with-text-field-plan" legend="Plan">
        <PlanRadios />
      </RadioGroup>
    </Stack>
  ),
};

export const NativeForm: Story = {
  render: function NativeFormRadio() {
    const [submitted, setSubmitted] = useState('');
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(String(new FormData(event.currentTarget).get('billing') ?? ''));
        }}
      >
        <Stack gap="md">
          <RadioGroup name="billing" legend="Billing">
            <Radio value="monthly" label="Monthly" />
            <Radio value="yearly" label="Yearly" />
          </RadioGroup>
          <Text>
            Same <code>name</code> groups without JS. Arrow keys move selection.
          </Text>
          <Button type="submit">Submit</Button>
          {submitted ? <Text>Submitted: {submitted}</Text> : null}
        </Stack>
      </form>
    );
  },
};

export const Focus: Story = {
  render: (args) => (
    <RadioGroup {...args}>
      <Radio value="free" label="Free" data-focus-visible />
    </RadioGroup>
  ),
  parameters: { state: 'data-focus-visible' },
};
