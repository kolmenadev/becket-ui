import type { Meta, StoryObj } from '@storybook/react';
import { card as cardRecipe } from '@becket-ui/tokens/recipes';
import { SimpleGrid } from './SimpleGrid';
import { Stack } from './Stack';
import { Text } from './Text';
import {
  Card,
  CardBody,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  type CardProps,
} from './Card';

const meta: Meta<typeof Card> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Data Display/Card',
  component: Card,
  args: {
    size: 'md',
    variant: 'subtle',
    fullWidth: false,
  },
  argTypes: {
    size: { control: { type: 'select' }, options: cardRecipe.variantMap.size },
    variant: {
      control: { type: 'select' },
      options: cardRecipe.variantMap.variant,
      description:
        'Surface treatment: outline (transparent), subtle (raised fill), elevated (fill + shadow).',
    },
    fullWidth: { control: { type: 'boolean' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          '### Accessibility\n\nPick the heading level with `as` so levels do not skip. `CardTitle` defaults to `h3` (WCAG 1.3.1, 2.4.6).',
      },
    },
    controls: { include: ['size', 'variant', 'fullWidth'] },
  },
};
export default meta;

type Story = StoryObj<CardProps>;

export const Default: Story = {
  render: (args: CardProps) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>Panel title</CardTitle>
      </CardHeader>
      <CardBody>
        <Text>Card body content with Becket spacing and borders.</Text>
      </CardBody>
    </Card>
  ),
};

export const Anatomy: Story = {
  render: (args: CardProps) => (
    <Card {...args} variant={args.variant ?? 'elevated'}>
      <CardHeader>
        <Stack gap="1">
          <CardTitle>Project overview</CardTitle>
          <CardDescription>Summary of the latest activity.</CardDescription>
        </Stack>
      </CardHeader>
      <CardBody>
        <Text>Body slot for tables, lists, and nested content.</Text>
      </CardBody>
      <CardFooter>
        <CardDescription>Updated 2 hours ago</CardDescription>
      </CardFooter>
    </Card>
  ),
  args: { variant: 'elevated' },
};

export const Sizes: Story = {
  render: () => (
    <Stack gap="md">
      <Card size="sm">
        <CardTitle>Small</CardTitle>
        <CardBody>
          <Text>Compact padding</Text>
        </CardBody>
      </Card>
      <Card size="md">
        <CardTitle>Medium</CardTitle>
        <CardBody>
          <Text>Default padding</Text>
        </CardBody>
      </Card>
      <Card size="lg">
        <CardTitle>Large</CardTitle>
        <CardBody>
          <Text>Roomier layout</Text>
        </CardBody>
      </Card>
    </Stack>
  ),
};

export const Visuals: Story = {
  render: () => (
    <Stack gap="md">
      <Card variant="outline">
        <CardTitle>Outline</CardTitle>
        <CardBody>
          <Text>Transparent surface, border only.</Text>
        </CardBody>
      </Card>
      <Card variant="subtle">
        <CardTitle>Subtle</CardTitle>
        <CardBody>
          <Text>Filled surface a step above the page.</Text>
        </CardBody>
      </Card>
      <Card variant="elevated">
        <CardTitle>Elevated</CardTitle>
        <CardBody>
          <Text>Filled surface plus shadow.</Text>
        </CardBody>
      </Card>
    </Stack>
  ),
};

export const WithGrid: Story = {
  render: () => (
    <Card fullWidth>
      <CardHeader>
        <CardTitle>Overview</CardTitle>
      </CardHeader>
      <CardBody>
        <SimpleGrid minChildWidth="10rem" gap="md">
          {['Users', 'Projects', 'Storage', 'Uptime'].map((label) => (
            <Card key={label} size="sm" variant="outline" fullWidth>
              <CardBody>
                <Text style={{ opacity: 0.72, fontSize: '0.875rem' }}>{label}</Text>
                <Text style={{ fontWeight: 600 }}>—</Text>
              </CardBody>
            </Card>
          ))}
        </SimpleGrid>
      </CardBody>
    </Card>
  ),
};

export const HeaderAction: Story = {
  render: (args: CardProps) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>Team</CardTitle>
        <CardDescription>3 members</CardDescription>
      </CardHeader>
      <CardBody>
        <Text>Application content stays in the app; Card supplies layout chrome.</Text>
      </CardBody>
    </Card>
  ),
};
