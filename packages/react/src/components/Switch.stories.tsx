import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Switch, type SwitchProps } from './Switch';

const meta: Meta<typeof Switch> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Forms/Switch',
  component: Switch,
  args: {
    size: 'md',
    disabled: false,
  },
  argTypes: {
    size: { control: { type: 'select' }, options: ['sm', 'md', 'lg'] },
    checked: { control: { type: 'boolean' } },
    disabled: { control: { type: 'boolean' } },
    label: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A native `<input type="checkbox" role="switch">` inside a `<label>`: it toggles and submits its `name` with a form with no JS. The ref is the input; `className` and `style` land on the label. Accessibility: WCAG 2.5.8 target size. The label is at least 24px high at every size and is the target, so `sm` still measures 24px. Keyboard: Space toggles; Enter does not. RTL: inside `dir="rtl"` the thumb starts on the right and moves left when checked.',
      },
    },
    controls: { include: ['size', 'checked', 'disabled', 'label'] },
  },
};
export default meta;

type Story = StoryObj<SwitchProps>;

export const Default: Story = {
  args: {
    size: 'md',
    disabled: false,
    defaultChecked: false,
    label: 'Notifications',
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
          'Turn on "Reduce motion" in the OS: toggling the switch moves the thumb and recolors the track at once.',
      },
    },
  },
};

export const Checked: Story = {
  args: {
    size: 'md',
    defaultChecked: true,
    label: 'Enabled',
  },
};

export const Disabled: Story = {
  args: {
    size: 'md',
    defaultChecked: true,
    disabled: true,
    label: 'Disabled switch',
  },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
      <Switch size="sm" defaultChecked label="Small" />
      <Switch size="md" defaultChecked label="Medium" />
      <Switch size="lg" defaultChecked label="Large" />
    </div>
  ),
};

export const Controlled: Story = {
  render: function ControlledSwitch() {
    const [isOn, setOn] = useState(false);
    return (
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <Switch checked={isOn} onCheckedChange={setOn} label="Controlled" />
        <span>{isOn ? 'On' : 'Off'}</span>
      </div>
    );
  },
};

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
export const RTL: Story = {
  ...Default,
  args: { ...Default.args, defaultChecked: true },
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};

export const Focus: Story = {
  ...Default,
  // as: a data-* key is valid in JSX but not in an args object literal.
  args: { ...Default.args, 'data-focus-visible': true } as SwitchProps,
  parameters: { state: 'data-focus-visible' },
};
