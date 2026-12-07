import type { Meta, StoryObj } from '@storybook/react';
import { link as linkRecipe } from '@becket-ui/tokens/recipes';
import { Stack } from './Stack';
import { Text } from './Text';
import { Link, type LinkProps } from './Link';

const meta: Meta<typeof Link> = {
  title: 'Typography/Link',
  component: Link,
  args: {
    children: 'Becket docs',
    href: '#',
    variant: 'default',
    visited: false,
  },
  argTypes: {
    variant: { control: { type: 'select' }, options: linkRecipe.variantMap.variant },
    visited: { control: { type: 'boolean' } },
    children: { control: { type: 'text' } },
    href: { control: { type: 'text' } },
  },
  parameters: {
    controls: { include: ['variant', 'visited', 'children', 'href'] },
  },
};
export default meta;

type Story = StoryObj<LinkProps>;

export const Default: Story = {};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

export const Muted: Story = {
  args: { variant: 'muted', children: 'Muted link' },
};

export const MutedInline: Story = {
  render: () => (
    <Stack gap="sm">
      <Text>
        Read the <Link href="#" variant="muted">guide</Link> before you start.
      </Text>
      <nav aria-label="Example">
        <Link href="#" variant="muted">
          Navigation link
        </Link>
      </nav>
    </Stack>
  ),
};

export const InText: Story = {
  render: () => (
    <Stack gap="sm">
      <Text>
        Inline <Link href="#">primary link</Link> with a focus ring.
      </Text>
      <Text>
        Optional <Link href="#" visited>
          visited
        </Link>{' '}
        styling.
      </Text>
    </Stack>
  ),
};
