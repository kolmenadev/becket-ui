import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { button as buttonRecipe } from '@becket-ui/tokens/recipes';
import { defineBecketTheme } from '@becket-ui/tokens/theme';
import { Badge } from './Badge';
import { Box } from './Box';
import { Button, type ButtonProps } from './Button';
import { Card, CardBody } from './Card';
import { Dialog } from './Dialog';
import { HStack, Stack } from './Stack';
import { Tag } from './Tag';
import { Text } from './Text';
import { TextField } from './TextField';

// style-check keep: built once when the file loads; inlined into render, the theme would be rebuilt on every render.
const brandThemeCSS = defineBecketTheme({
  colors: { primary: 'oklch(0.82 0.14 280)' },
});

// style-check keep: built once when the file loads; inlined into render, the theme would be rebuilt on every render.
const densityCSS = defineBecketTheme({
  density: { button: { md: { px: '0.4rem', py: '0.15rem' } } },
});

const meta: Meta<typeof Button> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Buttons/Button',
  component: Button,
  args: {
    children: 'Click me',
    variant: 'primary',
    size: 'md',
    radius: 'md',
    gradient: false,
    fullWidth: false,
  },
  argTypes: {
    variant: { control: { type: 'select' }, options: buttonRecipe.variantMap.variant },
    size: { control: { type: 'select' }, options: buttonRecipe.variantMap.size },
    radius: {
      control: { type: 'select' },
      options: buttonRecipe.variantMap.radius,
    },
    gradient: { control: { type: 'boolean' } },
    fullWidth: { control: { type: 'boolean' } },
    disabled: { control: { type: 'boolean' } },
    children: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 2.5.8 target size. The button is at least 24px high and wide, even when density sets its vertical padding to 0; `sm` measures 25px high in Chrome and Firefox.',
      },
    },
    controls: {
      include: [
        'variant',
        'size',
        'radius',
        'gradient',
        'fullWidth',
        'disabled',
        'children',
      ],
    },
  },
};
export default meta;

type Story = StoryObj<ButtonProps>;

export const Default: Story = {};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

export const ReducedMotion: Story = {
  ...Default,
  tags: ['no-screenshot'],
  parameters: {
    docs: {
      description: {
        story:
          'Turn on "Reduce motion" in the OS: hover, press and focus changes happen at once instead of fading.',
      },
    },
  },
};

export const Hover: Story = {
  render: (args) => (
    <Stack gap="md" align="start">
      {buttonRecipe.variantMap.variant.map((variant) => (
        <Button key={variant} {...args} variant={variant} data-hover>
          {variant}
        </Button>
      ))}
    </Stack>
  ),
  parameters: { state: 'data-hover' },
};

export const Focus: Story = {
  render: (args) => (
    <Stack gap="md" align="start">
      {buttonRecipe.variantMap.variant.map((variant) => (
        <Button key={variant} {...args} variant={variant} data-focus-visible>
          {variant}
        </Button>
      ))}
    </Stack>
  ),
  parameters: { state: 'data-focus-visible' },
};

export const Gradient: Story = {
  args: {
    children: 'Gradient',
    variant: 'primary',
    gradient: true,
  },
};

export const Danger: Story = {
  args: {
    children: 'Delete project',
    variant: 'danger',
  },
};

export const OutlineGradientOnSurfaces: Story = {
  render: () => (
    <Stack gap="md" align="start">
      <Box background="surface" padding="md" radius="md">
        <HStack gap="md">
          <Button variant="outline" gradient>
            Button on surface
          </Button>
          <Tag variant="outline" gradient>
            Tag
          </Tag>
          <Badge variant="outline" gradient>
            Badge
          </Badge>
        </HStack>
      </Box>
      <Card variant="elevated">
        <CardBody>
          <HStack gap="md">
            <Button variant="outline" gradient>
              Button on surfaceRaised
            </Button>
            <Tag variant="outline" gradient>
              Tag
            </Tag>
            <Badge variant="outline" gradient>
              Badge
            </Badge>
          </HStack>
        </CardBody>
      </Card>
    </Stack>
  ),
};

export const FullWidth: Story = {
  args: {
    children: 'Full width',
    fullWidth: true,
  },
};

export const BrandTheme: Story = {
  render: (args) => (
    <>
      <style>{brandThemeCSS}</style>
      <Stack gap="md" align="start">
        {/* Text takes no maxW prop (MAV-194); the size token sets the width. */}
        <Text fontSize="sm" color="muted" style={{ maxWidth: 'var(--beckui--sizes-34)' }}>
          Injects <code>--beckui--colors-primary: oklch(0.82 0.14 280)</code> (violet)
          so theming is obvious. Default primary is yellow.
        </Text>
        <Button {...args}>Brand primary</Button>
        <Button {...args} gradient>
          Brand gradient
        </Button>
      </Stack>
    </>
  ),
  args: {
    variant: 'primary',
  },
};

export const InstanceOverride: Story = {
  args: {
    children: 'One-off override',
    variant: 'primary',
    style: {
      background: 'rebeccapurple',
      borderRadius: '9999px',
      color: 'white',
      padding: '0.75rem 1.5rem',
    },
  },
};

export const DensityOverride: Story = {
  render: (args) => (
    <>
      <style>{densityCSS}</style>
      <Stack gap="md" align="start" style={{ padding: '1rem' }}>
        <Button {...args}>Dense md</Button>
        <Button {...args} size="sm">
          Dense sm (unchanged vars)
        </Button>
      </Stack>
    </>
  ),
  args: {
    variant: 'primary',
    size: 'md',
  },
};

export const AsLink: Story = {
  render: () => (
    <Button as="a" href="https://github.com/kolmenadev/becket-ui" variant="primary">
      View on GitHub
    </Button>
  ),
};

export const NeutralOnSurfaces: Story = {
  render: () => (
    <Stack gap="lg">
      <HStack gap="md" align="end">
        <TextField label="Name on the canvas" />
        <Button variant="neutral">Duplicate</Button>
      </HStack>
      {/* as const: Card's variant takes only these literals. */}
      {(['subtle', 'elevated'] as const).map((variant) => (
        <Card key={variant} variant={variant}>
          <CardBody>
            <HStack gap="md" align="end">
              <TextField label={`Name on the ${variant} card`} />
              <Button variant="neutral">Duplicate</Button>
            </HStack>
          </CardBody>
        </Card>
      ))}
    </Stack>
  ),
};

export const NeutralInDialog: Story = {
  render: function NeutralInDialogDemo() {
    const [isOpen, setIsOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setIsOpen(true)}>
          Open dialog
        </Button>
        <Dialog
          open={isOpen}
          onOpenChange={setIsOpen}
          title="Rename project"
          footer={
            <>
              <Button variant="neutral" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setIsOpen(false)}>
                Rename
              </Button>
            </>
          }
        >
          <TextField label="Project name" defaultValue="Hive" />
        </Dialog>
      </>
    );
  },
};
