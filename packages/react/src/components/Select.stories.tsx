import type { Meta, StoryObj } from '@storybook/react';
import { selectRecipe } from '@becket-ui/tokens/recipes';
import { Stack } from './Stack';
import { Select, type SelectProps } from './Select';

const fruitOptions = (
  <>
    <option value="">Choose one</option>
    <option value="apple">Apple</option>
    <option value="pear">Pear</option>
    <option value="plum">Plum</option>
  </>
);

const meta: Meta<typeof Select> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Forms/Select',
  component: Select,
  args: {
    size: 'md',
    invalid: false,
    disabled: false,
    fullWidth: false,
    label: 'Fruit',
    children: fruitOptions,
  },
  argTypes: {
    size: { control: { type: 'select' }, options: selectRecipe.variantMap.size },
    invalid: { control: { type: 'boolean' } },
    disabled: { control: { type: 'boolean' } },
    fullWidth: { control: { type: 'boolean' } },
    label: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 2.5.8 target size. The select is at least 24px high, even when density sets its vertical padding to 0; `sm` measures 24px in Chrome and Firefox. RTL: inside `dir="rtl"` the chevron moves to the left edge and the text padding follows.',
      },
    },
    controls: { include: ['size', 'invalid', 'disabled', 'fullWidth', 'label'] },
  },
};
export default meta;

type Story = StoryObj<SelectProps>;

export const Default: Story = {
  args: { helperText: 'Native select — works without JS.' },
};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

export const Invalid: Story = {
  args: {
    invalid: true,
    helperText: 'Pick a fruit',
    defaultValue: '',
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'pear' },
};

export const Sizes: Story = {
  render: () => (
    <Stack gap="md">
      <Select size="sm" label="Small" defaultValue="apple">
        {fruitOptions}
      </Select>
      <Select size="md" label="Medium" defaultValue="pear">
        {fruitOptions}
      </Select>
      <Select size="lg" label="Large" defaultValue="plum">
        {fruitOptions}
      </Select>
    </Stack>
  ),
};

export const LongValue: Story = {
  render: () => (
    <Stack gap="md">
      <Select size="sm" label="Small">
        <option>Granny Smith apples from the orchard on the hill</option>
      </Select>
      <Select size="md" label="Medium">
        <option>Granny Smith apples from the orchard on the hill</option>
      </Select>
      <Select size="lg" label="Large">
        <option>Granny Smith apples from the orchard on the hill</option>
      </Select>
    </Stack>
  ),
};

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
export const RTL: Story = {
  ...Default,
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
  args: { ...Default.args, 'data-focus-visible': true } as SelectProps,
  parameters: { state: 'data-focus-visible' },
};
