import type { Meta, StoryObj } from '@storybook/react';
import { field as fieldRecipe } from '@becket-ui/tokens/recipes';
import { defineBecketTheme } from '@becket-ui/tokens/theme';
import {
  Field,
  FieldInput,
  FieldError,
  FieldHelper,
  FieldLabel,
  type FieldProps,
} from './Field';
import { Stack } from './Stack';
import { Text } from './Text';

// style-check keep: built once when the file loads; inlined into render, the theme would be rebuilt on every render.
const fieldDensityCSS = defineBecketTheme({
  density: { field: { md: { px: '0.35rem', py: '0.1rem' } } },
});

const meta: Meta<typeof Field> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Forms/Field',
  component: Field,
  args: {
    size: 'md',
    invalid: false,
    fullWidth: false,
  },
  argTypes: {
    size: { control: { type: 'select' }, options: fieldRecipe.variantMap.size },
    invalid: { control: { type: 'boolean' } },
    fullWidth: { control: { type: 'boolean' } },
  },
  parameters: {
    docs: { description: { component: '### Accessibility\n\nOn submit, show a form-level error summary with links to the fields (WCAG 3.3.1). Several `role="alert"` errors mounted together may be announced at once.' } },
    controls: { include: ['size', 'invalid', 'fullWidth'] },
  },
};
export default meta;

type Story = StoryObj<FieldProps>;

export const Default: Story = {
  render: (args: FieldProps) => (
    <Field {...args}>
      <FieldLabel>Offset</FieldLabel>
      <FieldInput placeholder="3" />
      <FieldHelper>Optional helper text</FieldHelper>
    </Field>
  ),
};

export const Invalid: Story = {
  args: { invalid: true },
  render: (args: FieldProps) => (
    <Field {...args}>
      <FieldLabel>Email</FieldLabel>
      <FieldInput defaultValue="not-an-email" />
      <FieldError>Enter a valid email address</FieldError>
    </Field>
  ),
};

export const InvalidWithHelper: Story = {
  args: { invalid: true },
  render: (args: FieldProps) => (
    <Field {...args}>
      <FieldLabel>Email</FieldLabel>
      <FieldInput defaultValue="not-an-email" />
      <FieldHelper>Use your work address</FieldHelper>
      <FieldError>Enter a valid email address</FieldError>
    </Field>
  ),
};

export const Required: Story = {
  render: (args: FieldProps) => (
    <Stack gap="md" align="start">
      <Text fontSize="sm" color="muted">
        Fields marked (required) must be filled in.
      </Text>
      <Field {...args}>
        <FieldLabel>Name (required)</FieldLabel>
        <FieldInput required autoComplete="name" />
      </Field>
      <Field {...args}>
        <FieldLabel>Company</FieldLabel>
        <FieldInput autoComplete="organization" />
      </Field>
    </Stack>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <Field size="sm">
        <FieldLabel>Small</FieldLabel>
        <FieldInput defaultValue="sm" />
      </Field>
      <Field size="md">
        <FieldLabel>Medium</FieldLabel>
        <FieldInput defaultValue="md" />
      </Field>
      <Field size="lg">
        <FieldLabel>Large</FieldLabel>
        <FieldInput defaultValue="lg" />
      </Field>
    </div>
  ),
};

export const DensityOverride: Story = {
  render: (args: FieldProps) => (
    <>
      <style>{fieldDensityCSS}</style>
      <Stack gap="md" align="start">
        <Field {...args}>
          <FieldLabel>Dense field</FieldLabel>
          <FieldInput placeholder="md padding vars" />
        </Field>
        <Field {...args} size="sm">
          <FieldLabel>sm (other vars)</FieldLabel>
          <FieldInput placeholder="sm" />
        </Field>
      </Stack>
    </>
  ),
};
