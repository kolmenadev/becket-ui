import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './Box';
import { Button } from './Button';
import { Icon } from './Icon';
import { HStack } from './Stack';
import { Tooltip, type TooltipProps } from './Tooltip';

const meta: Meta<typeof Tooltip> = {
  tags: ['status:beta', 'runtime:enhanced'],
  title: 'Overlays/Tooltip',
  component: Tooltip,
  argTypes: {
    placement: {
      control: { type: 'select' },
      options: ['top', 'bottom', 'left', 'right'],
    },
    delayMs: { control: { type: 'number' } },
    disabled: { control: { type: 'boolean' } },
    content: { control: { type: 'text' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 1.4.13. The tip stays open while the pointer moves from the trigger onto it (100ms grace), and while the trigger is hovered or focused through scroll and resize, where it follows the trigger. Escape closes only the tip, even inside a Dialog; a second Escape closes the Dialog. The tip is always in the DOM, hidden while closed, so `aria-describedby` on the trigger resolves before the delay has passed. Inside a Dialog the tip renders in the dialog, which keeps it above the top layer. RTL: inside `dir="rtl"` the text aligns to the start. `placement="left"` and `"right"` stay physical: they mean the screen side, not the inline side.',
      },
    },
    controls: { include: ['placement', 'delayMs', 'disabled', 'content'] },
  },
};
export default meta;

type Story = StoryObj<TooltipProps>;

export const Default: Story = {
  args: {
    content: 'Short glossary hint.',
    placement: 'top',
    delayMs: 200,
    disabled: false,
  },
  render: (args: TooltipProps) => (
    <HStack gap="md" align="center" style={{ padding: '4rem' }}>
      <Tooltip {...args}>
        <Button size="sm" variant="outline">
          Hover me
        </Button>
      </Tooltip>
    </HStack>
  ),
};

export const Placements: Story = {
  render: () => (
    <HStack gap="lg" align="center" style={{ padding: '5rem', flexWrap: 'wrap' }}>
      {/* as const: `placement` takes these literals, not any string. */}
      {(['top', 'bottom', 'left', 'right'] as const).map((placement) => (
        <Tooltip key={placement} content={`Placement: ${placement}`} placement={placement}>
          <Button size="sm" variant="neutral">
            {placement}
          </Button>
        </Tooltip>
      ))}
    </HStack>
  ),
};

export const IconTrigger: Story = {
  args: {
    content: 'More information',
    placement: 'top',
    delayMs: 200,
    disabled: false,
  },
  render: (args: TooltipProps) => (
    <Box padding="xl">
      <Tooltip {...args}>
        <Icon aria-label="Info">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 8h.01" />
          </svg>
        </Icon>
      </Tooltip>
    </Box>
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
