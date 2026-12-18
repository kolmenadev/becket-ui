import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Text } from './Text';
import { Menu, MenuItem, type MenuProps } from './Menu';

const meta: Meta<typeof Menu> = {
  tags: ['status:beta', 'runtime:enhanced'],
  title: 'Overlays/Menu',
  component: Menu,
  args: { label: 'Actions' },
  argTypes: {
    label: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A `<button>` that opens a `popover="auto"` menu in the top layer, so no `overflow` or stacking context clips it. The ref is the trigger. Keyboard (APG menu button): Enter, Space and ArrowDown open on the first item, ArrowUp on the last; the arrows, Home and End move; Escape and an activated item close it and return focus to the trigger. A disabled item stays focusable but does nothing. Accessibility: WCAG 2.5.8 target size. The trigger is at least 24px high and wide, and each item at least 24px high; the trigger measures 39px high in Chrome and Firefox. RTL: inside `dir="rtl"` the menu lines up with the trigger on the right, and items align to the start.',
      },
      withoutJS:
        'Without JS, the menu still opens and closes through the Popover API: the trigger toggles it with `popovertarget`, and Escape or a click outside closes it. Tab reaches the items, which act as plain buttons, so an action that has to work before JS loads is a `MenuItem type="submit"` inside a `<form>`. A `disabled` item is only `aria-disabled`, which JS enforces, so leave it out of such a form. JS adds the APG keys (the arrows, Home and End), moves focus into the menu when it opens, and closes it when an item is chosen.',
    },
    controls: { include: ['label'] },
  },
};
export default meta;

type Story = StoryObj<MenuProps>;

export const Default: Story = {
  render: function MenuDemo(args: MenuProps) {
    const [last, setLast] = useState('none');
    return (
      <>
        <Menu {...args}>
          <MenuItem onClick={() => setLast('Edit')}>Edit</MenuItem>
          <MenuItem onClick={() => setLast('Duplicate')}>Duplicate</MenuItem>
          <MenuItem onClick={() => setLast('Delete')}>Delete</MenuItem>
        </Menu>
        <Text>Last action: {last}</Text>
      </>
    );
  },
};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

export const ForcedColorsItem: Story = {
  ...Default,
  parameters: { forcedColors: { keys: '{Tab}{ArrowDown}' } },
};

export const Open: Story = {
  render: function OpenMenuDemo(args: MenuProps) {
    return (
      <Menu {...args} defaultOpen>
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
        <MenuItem>Delete</MenuItem>
      </Menu>
    );
  },
};

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
export const RTL: Story = {
  ...Open,
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};

export const HoverItem: Story = {
  render: (args: MenuProps) => (
    <Menu {...args} defaultOpen>
      <MenuItem data-hover>Edit</MenuItem>
      <MenuItem>Duplicate</MenuItem>
    </Menu>
  ),
  parameters: { state: 'data-hover' },
};

export const DisabledItem: Story = {
  render: (args: MenuProps) => (
    <Menu {...args} defaultOpen>
      <MenuItem>Edit</MenuItem>
      <MenuItem>Duplicate</MenuItem>
      <MenuItem disabled>Delete</MenuItem>
    </Menu>
  ),
};

export const FocusItem: Story = {
  render: (args: MenuProps) => (
    <Menu {...args} defaultOpen>
      <MenuItem data-focus-visible>Edit</MenuItem>
      <MenuItem>Duplicate</MenuItem>
    </Menu>
  ),
  parameters: { state: 'data-focus-visible' },
};
